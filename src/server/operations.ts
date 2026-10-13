import "server-only";
import { createHash } from "node:crypto";
import { and, eq, gt, inArray, isNull, ne } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { approvalFor, canApproveLevel, quoteLevel, checkMove, isOverrun, vehicleStatusFor, type MoveCheck, type MoveCode } from "@/domain/maintenance/work-order";
import { standardPrice } from "@/domain/maintenance/preventive";
import type { Role } from "@/db/schema";
import { getThresholds } from "./settings";
import type { TemplateKey } from "@/domain/messages/templates";
import { daysUntil } from "@/domain/compliance/expiry";
import { logShipment, releaseStops } from "./shipments";
import { isVehicleFault, routeAlert } from "@/domain/incident/routing";
import { addEvent, closeIncident, newId, raiseAlert, takeIfOpen } from "./incidents";
import { syncCompliance } from "./engine";
import { logChange } from "./audit";
import { notifyWorkOrder } from "./notifications";
import type { DataFix } from "@/domain/fuel/anomaly";

type Actor = { userId?: string; driverId?: string };

export async function currentDriverOf(vehicleId: string) {
  const [a] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.vehicleId, vehicleId), isNull(s.driverAssignments.endedAt)));
  return a?.driverId ?? null;
}

// ---------- messages ----------

export async function sendTemplate(
  driverId: string,
  templateKey: TemplateKey,
  params: Record<string, string>,
  opts: { fromUserId?: string; tripId?: string; incidentId?: string; requiresAck?: boolean } = {}
) {
  await db.insert(s.messages).values({
    id: newId("msg"),
    driverId,
    fromDriver: false,
    fromUserId: opts.fromUserId ?? null,
    templateKey,
    params,
    tripId: opts.tripId ?? null,
    incidentId: opts.incidentId ?? null,
    requiresAck: opts.requiresAck ?? false,
    createdAt: new Date(),
  });
}

export async function acknowledgeMessage(messageId: string, driverId: string) {
  const [m] = await db.select().from(s.messages).where(eq(s.messages.id, messageId));
  if (!m || m.driverId !== driverId || m.acknowledgedAt) return;
  const now = new Date();
  await db.update(s.messages).set({ acknowledgedAt: now }).where(eq(s.messages.id, messageId));
  if (m.incidentId) await addEvent(m.incidentId, "driver_ack", { template: m.templateKey }, { driverId }, now);
  // "You have a new shipment" confirmed: the shipment goes Assigned → Confirmed.
  if (m.tripId && m.templateKey === "trip_assigned") {
    const done = await db
      .update(s.trips)
      .set({ confirmedAt: now })
      .where(and(eq(s.trips.id, m.tripId), eq(s.trips.driverId, driverId), isNull(s.trips.confirmedAt)))
      .returning({ id: s.trips.id });
    if (done.length) await logShipment([m.tripId], "confirmed", {}, { driverId }, now);
  }
}

// ---------- maintenance (D9) ----------

export async function createWorkOrder(input: {
  vehicleId: string;
  titleAr: string;
  titleEn: string;
  workshopId?: string | null;
  incidentId?: string | null;
  issueIds?: string[];
  // What the New WO form picked (domain/maintenance/faults.ts).
  form?: Pick<s.NewWorkOrder, "kind" | "serviceKeys" | "system" | "symptom" | "canContinue" | "note" | "attachments" | "scheduledAt">;
  actor: Actor;
}) {
  const id = newId("wo");
  await db.insert(s.workOrders).values({
    id,
    vehicleId: input.vehicleId,
    workshopId: input.workshopId ?? null,
    titleAr: input.titleAr,
    titleEn: input.titleEn,
    status: "open",
    incidentId: input.incidentId ?? null,
    createdAt: new Date(),
    // Whoever opens it looks after it until it's handed over (Users → hand-over).
    ownerUserId: input.actor.userId ?? null,
    ...input.form,
  });
  if (input.issueIds?.length) {
    await db.update(s.issues).set({ workOrderId: id, status: "in_work_order" }).where(inArray(s.issues.id, input.issueIds));
  }
  // The work order's History (docs/ux/maintenance.md) reads these lines.
  await logChange(input.actor.userId ?? null, "wo.created", id, { incidentId: input.incidentId ?? null, issues: input.issueIds?.length ?? 0 });
  if (input.incidentId) {
    // Hand-off: the work order owns the work now, so the incident closes.
    // Both link to each other (workOrders.incidentId + this event).
    await addEvent(input.incidentId, "action", { action: "work_order_created", workOrderId: id }, input.actor);
    await takeIfOpen(input.incidentId, input.actor);
    await closeIncident(input.incidentId, { kind: "hand_off" }, input.actor);
  }
  if (input.workshopId) await moveWorkOrder(id, "assigned", input.actor);
  return id;
}

