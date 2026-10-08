"use server";

// The Fuel side panel's actions (docs/ux/fuel.md, Panel). A flagged fill is
// tied to an incident through its fuel_anomaly alert; closing that incident
// is what takes the fill out of "Needs attention".
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { FUEL_RULES, type FuelFlag } from "@/domain/fuel/anomaly";
import { fillQuestion, fillTag } from "@/domain/fuel/ask";
import { CLOSE_REASONS } from "@/domain/incident/lifecycle";
import { requireAccess } from "@/lib/auth/guard";
import { addEvent, newId } from "./incidents";
import { closeAs, type HandleResult } from "./handle-incident";
import { createWorkOrder } from "./operations";

const refresh = () => revalidatePath("/[lang]", "layout");
const NOT_AVAILABLE = { ok: false, code: "not_available" } as const;

async function loadFill(txId: string) {
  const [[tx], [alert]] = await Promise.all([
    db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.id, txId)),
    db
      .select({ incidentId: s.alerts.incidentId, data: s.alerts.data })
      .from(s.alerts)
      .where(sql`${s.alerts.type} = 'fuel_anomaly' and ${s.alerts.data}->>'transactionId' = ${txId}`),
  ]);
  if (!tx) return null;
  const flags = ((alert?.data as { flags?: FuelFlag[] } | undefined)?.flags ?? []).filter((f) => FUEL_RULES.includes(f.kind));
  return { tx, flags, incidentId: alert?.incidentId ?? null };
}

// The first message is the reason's question as a template (translated for
// the driver). Anything the office types itself goes as written.
export async function askDriverAboutFillAction(txId: string, input: { body?: string }): Promise<HandleResult> {
  const user = await requireAccess("fuel");
  const fill = await loadFill(txId);
  if (!fill?.tx.driverId) return NOT_AVAILABLE;
  const body = input.body?.trim();
  const question = body ? null : fillQuestion(fill.tx, fill.flags);
  if (!body && !question) return NOT_AVAILABLE;
  await db.insert(s.messages).values({
    id: newId("msg"),
    driverId: fill.tx.driverId,
    fromDriver: false,
    fromUserId: user.id,
    templateKey: question?.key ?? null,
    params: question?.params ?? fillTag(fill.tx),
    body: body ?? null,
    incidentId: fill.incidentId,
    createdAt: new Date(),
  });
  if (fill.incidentId) await addEvent(fill.incidentId, "action", { action: "fuel_driver_asked" }, { userId: user.id });
  refresh();
  return { ok: true };
}

// "Not a problem": closes the fill's incident with a reason, nobody blamed.
export async function fillNotAProblemAction(txId: string, reason: s.CloseReason, note: string): Promise<HandleResult> {
  const user = await requireAccess("fuel");
  const fill = await loadFill(txId);
  if (!fill?.incidentId || !CLOSE_REASONS.includes(reason)) return NOT_AVAILABLE;
  const r = await closeAs(fill.incidentId, user, { kind: "no_action", reason, note: note.trim() || undefined });
  if (r.ok) refresh();
  return r;
}

// A note stays on the fill (its incident's timeline) and closes nothing.
export async function fillNoteAction(txId: string, note: string): Promise<HandleResult> {
  const user = await requireAccess("fuel");
  const fill = await loadFill(txId);
  if (!fill?.incidentId || !note.trim()) return NOT_AVAILABLE;
  await addEvent(fill.incidentId, "note", { note: note.trim() }, { userId: user.id });
  refresh();
  return { ok: true };
}

// A maintenance order for the vehicle, linked to the fill's incident (a
// hand-off: the incident closes and the fill no longer needs attention).
export async function fillWorkOrderAction(txId: string, title: string, locale: string) {
  const user = await requireAccess("fuel");
  const fill = await loadFill(txId);
  if (!fill || !title.trim()) return NOT_AVAILABLE;
  const id = await createWorkOrder({
    vehicleId: fill.tx.vehicleId,
    titleAr: title.trim(),
    titleEn: title.trim(),
    incidentId: fill.incidentId,
    actor: { userId: user.id },
  });
  refresh();
  redirect(`/${locale}/maintenance/${id}`);
}
