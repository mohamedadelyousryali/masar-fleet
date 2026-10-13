"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import type { TemplateKey } from "@/domain/messages/templates";
import { isAssignable, mayAssign } from "@/domain/incident/assign";
import { requireDriver, requireUser } from "@/lib/session";
import { requireAccess } from "@/lib/auth/guard";
import { canApproveQuote, canSeeDocument, canView, type Module } from "@/lib/auth/permissions";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { CLOSE_REASONS } from "@/domain/incident/lifecycle";
import { HAND_OFF_TARGETS, type HandOffTarget } from "@/domain/incident/next-step";
import { addEvent, assignIncident, newId } from "./incidents";
import { faultTitle, OTHER, systemByKey } from "@/domain/maintenance/faults";
import { serviceByKey } from "@/domain/maintenance/preventive";
import { FAHAS_TITLE } from "@/domain/compliance/guide";
import { isServiceKey, listServiceSchedule } from "@/db/queries/preventive";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { closeAs, handOff, mayClose, type HandleResult } from "./handle-incident";
import { markDocumentRead, markRead, markWorkOrderRead } from "./notifications";
import { importFuel, logDriverFill, type DriverFill, type FuelImportRow } from "./fuel-import";
import {
  acknowledgeMessage,
  createWorkOrder,
  openFahasWorkOrder,
  decideQuote,
  setQuote,
  setWorkOrderDetails,
  askDriverAboutFuel,
  confirmFuelWorkOrder,
  decideFuel,
  recordFuelAnswer,
  moveWorkOrder,
  addIssueToWorkOrder,
  dismissIssue,
  renewDocument,
  reportIssue,
  sendTemplate,
  startRenewal,
  type RenewResult,
} from "./operations";
import {
  assignShipment,
  cancelShipment,
  createShipment,
  editShipment,
  failDelivery,
  importShipments,
  deletePendingImport,
  type ImportRow,
  quickEditShipment,
  type QuickEdit,
  setShipmentProgress,
  FAIL_REASONS,
  type AssignResult,
  type CancelResult,
  type FailReason,
  type ShipmentEdit,
  type ShipmentInput,
  type ShipmentResult,
} from "./shipments";
import { cutWaslSignal, playHeroScenario, resetDemo, restoreWaslSignal, simulateHardImpact } from "./demo";
import { answerSafetyCheck, closeSafetyCheck, startSafetyCheck } from "./sos";
import { runEngine } from "./engine";
import type { DataFix } from "@/domain/fuel/anomaly";

// Every page reads fresh data; this refreshes whatever the user is looking at.
const refresh = () => revalidatePath("/[lang]", "layout");

// ---------- incidents ----------

// Flow 2 (docs/ux/incidents.md): "What does it need?" (taking it and
// assigning it is assignIncidentAction below):
// nothing (a reason), a quick fix (a note) or a hand-off to another module.
// handle-incident.ts checks who may do what; a refusal comes back as a value.
export async function incidentAction(
  incidentId: string,
  input:
    | { op: "quick_fix"; note: string }
    | { op: "no_action"; reason: s.CloseReason; note?: string }
    | { op: "hand_off"; target: HandOffTarget }
): Promise<HandleResult> {
  const user = await requireAccess("incidents");
  let result: HandleResult;
  if (input.op === "hand_off") {
    if (!HAND_OFF_TARGETS.includes(input.target)) return { ok: false, code: "not_available" };
    result = await handOff(incidentId, user, input.target);
  } else if (input.op === "quick_fix") {
    if (!input.note?.trim()) return { ok: false, code: "not_available" };
    result = await closeAs(incidentId, user, { kind: "quick_fix", note: input.note });
  } else {
    if (!CLOSE_REASONS.includes(input.reason)) return { ok: false, code: "not_available" };
    result = await closeAs(incidentId, user, { kind: "no_action", reason: input.reason, note: input.note });
  }
  if (result.ok) refresh();
  return result;
}