export type MoveExtra = {
  costSar?: number;
  reason?: string;
  partsSar?: number;
  laborSar?: number;
  resolution?: s.WoResolution;
  // On completed: the workshop's invoice / job card number.
  invoiceNo?: string;
  // On arrival (assigned → in_progress / repairing): who recorded it.
  arrivedBy?: s.CycleBy;
  // On closed by pickup (recordPickup).
  pickup?: { by: s.CycleBy; odometerKm: number; ok: boolean; note: string | null };
};

export async function moveWorkOrder(id: string, to: s.WorkOrderStatus, actor: Actor, extra: MoveExtra = {}): Promise<MoveCheck> {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo) throw new Error("Work order not found");
  // Done with a split: the total is parts + labor.
  if (extra.partsSar !== undefined && extra.laborSar !== undefined) extra.costSar = extra.partsSar + extra.laborSar;
  const cost = extra.costSar ?? wo.costSar;
  const quote = wo.quotePartsSar === null && wo.quoteLaborSar === null ? null : (wo.quotePartsSar ?? 0) + (wo.quoteLaborSar ?? 0);
  const check = checkMove(wo.status, to, { cost, reason: extra.reason, approval: wo.approval, quoted: quote !== null, kind: wo.kind });
  if (!check.ok) return check;
  const now = new Date();
  // The bill came in well above the quote: the actual becomes the quote and
  // goes back for approval before the order is done.
  if (to === "completed" && cost !== null) {
    const t = await getThresholds();
    const approval = isOverrun(cost, quote, t.overrunPct) ? approvalFor(cost, t, wo.kind === "preventive" ? standardPrice(wo.serviceKeys) : null) : null;
    if (approval) {
      const parts = extra.partsSar ?? cost;
      const labor = extra.laborSar ?? 0;
      await db
        .update(s.workOrders)
        .set({
          quotePartsSar: parts,
          quoteLaborSar: labor,
          quotedAt: now,
          approval,
          approvalByUserId: null,
          approvalAt: null,
          costSar: cost,
          partsSar: parts,
          laborSar: labor,
          ...(extra.invoiceNo?.trim() && { invoiceNo: extra.invoiceNo.trim() }),
        })
        .where(eq(s.workOrders.id, id));
      await logChange(actor.userId ?? null, "wo.overrun", id, { cost, quote });
      await notifyWorkOrder(id, "wo_quote_pending", { by: actor.userId ?? null, overrun: true });
      return { ok: false, code: "overrun" };
    }
  }
  // The vehicle reached the workshop: fault → diagnosis, preventive → repair.
  const arrival = wo.status === "assigned" && (to === "in_progress" || to === "repairing");
  const patch: Partial<s.WorkOrder> = { status: to };
  if (arrival) {
    if (!wo.startedAt) patch.startedAt = now;
    patch.arrivedBy = extra.arrivedBy ?? (actor.driverId ? "driver" : "office");
  }
  if (to === "repairing" && !wo.repairStartedAt) patch.repairStartedAt = now;
  // The driver can't make it: the booking day goes, the workshop stays.
  if (to === "open") patch.scheduledAt = null;
  if (to === "completed") {
    patch.completedAt = now;
    if (extra.costSar !== undefined) patch.costSar = extra.costSar;
    if (extra.partsSar !== undefined) patch.partsSar = extra.partsSar;
    if (extra.laborSar !== undefined) patch.laborSar = extra.laborSar;
    if (extra.invoiceNo?.trim()) patch.invoiceNo = extra.invoiceNo.trim();
    if (extra.resolution) patch.resolution = extra.resolution;
  }
  if (to === "closed") {
    patch.closedAt = now;
    patch.resolution = extra.resolution ?? wo.resolution ?? "fixed";
    if (extra.pickup) {
      patch.collectedBy = extra.pickup.by;
      patch.pickupOdometerKm = extra.pickup.odometerKm;
      patch.pickupOk = extra.pickup.ok;
      patch.pickupNote = extra.pickup.note;
    }
  }
  await db.update(s.workOrders).set(patch).where(eq(s.workOrders.id, id));
  await logChange(actor.userId ?? null, "wo.moved", id, {
    from: wo.status,
    to,
    ...(extra.costSar !== undefined && to === "completed" && { cost: extra.costSar }),
    ...(patch.invoiceNo && { invoiceNo: patch.invoiceNo }),
    ...(extra.reason?.trim() && { reason: extra.reason.trim() }),
    ...(to === "closed" && { resolution: patch.resolution }),
    ...(to === "assigned" && { workshopId: wo.workshopId }),
    ...(patch.arrivedBy && { by: patch.arrivedBy }),
    ...(patch.collectedBy && { by: patch.collectedBy, odometerKm: patch.pickupOdometerKm, ok: patch.pickupOk }),
    ...(actor.driverId && { driverId: actor.driverId }),
  });

  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, wo.vehicleId));
  const nextStatus = vehicleStatusFor(to, vehicle.status);
  const odometerKm = extra.pickup && extra.pickup.odometerKm > vehicle.odometerKm ? extra.pickup.odometerKm : null;
  if (nextStatus !== vehicle.status || odometerKm !== null) {
    await db
      .update(s.vehicles)
      .set({ status: nextStatus, ...(odometerKm !== null && { odometerKm }) })
      .where(eq(s.vehicles.id, vehicle.id));
  }

  const driverId = await currentDriverOf(wo.vehicleId);
  const [workshop] = wo.workshopId ? await db.select().from(s.workshops).where(eq(s.workshops.id, wo.workshopId)) : [];

  if (to === "assigned" && driverId && workshop) {
    // Tell the driver where to go (and which day, when it's booked), in
    // their language, and wait for an acknowledgement.
    const day = (l: string) =>
      wo.scheduledAt ? wo.scheduledAt.toLocaleDateString(l === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "short" }) : "";
    await sendTemplate(
      driverId,
      wo.scheduledAt ? "workshop_booked" : "go_to_workshop",
      { workshop_ar: workshop.nameAr, workshop_en: workshop.nameEn, ...(wo.scheduledAt && { day_ar: day("ar"), day_en: day("en") }) },
      { fromUserId: actor.userId, incidentId: wo.incidentId ?? undefined, requiresAck: true }
    );
    if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "driver_sent_to_workshop", workshopId: workshop.id }, actor, now);
  }

  if (arrival) {
    if (vehicle.status !== "in_maintenance") {
      // The vehicle is off the road: its remaining trips go back to dispatch (D10).
      const affected = await db
        .select()
        .from(s.trips)
        .where(and(eq(s.trips.vehicleId, wo.vehicleId), inArray(s.trips.status, ["assigned", "in_progress"]), gt(s.trips.windowEnd, now)));
      await releaseStops(wo.vehicleId, affected.map((t) => t.id), wo.incidentId, "workshop", actor, now);
      if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "vehicle_checked_in", tripsReleased: affected.length }, actor, now);
    }
    await notifyWorkOrder(id, "wo_arrived", { by: actor.userId ?? null, arrivedBy: patch.arrivedBy }, { except: actor.userId ? [actor.userId] : [] });
  }

  if (to === "completed" && driverId) {
    // Ready for pickup: the driver's task card switches to "Collect".
    await sendTemplate(
      driverId,
      "pickup_ready",
      { workshop_ar: workshop?.nameAr ?? "", workshop_en: workshop?.nameEn ?? "" },
      { fromUserId: actor.userId, incidentId: wo.incidentId ?? undefined, requiresAck: true }
    );
  }

  if (to === "closed") {
    await db.update(s.issues).set({ status: "resolved" }).where(eq(s.issues.workOrderId, id));
    // The incident closed at hand-off; its timeline still shows the repair.
    if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "work_order_closed", workOrderId: id }, actor, now);
  }
  if (to === "cancelled") {
    // Its reports go back to New reports, so nothing is lost.
    await db.update(s.issues).set({ status: "open", workOrderId: null }).where(eq(s.issues.workOrderId, id));
  }
  return { ok: true };
}

