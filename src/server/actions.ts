"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import type { TemplateKey } from "@/domain/messages/templates";
import { requireDriver, requireUser } from "@/lib/session";
import { requireAccess } from "@/lib/auth/guard";
import { canSeeDocument, canView, type Module } from "@/lib/auth/permissions";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { addEvent, assignIncident, closeIncident, newId, takeIfOpen } from "./incidents";
import {
  acknowledgeMessage,
  assignTrip,
  createWorkOrder,
  decideFuel,
  moveWorkOrder,
  renewDocument,
  reportIssue,
  sendTemplate,
  setTripProgress,
  startRenewal,
  type AssignResult,
  type RenewResult,
} from "./operations";
import { cutWaslSignal, playHeroScenario, resetDemo, restoreWaslSignal, simulateHardImpact } from "./demo";
import { answerSafetyCheck, closeSafetyCheck, startSafetyCheck } from "./sos";
import { runEngine } from "./engine";

// Every page reads fresh data; this refreshes whatever the user is looking at.
const refresh = () => revalidatePath("/[lang]", "layout");

// ---------- incidents ----------

// Take it, or close it as a quick fix (note) or as nothing needed (reason).
// Who may close (assignee or someone above) comes with the handle flow.
export async function incidentAction(
  incidentId: string,
  input: { op: "take" } | { op: "quick_fix"; note: string } | { op: "no_action"; reason: s.CloseReason; note?: string }
) {
  const user = await requireAccess("incidents");
  const actor = { userId: user.id };
  if (input.op === "take") await assignIncident(incidentId, user.id, actor);
  else {
    // A person closing an incident nobody took becomes its assignee first.
    await takeIfOpen(incidentId, actor);
    await closeIncident(incidentId, input.op === "quick_fix" ? { kind: "quick_fix", note: input.note } : { kind: "no_action", reason: input.reason, note: input.note }, actor);
  }
  refresh();
}

export async function addIncidentNote(incidentId: string, note: string) {
  const user = await requireAccess("incidents");
  if (!note.trim()) return;
  await addEvent(incidentId, "note", { note: note.trim() }, { userId: user.id });
  refresh();
}

// ---------- fuel ----------

export async function fuelVerdictAction(incidentId: string, verdict: s.FuelVerdict, note: string) {
  const user = await requireAccess("fuel");
  await decideFuel(incidentId, verdict, note, { userId: user.id });
  refresh();
}

// ---------- maintenance ----------

export async function createWorkOrderAction(input: {
  vehicleId: string;
  titleAr: string;
  titleEn: string;
  workshopId: string | null;
  incidentId: string | null;
  issueIds?: string[];
  locale: string;
}) {
  const user = await requireAccess("maintenance");
  const id = await createWorkOrder({ ...input, actor: { userId: user.id } });
  refresh();
  redirect(`/${input.locale}/maintenance/${id}`);
}

export async function moveWorkOrderAction(id: string, to: s.WorkOrderStatus, costSar?: number) {
  const user = await requireAccess("maintenance");
  await moveWorkOrder(id, to, { userId: user.id }, { costSar });
  refresh();
}

export async function setWorkshopAction(id: string, workshopId: string) {
  const user = await requireAccess("maintenance");
  await db.update(s.workOrders).set({ workshopId }).where(eq(s.workOrders.id, id));
  await moveWorkOrder(id, "assigned", { userId: user.id });
  refresh();
}

// ---------- dispatch ----------

export async function assignTripAction(tripId: string, vehicleId: string): Promise<AssignResult> {
  const user = await requireAccess("dispatch");
  const result = await assignTrip(tripId, vehicleId, { userId: user.id });
  if (result.ok) refresh();
  return result;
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
  await requireDocumentEditor(docId);
  await startRenewal(docId);
  refresh();
}

export async function renewDocumentAction(docId: string, input: { number: string; expiresAt: string }): Promise<RenewResult> {
  await requireDocumentEditor(docId);
  // The form sends a calendar date (YYYY-MM-DD); store it as UTC midnight like the seed.
  const expiresAt = new Date(`${input.expiresAt}T00:00:00Z`);
  const result = await renewDocument(docId, { number: input.number, expiresAt });
  if (result.ok) refresh();
  return result;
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
  await setTripProgress(tripId, driver.id, to);
  refresh();
}