// The bell: opening a notification reads it and goes to the incident.
export async function openNotificationAction(target: { type: "incident" | "work_order" | "document"; id: string }, locale: string) {
  const user = await requireUser();
  const id = String(target?.id ?? "");
  if (target?.type === "work_order") await markWorkOrderRead(user.id, [id]);
  else if (target?.type === "document") await markDocumentRead(user.id, [id]);
  else await markRead(user.id, [id]);
  refresh();
  if (target?.type === "document") redirect(`/${locale}/compliance/documents/${encodeURIComponent(id)}`);
  // A work order opens in the board's side panel.
  redirect(target?.type === "work_order" ? `/${locale}/maintenance?wo=${encodeURIComponent(id)}` : `/${locale}/incidents/${encodeURIComponent(id)}`);
}

export async function markAllReadAction() {
  const user = await requireUser();
  await markRead(user.id);
  refresh();
}

export type AssignActionResult =
  | { ok: true }
  | { ok: false; code: "taken"; nameAr: string; nameEn: string }
  | { ok: false; code: "closed" | "not_allowed" | "not_assignable" };

// Flow 4: "Assign to me" or "Assign → a person by name". `expectedAssignee`
// is who the page showed on it (null = nobody): if that changed meanwhile,
// nothing is written and the caller learns who has it now.
export async function assignIncidentAction(
  incidentId: string,
  toUserId: string,
  expectedAssignee: string | null
): Promise<AssignActionResult> {
  const user = await requireAccess("incidents");
  const [[inc], [target]] = await Promise.all([
    db.select().from(s.incidents).where(eq(s.incidents.id, incidentId)),
    db.select().from(s.users).where(eq(s.users.id, toUserId)),
  ]);
  if (!inc) return { ok: false, code: "closed" };
  const res = await (async (): Promise<AssignActionResult> => {
    // Someone else got there first: say who, before anything else.
    if (inc.status !== "closed" && inc.assigneeUserId !== expectedAssignee && inc.assigneeUserId !== toUserId) {
      return taken(inc.assigneeUserId);
    }
    if (inc.status === "closed") return { ok: false, code: "closed" };
    if (!mayAssign(user, inc, toUserId)) return { ok: false, code: "not_allowed" };
    if (!target || !isAssignable(target)) return { ok: false, code: "not_assignable" };
    const r = await assignIncident(incidentId, toUserId, { userId: user.id }, { expected: { assigneeUserId: expectedAssignee } });
    if (r.ok) return { ok: true };
    return r.code === "taken" ? taken(r.assigneeUserId) : { ok: false, code: r.code };
  })();
  refresh();
  return res;
}

async function taken(userId: string | null): Promise<AssignActionResult> {
  const [u] = userId ? await db.select().from(s.users).where(eq(s.users.id, userId)) : [];
  return { ok: false, code: "taken", nameAr: u?.nameAr ?? "", nameEn: u?.nameEn ?? "" };
}

export async function addIncidentNote(incidentId: string, note: string) {
  const user = await requireAccess("incidents");
  if (!note.trim()) return;
  await addEvent(incidentId, "note", { note: note.trim() }, { userId: user.id });
  refresh();
}

// ---------- fuel ----------

export async function fuelVerdictAction(incidentId: string, verdict: s.FuelVerdict, note: string, fix: DataFix = {}) {
  const user = await requireAccess("fuel");
  const r = await decideFuel(incidentId, verdict, note, { userId: user.id }, fix);
  refresh();
  return r;
}

export async function importFuelAction(rows: FuelImportRow[]) {
  await requireAccess("fuel");
  const res = await importFuel(rows.slice(0, 5000));
  refresh();
  return res;
}

export async function askDriverFuelAction(incidentId: string) {
  const user = await requireAccess("fuel");
  await askDriverAboutFuel(incidentId, { userId: user.id });
  refresh();
}

export async function fuelAnswerAction(incidentId: string, answer: string) {
  const user = await requireAccess("fuel");
  await recordFuelAnswer(incidentId, answer, { userId: user.id });
  refresh();
}

export async function confirmFuelWorkOrderAction(incidentId: string) {
  const user = await requireAccess("fuel");
  const id = await confirmFuelWorkOrder(incidentId, { userId: user.id });
  refresh();
  return id;
}

// ---------- maintenance ----------