// ---------- the drop-off / pickup cycle (docs/ux/maintenance-cycle-build.md) ----------

export type CycleCode = MoveCode | "not_found" | "odometer_low" | "note_required";
export type CycleResult = { ok: true } | { ok: false; code: CycleCode };

// The vehicle is at the workshop (the driver tapped Arrived, or the office
// recorded it). Fault → diagnosis; preventive → straight to the repair.
export async function recordArrival(woId: string, by: s.CycleBy, actor: Actor): Promise<CycleResult> {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, woId));
  if (!wo) return { ok: false, code: "not_found" };
  if (wo.status !== "assigned") return { ok: false, code: "not_allowed" };
  return moveWorkOrder(woId, wo.kind === "preventive" ? "repairing" : "in_progress", actor, { arrivedBy: by });
}

// The driver can't make it on the booked day: back to "needs booking",
// keeping the workshop, and Maintenance hears why.
export async function declineDropoff(woId: string, reason: string, driverId: string): Promise<CycleResult> {
  if (!reason.trim()) return { ok: false, code: "reason_required" };
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, woId));
  if (!wo) return { ok: false, code: "not_found" };
  if (wo.status !== "assigned") return { ok: false, code: "not_allowed" };
  const r = await moveWorkOrder(woId, "open", { driverId }, { reason });
  if (r.ok) await notifyWorkOrder(woId, "wo_declined", { driverId, reason: reason.trim(), scheduledAt: wo.scheduledAt?.toISOString() ?? null });
  return r;
}

