"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { isDriverLocale } from "@/i18n/config";
import type { TemplateKey } from "@/domain/messages/templates";
import { DRIVER_COOKIE, requireDriver, requireUser } from "@/lib/session";
import { addEvent, newId, transitionIncident } from "./incidents";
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
import { cutWaslSignal, playHeroScenario, resetDemo, restoreWaslSignal } from "./demo";
import { runEngine } from "./engine";

// Every page reads fresh data; this refreshes whatever the user is looking at.
const refresh = () => revalidatePath("/[lang]", "layout");

// ---------- incidents ----------

export async function incidentAction(
  incidentId: string,
  to: "acknowledged" | "resolved" | "closed" | "dismissed" | "in_progress",
  text?: string
) {
  const user = await requireUser();
  await transitionIncident(incidentId, to, { userId: user.id }, to === "dismissed" ? { reason: text } : { resolution: text });
  refresh();
}

export async function addIncidentNote(incidentId: string, note: string) {
  const user = await requireUser();
  if (!note.trim()) return;
  await addEvent(incidentId, "note", { note: note.trim() }, { userId: user.id });
  refresh();
}

// ---------- fuel ----------

export async function fuelVerdictAction(incidentId: string, verdict: s.FuelVerdict, note: string) {
  const user = await requireUser();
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
  const user = await requireUser();
  const id = await createWorkOrder({ ...input, actor: { userId: user.id } });
  refresh();
  redirect(`/${input.locale}/maintenance/${id}`);
}

export async function moveWorkOrderAction(id: string, to: s.WorkOrderStatus, costSar?: number) {
  const user = await requireUser();
  await moveWorkOrder(id, to, { userId: user.id }, { costSar });
  refresh();
}

export async function setWorkshopAction(id: string, workshopId: string) {
  const user = await requireUser();
  await db.update(s.workOrders).set({ workshopId }).where(eq(s.workOrders.id, id));
  await moveWorkOrder(id, "assigned", { userId: user.id });
  refresh();
}

// ---------- dispatch ----------

export async function assignTripAction(tripId: string, vehicleId: string): Promise<AssignResult> {
  const user = await requireUser();
  const result = await assignTrip(tripId, vehicleId, { userId: user.id });
  if (result.ok) refresh();
  return result;
}

// ---------- compliance ----------

// Features.md §0: compliance is full access for admin + ops manager, view-only for others.
const COMPLIANCE_EDITORS: s.Role[] = ["admin", "ops_manager"];

export async function startRenewalAction(docId: string) {
  const user = await requireUser();
  if (!COMPLIANCE_EDITORS.includes(user.role)) throw new Error("Not allowed");
  await startRenewal(docId, { userId: user.id });
  refresh();
}

export async function renewDocumentAction(docId: string, input: { number: string; expiresAt: string }): Promise<RenewResult> {
  const user = await requireUser();
  if (!COMPLIANCE_EDITORS.includes(user.role)) throw new Error("Not allowed");
  // The form sends a calendar date (YYYY-MM-DD); store it as UTC midnight like the seed.
  const expiresAt = new Date(`${input.expiresAt}T00:00:00Z`);
  const result = await renewDocument(docId, { number: input.number, expiresAt }, { userId: user.id });
  if (result.ok) refresh();
  return result;
}

// ---------- messages ----------

export async function sendMessageAction(driverId: string, input: { templateKey?: TemplateKey; body?: string }) {
  const user = await requireUser();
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

export async function playHeroAction(locale: string) {
  await requireUser();
  const incidentId = await playHeroScenario();
  refresh();
  redirect(`/${locale}/incidents/${incidentId}`);
}

export async function cutWaslAction(locale: string) {
  await requireUser();
  const vehicleId = await cutWaslSignal();
  refresh();
  redirect(vehicleId ? `/${locale}/vehicles/${vehicleId}` : `/${locale}/compliance`);
}

export async function restoreWaslAction(locale: string) {
  await requireUser();
  await restoreWaslSignal();
  refresh();
  redirect(`/${locale}/compliance`);
}

export async function resetDemoAction(locale: string) {
  await requireUser();
  await resetDemo();
  await runEngine(new Date(), true);
  refresh();
  redirect(`/${locale}/overview`);
}

// ---------- driver app ----------

export async function driverLoginAction(driverId: string, lang: string) {
  (await cookies()).set(DRIVER_COOKIE, driverId, { httpOnly: true, sameSite: "lax", path: "/" });
  const [driver] = await db.select().from(s.drivers).where(eq(s.drivers.id, driverId));
  // The app opens in the driver's own language, whatever the URL said.
  const target = driver && isDriverLocale(driver.language) ? driver.language : isDriverLocale(lang) ? lang : "ar";
  redirect(`/${target}/driver`);
}

export async function driverLogoutAction(lang: string) {
  (await cookies()).delete(DRIVER_COOKIE);
  redirect(`/${lang}/driver/login`);
}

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

export async function driverTripAction(tripId: string, to: "in_progress" | "delivered") {
  const driver = await requireDriver();
  await setTripProgress(tripId, driver.id, to);
  refresh();
}