// The New WO form: everything is picked, so the title is built from it
// (docs/ux/maintenance.md, Flow 4). "Other" needs a note.
export async function createWorkOrderAction(input: {
  vehicleId: string;
  kind: s.WoKind;
  serviceKeys: string[];
  system: string | null;
  symptom: string | null;
  canContinue: boolean | null;
  note: string;
  workshopId: string | null;
  incidentId: string | null;
  issueIds?: string[];
  locale: string;
}) {
  const user = await requireAccess("maintenance");
  // Opening it from an incident is a hand-off, which closes the incident:
  // only its assignee or someone above them may do that.
  if (input.incidentId && !(await mayClose(input.incidentId, user))) {
    const [inc] = await db.select({ status: s.incidents.status }).from(s.incidents).where(eq(s.incidents.id, input.incidentId));
    if (inc?.status !== "closed") throw new Error("Not allowed");
  }
  const note = input.note.trim() || null;
  const preventive = input.kind === "preventive";
  let title: { ar: string; en: string };
  if (preventive) {
    const keys = input.serviceKeys.filter(isServiceKey);
    if (!keys.length) throw new Error("Pick a service");
    // A service already booked for this vehicle isn't booked twice.
    const booked = (await listServiceSchedule(new Date(), { vehicleId: input.vehicleId })).filter((r) => r.openWorkOrder).map((r) => r.service.key);
    if (keys.some((k) => booked.includes(k))) throw new Error("Already booked");
    input.serviceKeys = keys;
    const names = (l: "ar" | "en") => keys.map((k) => getInsightsDictionary(l).pm.services[k]).join(" + ");
    title = keys.length === 1 ? { ar: serviceByKey(keys[0])!.titleAr, en: serviceByKey(keys[0])!.titleEn } : { ar: `صيانة دورية: ${names("ar")}`, en: `Scheduled service: ${names("en")}` };
  } else {
    const sys = systemByKey(input.system);
    if (!sys) throw new Error("Pick a system");
    if (sys.symptoms.length && !input.symptom) throw new Error("Pick what's wrong");
    if (input.canContinue === null) throw new Error("Can it keep working?");
    if ((sys.key === OTHER || input.symptom === OTHER) && !note) throw new Error("Add a note");
    title = faultTitle(sys.key, input.symptom);
  }
  const id = await createWorkOrder({
    vehicleId: input.vehicleId,
    titleAr: title.ar,
    titleEn: title.en,
    workshopId: input.workshopId,
    incidentId: input.incidentId,
    issueIds: input.issueIds,
    form: {
      kind: input.kind,
      serviceKeys: preventive ? input.serviceKeys : null,
      system: preventive ? null : input.system,
      symptom: preventive ? null : input.symptom,
      canContinue: preventive ? null : input.canContinue,
      note,
      attachments: 0, // counted as the files arrive (server/wo-files.ts)
    },
    actor: { userId: user.id },
  });
  refresh();
  // The form uploads its files to the new order, then opens it.
  return { ok: true as const, id };
}

const money = (n: number) => Number.isFinite(n) && n >= 0;

export async function setQuoteAction(id: string, partsSar: number, laborSar: number) {
  const user = await requireAccess("maintenance");
  if (!money(partsSar) || !money(laborSar)) return { ok: false as const, code: "cost_required" as const };
  await setQuote(id, partsSar, laborSar, { userId: user.id });
  refresh();
  return { ok: true as const };
}

export async function decideQuoteAction(id: string, approve: boolean, reason = "") {
  const user = await requireAccess("maintenance", "view");
  if (!canApproveQuote(user.role)) throw new Error("Not allowed");
  if (!approve && !reason.trim()) return { ok: false as const, code: "reason_required" as const };
  const r = await decideQuote(id, approve, reason, { userId: user.id, role: user.role });
  if (r.ok) refresh();
  return r;
}

// ETA (a Riyadh "YYYY-MM-DD", or "" to clear) and the accident's Najm / insurance numbers.
export async function setWorkOrderDetailsAction(id: string, input: { eta?: string; najmReportNo?: string; insurer?: string; claimNo?: string }) {
  const user = await requireAccess("maintenance");
  const text = (v?: string) => (v === undefined ? undefined : v.trim().slice(0, 60) || null);
  await setWorkOrderDetails(
    id,
    {
      ...(input.eta !== undefined && { etaAt: input.eta ? riyadh(input.eta, "17:00") : null }),
      najmReportNo: text(input.najmReportNo),
      insurer: text(input.insurer),
      claimNo: text(input.claimNo),
    },
    { userId: user.id }
  );
  refresh();
  return { ok: true as const };
}