// The vehicle is collected: the order closes and the vehicle is back on the
// road. The odometer can't go backwards. "Not OK" closes it all the same and
// opens a new report on the vehicle, so the problem isn't lost.
export async function recordPickup(
  woId: string,
  input: { by: s.CycleBy; odometerKm: number; ok: boolean; note?: string | null },
  actor: Actor
): Promise<CycleResult> {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, woId));
  if (!wo) return { ok: false, code: "not_found" };
  if (wo.status !== "completed") return { ok: false, code: "not_allowed" };
  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, wo.vehicleId));
  if (!Number.isInteger(input.odometerKm) || input.odometerKm < vehicle.odometerKm) return { ok: false, code: "odometer_low" };
  const note = input.note?.trim() || null;
  if (!input.ok && !note) return { ok: false, code: "note_required" };
  const r = await moveWorkOrder(woId, "closed", actor, { pickup: { by: input.by, odometerKm: input.odometerKm, ok: input.ok, note } });
  if (!r.ok) return r;
  const except = actor.userId ? [actor.userId] : [];
  await notifyWorkOrder(woId, "wo_collected", { by: actor.userId ?? null, collectedBy: input.by, ok: input.ok }, { except });
  if (!input.ok) {
    const issueId = newId("iss");
    await db.insert(s.issues).values({
      id: issueId,
      vehicleId: wo.vehicleId,
      category: CATEGORY_OF_SYSTEM[wo.system ?? ""] ?? "other",
      source: "driver",
      severity: "medium",
      descriptionAr: `بعد أمر العمل WO-${wo.number}: ${note}`,
      descriptionEn: `After WO-${wo.number}: ${note}`,
      reportedByDriverId: actor.driverId ?? null,
      status: "open",
      createdAt: new Date(),
    });
    await logChange(actor.userId ?? null, "issue.after_pickup", issueId, { workOrderId: woId, note });
    await notifyWorkOrder(woId, "wo_not_ok", { by: actor.userId ?? null, issueId, note });
  }
  return { ok: true };
}

// A work order's system → the report category for a "not OK" pickup.
const CATEGORY_OF_SYSTEM: Record<string, s.IssueCategory> = { engine: "engine", brakes: "brakes", tires: "tire" };

