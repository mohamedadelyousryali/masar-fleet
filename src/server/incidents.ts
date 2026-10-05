import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { decideGrouping } from "@/domain/incident/grouping";
import { ACTIVE_STATUSES, canTransition, validOutcome, type CloseOutcome } from "@/domain/incident/lifecycle";
import { ALERT_DEFAULTS, SLA_MINUTES, maxSeverity } from "@/domain/incident/routing";

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

type Actor = { userId?: string; driverId?: string };

export async function addEvent(
  incidentId: string,
  kind: string,
  data: Record<string, unknown> = {},
  actor: Actor = {},
  at: Date = new Date()
) {
  await db.insert(s.incidentEvents).values({
    id: newId("ev"),
    incidentId,
    at,
    kind,
    actorUserId: actor.userId ?? null,
    actorDriverId: actor.driverId ?? null,
    data,
  });
}

// An alert fires → store it → group it (D13) → maybe open a new incident.
// Returns the incident it ended up in (or null if suppressed).
export async function raiseAlert(input: {
  type: s.AlertType;
  vehicleId: string;
  data?: Record<string, unknown>;
  severity?: s.Severity;
  at?: Date;
  scripted?: boolean;
}) {
  const at = input.at ?? new Date();
  const severity = input.severity ?? ALERT_DEFAULTS[input.type].severity;
  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, input.vehicleId));
  const open = await db
    .select()
    .from(s.incidents)
    .where(and(eq(s.incidents.vehicleId, input.vehicleId), inArray(s.incidents.status, ACTIVE_STATUSES)));

  const decision = decideGrouping(
    { vehicleId: input.vehicleId, type: input.type, firedAt: at },
    open,
    vehicle?.status === "in_maintenance"
  );

  const alertId = newId("al");
  let incidentId: string | null = null;

  if (decision.kind === "attach") {
    incidentId = decision.incidentId;
    const inc = open.find((i) => i.id === incidentId)!;
    const sev = maxSeverity(inc.severity, severity);
    if (sev !== inc.severity) {
      await db.update(s.incidents).set({ severity: sev, slaMinutes: SLA_MINUTES[sev] }).where(eq(s.incidents.id, incidentId));
    }
  } else if (decision.kind === "new") {
    incidentId = newId("inc");
    await db.insert(s.incidents).values({
      id: incidentId,
      vehicleId: input.vehicleId,
      primaryType: input.type,
      severity,
      status: "open",
      ownerRole: ALERT_DEFAULTS[input.type].owner,
      openedAt: at,
      slaMinutes: SLA_MINUTES[severity],
      scripted: input.scripted ?? false,
    });
    await addEvent(incidentId, "opened", { type: input.type }, {}, at);
  }

  await db.insert(s.alerts).values({
    id: alertId,
    type: input.type,
    severity,
    vehicleId: input.vehicleId,
    data: input.data ?? {},
    firedAt: at,
    incidentId,
  });
  if (incidentId) await addEvent(incidentId, "alert_attached", { alertId, type: input.type, ...(input.data ?? {}) }, {}, at);
  return incidentId;
}

async function load(incidentId: string) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) throw new Error("Incident not found");
  return inc;
}

// Put one named person on the incident (Flow 4). The time limit restarts
// from now (assignedAt) and the escalation ladder starts over; the incident's
// age in reports still counts from openedAt.
//
// Conflict protection: the write only lands if the incident still has the
// assignee the caller saw (`expected`; null = nobody). When two people press
// "Assign to me" at once, the first wins and the second gets "taken" with the
// name of whoever has it now. Without `expected`, it replaces whoever is on it.
export type AssignResult =
  | { ok: true; changed: boolean }
  | { ok: false; code: "taken" | "closed"; assigneeUserId: string | null };

export async function assignIncident(
  incidentId: string,
  assigneeUserId: string,
  actor: Actor,
  expected?: { assigneeUserId: string | null }
): Promise<AssignResult> {
  const inc = await load(incidentId);
  if (!canTransition(inc.status, "assigned")) return { ok: false, code: "closed", assigneeUserId: inc.assigneeUserId };
  if (inc.status === "assigned" && inc.assigneeUserId === assigneeUserId) return { ok: true, changed: false };
  const from = expected ? expected.assigneeUserId : inc.assigneeUserId;
  const now = new Date();
  // One statement: Postgres re-checks the WHERE after waiting on the row
  // lock, so of two simultaneous writes only the first matches.
  const [won] = await db
    .update(s.incidents)
    .set({ status: "assigned", assigneeUserId, assignedAt: now, escalationLevel: 0 })
    .where(
      and(
        eq(s.incidents.id, incidentId),
        inArray(s.incidents.status, ACTIVE_STATUSES),
        from === null ? isNull(s.incidents.assigneeUserId) : eq(s.incidents.assigneeUserId, from)
      )
    )
    .returning({ id: s.incidents.id });
  if (!won) {
    const latest = await load(incidentId);
    if (latest.status === "closed") return { ok: false, code: "closed", assigneeUserId: latest.assigneeUserId };
    if (latest.assigneeUserId === assigneeUserId) return { ok: true, changed: false };
    return { ok: false, code: "taken", assigneeUserId: latest.assigneeUserId };
  }
  const self = actor.userId === assigneeUserId;
  await addEvent(incidentId, "assigned", { from, to: assigneeUserId, self }, actor, now);
  // Someone else put your name on it: you hear about it, with a fresh time limit.
  if (!self) {
    await db.insert(s.notifications).values({
      id: newId("ntf"),
      userId: assigneeUserId,
      kind: "assigned",
      incidentId,
      data: { by: actor.userId ?? null, number: inc.number, type: inc.primaryType, severity: inc.severity },
      createdAt: now,
    });
  }
  return { ok: true, changed: true };
}

// Close with an outcome (lifecycle.ts CloseOutcome). Final: a problem that
// comes back opens a new incident.
export async function closeIncident(incidentId: string, outcome: CloseOutcome, actor: Actor) {
  const inc = await load(incidentId);
  if (inc.status === "closed") return inc;
  if (!validOutcome(outcome)) throw new Error(`Incomplete close outcome: ${outcome.kind}`);
  const now = new Date();
  const patch = {
    status: "closed" as const,
    closedAt: now,
    closeKind: outcome.kind,
    closeReason: outcome.kind === "no_action" ? outcome.reason : null,
    closeNote: outcome.note?.trim() || null,
  };
  await db.update(s.incidents).set(patch).where(eq(s.incidents.id, incidentId));
  await addEvent(incidentId, "closed", { kind: patch.closeKind, reason: patch.closeReason, note: patch.closeNote }, actor, now);
  return { ...inc, ...patch };
}

// Someone acting on an incident nobody has taken yet becomes its assignee.
export async function takeIfOpen(incidentId: string, actor: Actor) {
  const inc = await load(incidentId);
  // Expects nobody on it: if someone else just took it, they keep it.
  if (inc.status === "open" && actor.userId) await assignIncident(incidentId, actor.userId, actor, { assigneeUserId: null });
}