export async function moveWorkOrderAction(
  id: string,
  to: s.WorkOrderStatus,
  extra: { costSar?: number; reason?: string; partsSar?: number; laborSar?: number; resolution?: s.WoResolution; invoiceNo?: string } = {}
) {
  const user = await requireAccess("maintenance");
  const { costSar, reason, partsSar, laborSar, resolution, invoiceNo } = extra;
  const r = await moveWorkOrder(id, to, { userId: user.id }, { costSar, reason, partsSar, laborSar, resolution, invoiceNo });
  // An overrun saved the cost and sent it for approval: the page changed.
  if (r.ok || r.code === "overrun") refresh();
  return r;
}

export async function setWorkshopAction(id: string, workshopId: string) {
  const user = await requireAccess("maintenance");
  const [wo] = await db.select({ status: s.workOrders.status }).from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo || !["open", "assigned", "in_progress"].includes(wo.status)) return { ok: false as const, code: "not_allowed" as const };
  // A new workshop starts the quote over.
  const reset = wo.status === "open" ? {} : { quotePartsSar: null, quoteLaborSar: null, approval: null, approvalByUserId: null, approvalAt: null };
  await db.update(s.workOrders).set({ workshopId, ...reset }).where(eq(s.workOrders.id, id));
  const r = await moveWorkOrder(id, "assigned", { userId: user.id });
  if (r.ok) refresh();
  return r;
}

export async function addIssueToWorkOrderAction(issueId: string, workOrderId: string) {
  const user = await requireAccess("maintenance");
  const r = await addIssueToWorkOrder(issueId, workOrderId, { userId: user.id });
  if (r.ok) refresh();
  return r;
}

export async function dismissIssueAction(issueId: string, note: string) {
  const user = await requireAccess("maintenance");
  const r = await dismissIssue(issueId, note, { userId: user.id });
  if (r.ok) refresh();
  return r;
}

// ---------- shipments ----------

export async function assignTripAction(tripId: string, vehicleId: string): Promise<AssignResult> {
  const user = await requireAccess("shipments");
  const result = await assignShipment(tripId, vehicleId, { userId: user.id });
  if (result.ok) refresh();
  return result;
}

// Dates come from the form as Riyadh wall-clock "YYYY-MM-DD" + "HH:MM".
const riyadh = (day: string, time: string) => new Date(`${day}T${time || "00:00"}:00+03:00`);
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function createShipmentAction(form: FormData): Promise<ShipmentResult> {
  const user = await requireAccess("shipments");
  const day = str(form, "day");
  const input: ShipmentInput = {
    branchId: str(form, "branchId"),
    customer: str(form, "customer"),
    customerRef: str(form, "customerRef"),
    pickupId: str(form, "pickupId"),
    destinationId: str(form, "destinationId"),
    addressNote: str(form, "addressNote"),
    windowStart: riyadh(day, str(form, "from")),
    windowEnd: riyadh(day, str(form, "to")),
    weightKg: Number(str(form, "weightKg")),
    cargo: str(form, "cargo"),
    recipientName: str(form, "recipientName"),
    recipientPhone: str(form, "recipientPhone"),
  };
  const res = await createShipment(input, { userId: user.id });
  if (res.ok) refresh();
  return res;
}

export async function editShipmentAction(id: string, form: FormData): Promise<ShipmentResult> {
  const user = await requireAccess("shipments");
  const day = str(form, "day");
  const input: ShipmentEdit = {
    destinationId: str(form, "destinationId"),
    addressNote: str(form, "addressNote"),
    windowStart: riyadh(day, str(form, "from")),
    windowEnd: riyadh(day, str(form, "to")),
    weightKg: Number(str(form, "weightKg")),
    cargo: str(form, "cargo"),
    recipientName: str(form, "recipientName"),
    recipientPhone: str(form, "recipientPhone"),
  };
  const res = await editShipment(id, input, { userId: user.id });
  if (res.ok) refresh();
  return res;
}