// The workshop's quote. Above the limits it waits for the Ops manager or
// Finance (domain approvalLevel), and the repair can't start until approved.
// A new quote after a refusal starts over.
export async function setQuote(id: string, partsSar: number, laborSar: number, actor: Actor) {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo || !["assigned", "in_progress", "completed"].includes(wo.status)) throw new Error("Not allowed");
  const total = partsSar + laborSar;
  const approval = approvalFor(total, await getThresholds(), wo.kind === "preventive" ? standardPrice(wo.serviceKeys) : null);
  await db
    .update(s.workOrders)
    .set({ quotePartsSar: partsSar, quoteLaborSar: laborSar, quotedAt: new Date(), approval, approvalByUserId: null, approvalAt: null })
    .where(eq(s.workOrders.id, id));
  await logChange(actor.userId ?? null, "wo.quote", id, { cost: total, approval });
  if (approval === "pending") await notifyWorkOrder(id, "wo_quote_pending", { by: actor.userId ?? null, total });
}

export async function decideQuote(id: string, approve: boolean, reason: string, actor: Actor & { role: Role }) {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (wo?.approval !== "pending") return { ok: false as const, code: "not_allowed" as const };
  if (!canApproveLevel(actor.role, quoteLevel(wo, await getThresholds()))) return { ok: false as const, code: "not_allowed" as const };
  const approval = approve ? "approved" : "rejected";
  await db.update(s.workOrders).set({ approval, approvalByUserId: actor.userId ?? null, approvalAt: new Date() }).where(eq(s.workOrders.id, id));
  await logChange(actor.userId ?? null, "wo.approval", id, { approval, ...(reason.trim() && { reason: reason.trim() }) });
  await notifyWorkOrder(id, "wo_quote_decided", { by: actor.userId ?? null, approval, ...(reason.trim() && { reason: reason.trim() }) }, { except: actor.userId ? [actor.userId] : [] });
  return { ok: true as const };
}

export async function setWorkOrderDetails(
  id: string,
  patch: Partial<Pick<s.WorkOrder, "etaAt" | "najmReportNo" | "insurer" | "claimNo">>,
  actor: Actor
) {
  await db.update(s.workOrders).set(patch).where(eq(s.workOrders.id, id));
  if (patch.etaAt !== undefined) await logChange(actor.userId ?? null, "wo.eta", id, { eta: patch.etaAt?.toISOString() ?? null });
}

// A report joins a vehicle's open work order instead of opening a second one.
export async function addIssueToWorkOrder(issueId: string, workOrderId: string, actor: Actor) {
  const [[issue], [wo]] = await Promise.all([
    db.select().from(s.issues).where(eq(s.issues.id, issueId)),
    db.select().from(s.workOrders).where(eq(s.workOrders.id, workOrderId)),
  ]);
  if (!issue || !wo || issue.vehicleId !== wo.vehicleId || ["closed", "cancelled"].includes(wo.status)) return { ok: false as const, code: "not_allowed" as const };
  await db.update(s.issues).set({ workOrderId, status: "in_work_order" }).where(eq(s.issues.id, issueId));
  await logChange(actor.userId ?? null, "wo.issue_added", workOrderId, { issueId, category: issue.category });
  return { ok: true as const };
}

// "No work needed": the report closes with a note and stays on record.
export async function dismissIssue(issueId: string, note: string, actor: Actor) {
  if (!note.trim()) return { ok: false as const, code: "reason_required" as const };
  await db.update(s.issues).set({ status: "resolved" }).where(and(eq(s.issues.id, issueId), eq(s.issues.status, "open")));
  await logChange(actor.userId ?? null, "issue.dismissed", issueId, { note: note.trim() });
  return { ok: true as const };
}

// ---------- compliance (P5) ----------

// Expired documents are handled here in Compliance, not as incidents.

// A renewal (or a missing document filed for the first time) is recorded
// with its PDF in one transaction: the new number and date, the cost, the
// scan. Either all of it is saved or none of it. Masar doesn't read the PDF;
// it checks it is a real PDF, that this exact file isn't already filed
// against another document, and that the number isn't someone else's.
// The host takes request bodies up to 4.5 MB, so the scan stays under 4 MB.
export const MAX_DOC_PDF_BYTES = 4 * 1024 * 1024;

export type RecordDocumentCode =
  | "number_required"
  | "date_not_future"
  | "cost_invalid"
  | "file_required"
  | "not_pdf"
  | "too_big"
  | "duplicate_file"
  | "duplicate_number"
  | "exists";
