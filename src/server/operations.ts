import "server-only";
import { and, eq, gt, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { canMoveWorkOrder, vehicleStatusFor } from "@/domain/maintenance/work-order";
import type { TemplateKey } from "@/domain/messages/templates";
import { daysUntil } from "@/domain/compliance/expiry";
import { logShipment, releaseStops } from "./shipments";
import { isVehicleFault, routeAlert } from "@/domain/incident/routing";
import { addEvent, closeIncident, newId, raiseAlert, takeIfOpen } from "./incidents";
import { syncCompliance } from "./engine";

type Actor = { userId?: string; driverId?: string };

async function currentDriverOf(vehicleId: string) {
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
  });
  if (input.issueIds?.length) {
    await db.update(s.issues).set({ workOrderId: id, status: "in_work_order" }).where(inArray(s.issues.id, input.issueIds));
  }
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

export async function moveWorkOrder(id: string, to: s.WorkOrderStatus, actor: Actor, extra: { costSar?: number } = {}) {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo) throw new Error("Work order not found");
  if (!canMoveWorkOrder(wo.status, to)) throw new Error(`Can't move work order from ${wo.status} to ${to}`);
  const now = new Date();
  const patch: Partial<s.WorkOrder> = { status: to };
  if (to === "in_progress" && !wo.startedAt) patch.startedAt = now;
  if (to === "completed") {
    patch.completedAt = now;
    if (extra.costSar !== undefined) patch.costSar = extra.costSar;
  }
  if (to === "closed") patch.closedAt = now;
  await db.update(s.workOrders).set(patch).where(eq(s.workOrders.id, id));

  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, wo.vehicleId));
  const nextStatus = vehicleStatusFor(to, vehicle.status);
  if (nextStatus !== vehicle.status) {
    await db.update(s.vehicles).set({ status: nextStatus }).where(eq(s.vehicles.id, vehicle.id));
  }

  const driverId = await currentDriverOf(wo.vehicleId);
  const [workshop] = wo.workshopId ? await db.select().from(s.workshops).where(eq(s.workshops.id, wo.workshopId)) : [];

  if (to === "assigned" && driverId && workshop) {
    // Tell the driver where to go, in their language, and wait for an acknowledgement.
    await sendTemplate(
      driverId,
      "go_to_workshop",
      { workshop_ar: workshop.nameAr, workshop_en: workshop.nameEn },
      { fromUserId: actor.userId, incidentId: wo.incidentId ?? undefined, requiresAck: true }
    );
    if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "driver_sent_to_workshop", workshopId: workshop.id }, actor, now);
  }

  if (to === "in_progress" && vehicle.status !== "in_maintenance") {
    // The vehicle is off the road: its remaining trips go back to dispatch (D10).
    const affected = await db
      .select()
      .from(s.trips)
      .where(and(eq(s.trips.vehicleId, wo.vehicleId), inArray(s.trips.status, ["assigned", "in_progress"]), gt(s.trips.windowEnd, now)));
    await releaseStops(wo.vehicleId, affected.map((t) => t.id), wo.incidentId, "workshop", actor, now);
    if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "vehicle_checked_in", tripsReleased: affected.length }, actor, now);
  }

  if (to === "closed") {
    await db.update(s.issues).set({ status: "resolved" }).where(eq(s.issues.workOrderId, id));
    // The incident closed at hand-off; its timeline still shows the repair.
    if (wo.incidentId) await addEvent(wo.incidentId, "action", { action: "work_order_closed", workOrderId: id }, actor, now);
  }
}

// ---------- compliance (P5) ----------

// Expired documents are handled here in Compliance, not as incidents.

// Renewal workflow, step 1: someone owns it now (Features.md §8).
export async function startRenewal(docId: string) {
  const [doc] = await db.select().from(s.documents).where(eq(s.documents.id, docId));
  if (!doc) throw new Error("Document not found");
  if (doc.renewalStartedAt) return;
  const now = new Date();
  await db.update(s.documents).set({ renewalStartedAt: now }).where(eq(s.documents.id, docId));
}

export type RenewResult = { ok: true } | { ok: false; code: "number_required" | "date_not_future" };

// Step 2: the new document is in. In the demo this records the new number
// and expiry date (no file is stored). Then the rules run right away, so
// the block lifts and the incident resolves without waiting for the heartbeat.
export async function renewDocument(docId: string, input: { number: string; expiresAt: Date }): Promise<RenewResult> {
  const [doc] = await db.select().from(s.documents).where(eq(s.documents.id, docId));
  if (!doc) throw new Error("Document not found");
  const now = new Date();
  if (!input.number.trim()) return { ok: false, code: "number_required" };
  if (Number.isNaN(input.expiresAt.getTime()) || daysUntil(input.expiresAt, now) <= 0) return { ok: false, code: "date_not_future" };
  await db
    .update(s.documents)
    .set({ number: input.number.trim(), expiresAt: input.expiresAt, previousExpiresAt: doc.expiresAt, renewedAt: now, renewalStartedAt: null })
    .where(eq(s.documents.id, docId));
  await syncCompliance(now);
  return { ok: true };
}

// ---------- fuel investigation (D11) ----------

export async function decideFuel(incidentId: string, verdict: s.FuelVerdict, note: string, actor: Actor) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) throw new Error("Incident not found");
  const alertRows = await db.select().from(s.alerts).where(eq(s.alerts.incidentId, incidentId));
  const txId = (alertRows.find((a) => a.type === "fuel_anomaly")?.data as { transactionId?: string } | undefined)?.transactionId ?? null;
  const [existing] = await db.select().from(s.fuelInvestigations).where(eq(s.fuelInvestigations.incidentId, incidentId));
  const row = { verdict, note: note || null, decidedByUserId: actor.userId ?? null, decidedAt: new Date() };
  if (existing) await db.update(s.fuelInvestigations).set(row).where(eq(s.fuelInvestigations.id, existing.id));
  else await db.insert(s.fuelInvestigations).values({ id: newId("fi"), incidentId, vehicleId: inc.vehicleId, transactionId: txId, ...row });

  await addEvent(incidentId, "action", { action: "fuel_verdict", verdict, note }, actor);
  // Handed off to this fuel check: the incident is already closed and stays
  // closed; the verdict lives on the check (linked from the incident).
  if (inc.status === "closed") return;
  await takeIfOpen(incidentId, actor);

  if (verdict === "fraud" && inc.ownerRole !== "ops_manager") {
    // Fraud is a people decision: it goes to the operations manager's queue with the evidence.
    await db.update(s.incidents).set({ ownerRole: "ops_manager", status: "open", assigneeUserId: null, assignedAt: null }).where(eq(s.incidents.id, incidentId));
    await addEvent(incidentId, "action", { action: "handed_to", role: "ops_manager" }, actor);
  }
  // Nothing wrong after all: close with nothing needed (Fuel section not
  // reviewed yet; "mechanical" continues as a work order hand-off).
  if (verdict === "ok") await closeIncident(incidentId, { kind: "no_action", reason: "already_fixed", note: note || undefined }, actor);
  if (verdict === "data_error") await closeIncident(incidentId, { kind: "no_action", reason: "data_error", note: note || undefined }, actor);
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