export async function importShipmentsAction(rows: ImportRow[], fileName: string) {
  const user = await requireAccess("shipments");
  const res = await importShipments(rows.slice(0, 2000), fileName.slice(0, 200), user.id);
  refresh();
  return res;
}

export async function deletePendingImportAction() {
  const user = await requireAccess("shipments");
  await deletePendingImport(user.id);
  refresh();
}

export async function quickEditShipmentAction(id: string, input: QuickEdit): Promise<ShipmentResult> {
  const user = await requireAccess("shipments");
  const res = await quickEditShipment(id, input, { userId: user.id });
  if (res.ok) refresh();
  return res;
}

export async function cancelShipmentAction(id: string, reason: string): Promise<CancelResult> {
  const user = await requireAccess("shipments");
  const res = await cancelShipment(id, reason, { userId: user.id });
  if (res.ok) refresh();
  return res;
}

// ---------- compliance ----------

// Who may renew (lib/auth/permissions.ts): Admin and Ops any document,
// Maintenance only its own (Fahas).
async function requireDocumentEditor(docId: string) {
  const user = await requireAccess("compliance");
  const [doc] = await db.select({ type: s.documents.type }).from(s.documents).where(eq(s.documents.id, docId));
  if (!doc || !canSeeDocument(user.role, doc.type)) throw new Error("Not allowed");
  return user;
}

export async function startRenewalAction(docId: string) {
  const user = await requireDocumentEditor(docId);
  await startRenewal(docId, user.id);
  refresh();
}

export async function renewDocumentAction(docId: string, input: { number: string; expiresAt: string }): Promise<RenewResult> {
  const user = await requireDocumentEditor(docId);
  // The form sends a calendar date (YYYY-MM-DD); store it as UTC midnight like the seed.
  const expiresAt = new Date(`${input.expiresAt}T00:00:00Z`);
  const result = await renewDocument(docId, { number: input.number, expiresAt }, user.id);
  if (result.ok) refresh();
  return result;
}

// Fahas is done at an MVPI centre, so Maintenance takes the truck there:
// one work order per lapsing inspection, opened from the document page.
export async function fahasWorkOrderAction(docId: string) {
  const user = await requireAccess("maintenance");
  const [doc] = await db.select({ type: s.documents.type, vehicleId: s.documents.vehicleId }).from(s.documents).where(eq(s.documents.id, docId));
  if (doc?.type !== "fahas" || !doc.vehicleId) throw new Error("Not a vehicle inspection");
  const open = await openFahasWorkOrder(doc.vehicleId);
  if (open) return { ok: true as const, id: open };
  const id = await createWorkOrder({
    vehicleId: doc.vehicleId,
    titleAr: FAHAS_TITLE.ar,
    titleEn: FAHAS_TITLE.en,
    form: { kind: "preventive", note: null, attachments: 0 },
    actor: { userId: user.id },
  });
  refresh();
  return { ok: true as const, id };
}

// ---------- messages ----------

export async function sendMessageAction(driverId: string, input: { templateKey?: TemplateKey; body?: string }) {
  const user = await requireAccess("messages");
  if (input.templateKey) {
    await sendTemplate(driverId, input.templateKey, {}, { fromUserId: user.id });
  } else if (input.body?.trim()) {
    await db.insert(s.messages).values({
      id: newId("msg"),
      driverId,
      fromDriver: false,
      fromUserId: user.id,
      body: input.body.trim(),
      createdAt: new Date(),
    });
  }
  refresh();
}

// ---------- demo controls ----------
// Open to every demo role. Each one lands where that role can follow the
// story, or on its own Home when the role can't open that page.

const demoTarget = (role: s.Role, locale: string, module: Module, path: string) =>
  canView(role, module) ? `/${locale}/${path}` : `/${locale}/${ROLE_HOME[role]}`;

export async function playHeroAction(locale: string) {
  const user = await requireUser();
  const incidentId = await playHeroScenario();
  refresh();
  redirect(demoTarget(user.role, locale, "incidents", `incidents/${incidentId}`));
}