export type RecordDocumentResult = { ok: true; id: string } | { ok: false; code: RecordDocumentCode };

export type RecordDocumentTarget =
  | { docId: string }
  | { type: s.DocumentType; vehicleId: string; driverId?: undefined }
  | { type: s.DocumentType; driverId: string; vehicleId?: undefined };

const isPdf = (data: Buffer) => data.subarray(0, 5).toString("latin1") === "%PDF-";

function isUniqueViolation(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}

export async function recordDocument(
  target: RecordDocumentTarget,
  input: { number: string; expiresAt: Date; costSar: number; file: { name: string; data: Buffer } | null },
  actorUserId: string | null,
): Promise<RecordDocumentResult> {
  const now = new Date();
  const number = input.number.trim();
  if (!number) return { ok: false, code: "number_required" };
  if (Number.isNaN(input.expiresAt.getTime()) || daysUntil(input.expiresAt, now) <= 0) return { ok: false, code: "date_not_future" };
  if (!Number.isFinite(input.costSar) || input.costSar < 0) return { ok: false, code: "cost_invalid" };
  if (!input.file || !input.file.data.length) return { ok: false, code: "file_required" };
  if (input.file.data.length > MAX_DOC_PDF_BYTES) return { ok: false, code: "too_big" };
  if (!isPdf(input.file.data)) return { ok: false, code: "not_pdf" };
  const sha256 = createHash("sha256").update(input.file.data).digest("hex");

  let doc: s.Document | undefined;
  let type: s.DocumentType;
  if ("docId" in target) {
    [doc] = await db.select().from(s.documents).where(eq(s.documents.id, target.docId));
    if (!doc) throw new Error("Document not found");
    type = doc.type;
  } else {
    type = target.type;
    const owner = target.vehicleId ? eq(s.documents.vehicleId, target.vehicleId) : eq(s.documents.driverId, target.driverId!);
    const [existing] = await db.select({ id: s.documents.id }).from(s.documents).where(and(owner, eq(s.documents.type, type)));
    if (existing) return { ok: false, code: "exists" };
  }
  const [sameNumber] = await db
    .select({ id: s.documents.id })
    .from(s.documents)
    .where(and(eq(s.documents.type, type), eq(s.documents.number, number), doc ? ne(s.documents.id, doc.id) : undefined));
  if (sameNumber) return { ok: false, code: "duplicate_number" };
  const [sameFile] = await db.select({ id: s.documentFiles.id }).from(s.documentFiles).where(eq(s.documentFiles.sha256, sha256));
  if (sameFile) return { ok: false, code: "duplicate_file" };

  const docId = doc?.id ?? newId("doc");
  const fileId = newId("dcf");
  try {
    await db.transaction(async (tx) => {
      if (doc)
        await tx
          .update(s.documents)
          .set({ number, expiresAt: input.expiresAt, previousExpiresAt: doc.expiresAt, renewedAt: now, renewalStartedAt: null })
          .where(eq(s.documents.id, doc.id));
      else if (!("docId" in target))
        await tx.insert(s.documents).values({
          id: docId,
          type,
          vehicleId: target.vehicleId ?? null,
          driverId: target.driverId ?? null,
          number,
          expiresAt: input.expiresAt,
        });
      await tx.insert(s.documentFiles).values({
        id: fileId,
        documentId: docId,
        name: input.file!.name.slice(0, 120) || "document.pdf",
        type: "application/pdf",
        size: input.file!.data.length,
        data: input.file!.data,
        sha256,
        createdByUserId: actorUserId,
      });
      await tx.insert(s.documentRenewals).values({
        id: newId("rnw"),
        documentId: docId,
        previousNumber: doc?.number ?? null,
        newNumber: number,
        previousExpiresAt: doc?.expiresAt ?? null,
        newExpiresAt: input.expiresAt,
        costSar: input.costSar,
        fileId,
        byUserId: actorUserId,
        at: now,
      });
    });
  } catch (e) {
    // Two people sending the same scan at once: the unique index catches it.
    if (isUniqueViolation(e)) return { ok: false, code: "duplicate_file" };
    throw e;
  }
  await logChange(actorUserId, doc ? "doc.renewed" : "doc.added", docId, {
    from: doc?.expiresAt.toISOString().slice(0, 10),
    to: input.expiresAt.toISOString().slice(0, 10),
    number,
    costSar: input.costSar,
  });
  await syncCompliance(now);
  return { ok: true, id: docId };
}

