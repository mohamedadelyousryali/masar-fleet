import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getIncident, nextStepInput } from "@/db/queries/ops";
import { canClose, canTake } from "@/domain/incident/authority";
import { HAND_OFF_MODULE, availableHandOffs, workOrderTitle, type HandOffTarget } from "@/domain/incident/next-step";
import type { CloseOutcome } from "@/domain/incident/lifecycle";
import { canAct } from "@/lib/auth/permissions";
import en from "@/i18n/dictionaries/en.json";
import ar from "@/i18n/dictionaries/ar.json";
import { addEvent, assignIncident, closeIncident, newId, takeIfOpen } from "./incidents";
import { createWorkOrder } from "./operations";

// Flow 2, "Handle an incident" (docs/ux/incidents.md): take it, then close it
// one of three ways. Every check happens here, on the server, whatever the
// page showed: refusals come back as values so the person sees why.

type Person = Pick<s.User, "id" | "role">;
export type HandleResult = { ok: true; id?: string } | { ok: false; code: "not_allowed" | "not_available" };

const NOT_ALLOWED = { ok: false, code: "not_allowed" } as const;
const NOT_AVAILABLE = { ok: false, code: "not_available" } as const;

async function loadHeld(incidentId: string) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) return null;
  const [assignee] = inc.assigneeUserId ? await db.select({ role: s.users.role }).from(s.users).where(eq(s.users.id, inc.assigneeUserId)) : [];
  return { inc, assigneeRole: assignee?.role ?? null };
}

// "Assign to me".
export async function takeIncident(incidentId: string, me: Person): Promise<HandleResult> {
  const held = await loadHeld(incidentId);
  if (!held) return NOT_AVAILABLE;
  if (held.inc.assigneeUserId === me.id) return { ok: true };
  if (!canTake(me, held.inc, held.assigneeRole)) return held.inc.status === "closed" ? NOT_AVAILABLE : NOT_ALLOWED;
  await assignIncident(incidentId, me.id, { userId: me.id });
  return { ok: true };
}

// Only the assignee or someone above them closes; nobody on it yet → the
// closer's team (or above) and they become the assignee first.
export async function mayClose(incidentId: string, me: Person) {
  const held = await loadHeld(incidentId);
  return !!held && canClose(me, held.inc, held.assigneeRole);
}

// "Nothing" (with a reason) or "A quick fix" (with a note).
export async function closeAs(
  incidentId: string,
  me: Person,
  outcome: Extract<CloseOutcome, { kind: "no_action" | "quick_fix" }>
): Promise<HandleResult> {
  const held = await loadHeld(incidentId);
  if (!held || held.inc.status === "closed") return NOT_AVAILABLE;
  if (!canClose(me, held.inc, held.assigneeRole)) return NOT_ALLOWED;
  const actor = { userId: me.id };
  await takeIfOpen(incidentId, actor);
  await closeIncident(incidentId, outcome, actor);
  return { ok: true };
}

// "Work in another module": create the work order, fuel check or trip cover,
// then close the incident. Both sides link (the target keeps incidentId; the
// incident's timeline and "Linked work" point at the target).
export async function handOff(incidentId: string, me: Person, target: HandOffTarget): Promise<HandleResult> {
  const held = await loadHeld(incidentId);
  if (!held || held.inc.status === "closed") return NOT_AVAILABLE;
  if (!canClose(me, held.inc, held.assigneeRole) || !canAct(me.role, HAND_OFF_MODULE[target])) return NOT_ALLOWED;
  const inc = await getIncident(incidentId);
  if (!inc || !availableHandOffs(nextStepInput(inc)).includes(target)) return NOT_AVAILABLE;
  const actor = { userId: me.id };
  await takeIfOpen(incidentId, actor);

  if (target === "work_order") {
    const title = workOrderTitle(inc.alerts, { ar: ar.issueCategory, en: en.issueCategory });
    const openIssues = inc.issues.filter((i) => i.status === "open").map((i) => i.id);
    // createWorkOrder records the hand-off and closes the incident.
    const id = await createWorkOrder({
      vehicleId: inc.vehicle.id,
      titleAr: title.ar,
      titleEn: title.en,
      incidentId,
      issueIds: openIssues,
      actor,
    });
    return { ok: true, id };
  }

  if (target === "fuel_check") {
    const txId = (inc.alerts.find((a) => a.type === "fuel_anomaly")?.data as { transactionId?: string } | undefined)?.transactionId ?? null;
    const id = newId("fi");
    await db.insert(s.fuelInvestigations).values({ id, incidentId, vehicleId: inc.vehicle.id, transactionId: txId });
    await addEvent(incidentId, "action", { action: "fuel_check_opened", investigationId: id }, actor);
    await closeIncident(incidentId, { kind: "hand_off" }, actor);
    return { ok: true, id };
  }

  // Trip cover: a person confirmed the truck can't do its trips, so they go
  // back to Dispatch, linked to this incident. Never done automatically.
  const ids = inc.upcomingTrips.map((t) => t.id);
  await db
    .update(s.trips)
    .set({ status: "planned", needsReassignment: true, previousVehicleId: inc.vehicle.id, vehicleId: null, driverId: null, incidentId, startedAt: null })
    .where(and(inArray(s.trips.id, ids), inArray(s.trips.status, ["assigned", "in_progress"])));
  await addEvent(incidentId, "action", { action: "trips_to_dispatch", tripsReleased: ids.length }, actor);
  await closeIncident(incidentId, { kind: "hand_off" }, actor);
  return { ok: true };
}