export async function cutWaslAction(locale: string) {
  const user = await requireUser();
  const vehicleId = await cutWaslSignal();
  refresh();
  redirect(vehicleId ? demoTarget(user.role, locale, "vehicles", `vehicles/${vehicleId}`) : demoTarget(user.role, locale, "compliance", "compliance"));
}

export async function restoreWaslAction(locale: string) {
  const user = await requireUser();
  await restoreWaslSignal();
  refresh();
  redirect(demoTarget(user.role, locale, "compliance", "compliance"));
}

// The tracker reports a hard impact on a truck: its driver's phone asks "Are
// you OK?". The office stays where it is and sees the incident if no "I'm OK" comes.
export async function hardImpactAction() {
  await requireUser();
  const hit = await simulateHardImpact();
  if (!hit) return { ok: false as const, code: "no_vehicle" };
  refresh();
  return {
    ok: true as const,
    driver: { nameAr: hit.driver.nameAr, nameEn: hit.driver.nameEn },
    plate: `${hit.vehicle.plateLetters} ${hit.vehicle.plateNumber}`,
  };
}

export async function resetDemoAction(locale: string) {
  const user = await requireUser();
  await resetDemo();
  await runEngine(new Date(), true);
  refresh();
  redirect(`/${locale}/${ROLE_HOME[user.role]}`);
}

// ---------- driver app ----------

export async function driverAckAction(messageId: string) {
  const driver = await requireDriver();
  await acknowledgeMessage(messageId, driver.id);
  refresh();
}

export async function driverReportAction(input: {
  category: s.IssueCategory;
  canContinue: boolean;
  hasPhoto: boolean;
  hasVoiceNote: boolean;
}) {
  const driver = await requireDriver();
  await reportIssue({ driverId: driver.id, ...input });
  refresh();
}

// SOS or accident (Flow 5). Pressing SOS (or choosing Accident) opens "Are
// you OK?" on the phone and registers the check, so the server can still
// raise it if the phone goes quiet before an answer.
export async function driverSosStartAction() {
  const driver = await requireDriver();
  const check = await startSafetyCheck({ driverId: driver.id, trigger: "sos" });
  refresh();
  return { ok: true as const, id: check.id };
}

const ANSWERS: s.SafetyAnswer[] = ["ok", "help", "hurt", "no_answer"];

export async function driverSosAnswerAction(input: {
  checkId: string | null;
  answer: s.SafetyAnswer;
  phoneLat?: number | null;
  phoneLng?: number | null;
}) {
  const driver = await requireDriver();
  if (!ANSWERS.includes(input.answer)) throw new Error("Unknown answer");
  // The start didn't reach the server (the connection came back just now).
  const checkId = input.checkId ?? (await startSafetyCheck({ driverId: driver.id, trigger: "sos" })).id;
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const check = await answerSafetyCheck(checkId, input.answer, {
    driverId: driver.id,
    phoneLat: num(input.phoneLat),
    phoneLng: num(input.phoneLng),
  });
  refresh();
  return { ok: true as const, id: check.id, incidentId: check.incidentId };
}

export async function driverSosCloseAction(checkId: string) {
  const driver = await requireDriver();
  await closeSafetyCheck(checkId, driver.id);
  refresh();
}

export async function driverTripAction(tripId: string, to: "in_progress" | "delivered") {
  const driver = await requireDriver();
  await setShipmentProgress(tripId, driver.id, to);
  refresh();
}

// Fuel Flow 5: the driver scans the receipt's QR, or sends the photo alone.
export async function driverFuelLogAction(input: DriverFill) {
  const driver = await requireDriver();
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const res = await logDriverFill(driver.id, {
    qr: typeof input.qr === "string" ? input.qr.slice(0, 2000) : null,
    phoneLat: num(input.phoneLat),
    phoneLng: num(input.phoneLng),
  });
  if (res.ok) refresh();
  return res;
}

export async function driverFailAction(tripId: string, reason: FailReason) {
  const driver = await requireDriver();
  if (!FAIL_REASONS.includes(reason)) throw new Error("Unknown reason");
  await failDelivery(tripId, driver.id, reason);
  refresh();
}