// ---------- fuel checks (docs/ux/fuel.md) ----------

// A verdict can be changed for 30 days after the first one, then it's read-only.
export const FUEL_REVISE_DAYS = 30;

export type FuelVerdictResult =
  | { ok: true }
  | { ok: false; code: "not_found" | "note_required" | "driver_not_heard" | "locked" };

async function fuelCheck(incidentId: string) {
  const [check] = await db.select().from(s.fuelInvestigations).where(eq(s.fuelInvestigations.incidentId, incidentId));
  const [tx] = check?.transactionId ? await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.id, check.transactionId)) : [];
  return { check, tx, driverId: check?.driverId ?? tx?.driverId ?? null };
}

// The system only suggests; the Ops Manager decides. Each verdict does one
// thing: fraud is recorded on the driver (counted from these rows), behavior
// warns the driver in their language, mechanical prepares a work order to
// confirm. Revising undoes nothing already sent.
export async function decideFuel(
  incidentId: string,
  verdict: s.FuelVerdict,
  note: string,
  actor: Actor,
  fix: DataFix = {}
): Promise<FuelVerdictResult> {
  const { check, tx, driverId } = await fuelCheck(incidentId);
  if (!check) return { ok: false, code: "not_found" };
  const now = new Date();
  const revising = !!check.verdict;
  if (revising && check.firstDecidedAt && now.getTime() - check.firstDecidedAt.getTime() > FUEL_REVISE_DAYS * 86_400_000) {
    return { ok: false, code: "locked" };
  }
  note = note.trim();
  if ((verdict === "fraud" || revising) && !note) return { ok: false, code: "note_required" };
  if (verdict === "fraud" && !check.driverAnswer) return { ok: false, code: "driver_not_heard" };

  await db
    .update(s.fuelInvestigations)
    .set({ verdict, note: note || null, decidedByUserId: actor.userId ?? null, decidedAt: now, firstDecidedAt: check.firstDecidedAt ?? now, driverId })
    .where(eq(s.fuelInvestigations.id, check.id));
  await addEvent(incidentId, "action", { action: revising ? "fuel_verdict_revised" : "fuel_verdict", verdict, note }, actor, now);

  // Data error: put the wrong fact right where it lives, so it isn't flagged again.
  if (verdict === "data_error" && tx) {
    if (fix.tankLiters && fix.tankLiters > 0 && fix.tankLiters <= 2000) {
      await db.update(s.vehicles).set({ tankLiters: Math.round(fix.tankLiters) }).where(eq(s.vehicles.id, tx.vehicleId));
      await addEvent(incidentId, "action", { action: "fuel_fix_tank", tankLiters: Math.round(fix.tankLiters) }, actor, now);
    }
    if (fix.moveStation && tx.vehicleLat != null && tx.vehicleLng != null) {
      await db
        .update(s.fuelTransactions)
        .set({ stationLat: tx.vehicleLat, stationLng: tx.vehicleLng })
        .where(eq(s.fuelTransactions.stationNameEn, tx.stationNameEn));
      await addEvent(incidentId, "action", { action: "fuel_fix_station", station: tx.stationNameEn }, actor, now);
    }
  }

  // Behavior: the warning goes out once, even if the verdict is revised back to it.
  if (verdict === "behavior" && driverId && check.verdict !== "behavior") {
    await sendTemplate(driverId, "fuel_behavior_warning", {}, { fromUserId: actor.userId, incidentId });
  }
  return { ok: true };
}

// "Ask the driver": a message in the app about this fill-up. The answer comes
// back by phone or message and the Ops Manager records it on the check.
export async function askDriverAboutFuel(incidentId: string, actor: Actor) {
  const { check, tx, driverId } = await fuelCheck(incidentId);
  if (!check || !driverId || !tx) return;
  const date = tx.at.toISOString().slice(0, 10);
  await sendTemplate(
    driverId,
    "fuel_question",
    { date, station_ar: tx.stationNameAr, station_en: tx.stationNameEn, liters: String(Math.round(tx.liters)) },
    { fromUserId: actor.userId, incidentId, requiresAck: true }
  );
  await db.update(s.fuelInvestigations).set({ askedAt: new Date(), driverId }).where(eq(s.fuelInvestigations.id, check.id));
  await addEvent(incidentId, "action", { action: "fuel_driver_asked" }, actor);
}

