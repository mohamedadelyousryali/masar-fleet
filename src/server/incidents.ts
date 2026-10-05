import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { decideGrouping } from "@/domain/incident/grouping";
import { ACTIVE_STATUSES, canTransition, validOutcome, type CloseOutcome } from "@/domain/incident/lifecycle";
import { ALERT_DEFAULTS, SLA_MINUTES, maxSeverity } from "@/domain/incident/routing";
import { LEVEL, initialLevel, onSeverityUpgrade, type EscalationLevel } from "@/domain/incident/escalation";
import { loadLadderPeople, notifyLevel, staffFor } from "./escalation";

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
  // The assignee doing anything on their incident is acting: the time limit
  // stops and escalation won't climb (domain/incident/escalation.ts).
  if (actor.userId) {
    await db
      .update(s.incidents)
      .set({ actedAt: at })
      .where(and(eq(s.incidents.id, incidentId), eq(s.incidents.assigneeUserId, actor.userId), isNull(s.incidents.actedAt)));
  }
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
  // An escalation step this alert causes right away (told once the alert is stored).
  let escalateNow: { inc: { id: string; number: number }; level: EscalationLevel } | null = null;
  const branchId = vehicle?.branchId ?? null;

  if (decision.kind === "attach") {
    incidentId = decision.incidentId;
    const inc = open.find((i) => i.id === incidentId)!;
    const sev = maxSeverity(inc.severity, severity);
    if (sev !== inc.severity) {
      // Keep the original start, take the shorter limit; after hours a
      // critical/high one also goes straight to the Ops Manager.
      const up = onSeverityUpgrade(inc, sev, at, staffFor(await loadLadderPeople(), branchId));
      const climbed = !inc.scripted && up.escalationLevel > inc.escalationLevel;
      await db
        .update(s.incidents)
        .set({ severity: up.severity, slaMinutes: up.slaMinutes, ...(climbed ? { escalationLevel: up.escalationLevel, escalatedAt: at } : {}) })
        .where(eq(s.incidents.id, incidentId));
      if (climbed) escalateNow = { inc, level: up.escalationLevel };
    }
  } else if (decision.kind === "new") {
    incidentId = newId("inc");
    const owner = ALERT_DEFAULTS[input.type].owner;
    // Critical and high after hours go straight to the on-call Ops Manager.
    const level = input.scripted ? LEVEL.holder : initialLevel(severity, owner, at, staffFor(await loadLadderPeople(), branchId));
    const [created] = await db
      .insert(s.incidents)
      .values({
        id: incidentId,
        vehicleId: input.vehicleId,
        primaryType: input.type,
        severity,
        status: "open",
        ownerRole: owner,
        openedAt: at,
        slaMinutes: SLA_MINUTES[severity],
        escalationLevel: level,
        escalatedAt: level > LEVEL.holder ? at : null,
        scripted: input.scripted ?? false,
      })
      .returning({ id: s.incidents.id, number: s.incidents.number });
    await addEvent(incidentId, "opened", { type: input.type }, {}, at);
    if (level > LEVEL.holder) escalateNow = { inc: created, level };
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
  if (escalateNow) await notifyLevel(escalateNow.inc, escalateNow.level, "escalated", await loadLadderPeople(), branchId, at, "after_hours");
  return incidentId;
}

async function load(incidentId: string) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) throw new Error("Incident not found");
  return inc;
}

// Put one named person on the incident (lifecycle.ts). The time limit
// restarts from now (assignedAt); the escalation ladder starts over. Taking
// it yourself is acting; someone given it must still act in time (Flow 4).
export async function assignIncident(incidentId: string, assigneeUserId: string, actor: Actor) {
  const inc = await load(incidentId);
  if (!canTransition(inc.status, "assigned")) throw new Error(`Can't assign an incident that is ${inc.status}`);
  if (inc.status === "assigned" && inc.assigneeUserId === assigneeUserId) return inc;
  const now = new Date();
  const self = actor.userId === assigneeUserId;
  const patch = { status: "assigned" as const, assigneeUserId, assignedAt: now, actedAt: self ? now : null, escalationLevel: 0, escalatedAt: null };
  await db.update(s.incidents).set(patch).where(eq(s.incidents.id, incidentId));
  await addEvent(incidentId, "assigned", { from: inc.assigneeUserId, to: assigneeUserId, self }, actor, now);
  return { ...inc, ...patch };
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
  if (inc.status === "open" && actor.userId) await assignIncident(incidentId, actor.userId, actor);
}