export async function recordFuelAnswer(incidentId: string, answer: string, actor: Actor) {
  const { check } = await fuelCheck(incidentId);
  if (!check || !answer.trim()) return;
  await db.update(s.fuelInvestigations).set({ driverAnswer: answer.trim() }).where(eq(s.fuelInvestigations.id, check.id));
  await addEvent(incidentId, "action", { action: "fuel_driver_answer", answer: answer.trim() }, actor);
}

// A fuel finding goes to Maintenance's New reports like any other source;
// the supervisor turns it into a work order there. Hand-off: the incident
// closes. One report per incident.
export async function reportFuelIssue(input: { vehicleId: string; incidentId: string | null; description: string; actor: Actor }) {
  if (input.incidentId) {
    const [found] = await db
      .select({ id: s.issues.id })
      .from(s.issues)
      .where(and(eq(s.issues.incidentId, input.incidentId), eq(s.issues.source, "fuel")));
    if (found) return found.id;
  }
  const id = newId("iss");
  await db.insert(s.issues).values({
    id,
    vehicleId: input.vehicleId,
    category: "fuel_system",
    source: "fuel",
    severity: "medium",
    descriptionEn: input.description,
    status: "open",
    incidentId: input.incidentId,
    createdAt: new Date(),
  });
  if (input.incidentId) {
    await addEvent(input.incidentId, "action", { action: "issue_reported", issueId: id, category: "fuel_system" }, input.actor);
    await takeIfOpen(input.incidentId, input.actor);
    await closeIncident(input.incidentId, { kind: "hand_off" }, input.actor);
  }
  return id;
}

// Mechanical: one click sends it to Maintenance as a report.
export async function confirmFuelWorkOrder(incidentId: string, actor: Actor) {
  const { check } = await fuelCheck(incidentId);
  if (!check || check.verdict !== "mechanical") return null;
  return reportFuelIssue({ vehicleId: check.vehicleId, incidentId, description: "Fuel system: using more fuel than normal", actor });
}

// ---------- driver app ----------

export async function reportIssue(input: {
  driverId: string;
  category: s.IssueCategory;
  canContinue: boolean;
  hasPhoto: boolean;
  hasVoiceNote: boolean;
  note?: string;
}) {
  const [a] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.driverId, input.driverId), isNull(s.driverAssignments.endedAt)));
  if (!a) throw new Error("No vehicle assigned");
  // Routed by the category the driver picked (routing.ts DRIVER_REPORT_ROUTES):
  // vehicle fault → Maintenance, delivery → Dispatcher, police / medical →
  // Ops Manager (High). Medium otherwise; emergencies go through SOS.
  const { severity } = routeAlert("driver_issue", { category: input.category });
  const { incidentId, workOrderId } = await raiseAlert({
    type: "driver_issue",
    vehicleId: a.vehicleId,
    data: { category: input.category, canContinue: input.canContinue },
    context: { category: input.category },
  });
  // A fault on the truck itself is also a maintenance issue (on the work
  // order straight away when the truck is already in the workshop).
  let id: string | null = null;
  if (isVehicleFault(input.category)) {
    id = newId("iss");
    await db.insert(s.issues).values({
      id,
      vehicleId: a.vehicleId,
      category: input.category,
      source: "driver",
      severity,
      descriptionEn: input.note || null,
      canContinue: input.canContinue,
      hasPhoto: input.hasPhoto,
      hasVoiceNote: input.hasVoiceNote,
      reportedByDriverId: input.driverId,
      status: workOrderId ? "in_work_order" : "open",
      workOrderId,
      incidentId,
      createdAt: new Date(),
    });
  }
  if (incidentId) await addEvent(incidentId, "action", { action: "issue_reported", issueId: id, category: input.category }, { driverId: input.driverId });
  await sendTemplate(input.driverId, "issue_received", {}, { incidentId: incidentId ?? undefined });
  return id;
}


