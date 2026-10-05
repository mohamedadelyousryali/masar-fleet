import "server-only";
import { and, desc, eq, inArray, isNull, notInArray } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { decideGrouping } from "@/domain/incident/grouping";
import { ACTIVE_STATUSES, canTransition, validOutcome, type CloseOutcome } from "@/domain/incident/lifecycle";
import { maxSeverity, routeAlert, slaMinutesFor, type AlertContext } from "@/domain/incident/routing";
import { soleMember } from "@/domain/incident/audience";
import { LEVEL, initialLevel, onSeverityUpgrade, type EscalationLevel } from "@/domain/incident/escalation";
import { notifyIncident } from "./notifications";
import { loadLadderPeople, notifyLevel, staffFor } from "./escalation";
import { isEmergency } from "@/domain/incident/sos";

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

// The open work order of a vehicle that is in the workshop, if any.
async function workshopOrderOf(vehicle: s.Vehicle | undefined) {
  if (vehicle?.status !== "in_maintenance") return null;
  const [wo] = await db
    .select({ id: s.workOrders.id })
    .from(s.workOrders)
    .where(and(eq(s.workOrders.vehicleId, vehicle.id), notInArray(s.workOrders.status, ["closed", "cancelled"])))
    .orderBy(desc(s.workOrders.createdAt))
    .limit(1);
  return wo?.id ?? null;
}

export type RaisedAlert = { alertId: string; incidentId: string | null; workOrderId: string | null };

// An alert fires → route it (severity + team, routing.ts) → store it →
// group it (D13): it joins an open related incident, goes on the vehicle's
// work order when the vehicle is in the workshop, or opens a new incident.
export async function raiseAlert(input: {
  type: s.AlertType;
  vehicleId: string;
  data?: Record<string, unknown>;
  // What's known when it fires: critical fault code, on a trip, report category.
  context?: AlertContext;
  severity?: s.Severity; // the scripted demo may force one
  at?: Date;
  scripted?: boolean;
}): Promise<RaisedAlert> {
  const at = input.at ?? new Date();
  const route = routeAlert(input.type, input.context);
  const severity = input.severity ?? route.severity;
  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, input.vehicleId));
  const open = await db
    .select()
    .from(s.incidents)
    .where(and(eq(s.incidents.vehicleId, input.vehicleId), inArray(s.incidents.status, ACTIVE_STATUSES)));

  const decision = decideGrouping({ vehicleId: input.vehicleId, type: input.type, firedAt: at }, open, await workshopOrderOf(vehicle));

  const alertId = newId("al");
  let incidentId: string | null = null;
  const workOrderId = decision.kind === "work_order" ? decision.workOrderId : null;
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
      // Became critical: everyone relevant hears about it now.
      if (sev === "critical") await notifyIncident(incidentId, "critical", { at });
    }
  } else if (decision.kind === "new") {
    incidentId = newId("inc");
    // Critical and high after hours go straight to the on-call Ops Manager.
    const level = input.scripted ? LEVEL.holder : initialLevel(severity, route.owner, at, staffFor(await loadLadderPeople(), branchId));
    const [created] = await db
      .insert(s.incidents)
      .values({
        id: incidentId,
        vehicleId: input.vehicleId,
        primaryType: input.type,
        severity,
        status: "open",
        ownerRole: route.owner,
        openedAt: at,
        // Emergencies must be taken within 2 minutes (sos.ts).
        slaMinutes: slaMinutesFor(input.type, severity),
        escalationLevel: level,
        escalatedAt: level > LEVEL.holder ? at : null,
        scripted: input.scripted ?? false,
      })
      .returning({ id: s.incidents.id, number: s.incidents.number });
    // Who hears about it: the team's queue, plus any team told at the same
    // moment (SOS: Ops Manager + Dispatcher). Notifications read this.
    await addEvent(incidentId, "opened", { type: input.type, team: route.owner, alsoNotify: route.alsoNotify }, {}, at);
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
    workOrderId,
  });
  if (incidentId) await addEvent(incidentId, "alert_attached", { alertId, type: input.type, ...(input.data ?? {}) }, {}, at);
  // A new incident goes to its team's queue, unless it went straight up the
  // ladder (critical / high after hours): then the on-call person is told.
  if (decision.kind === "new" && incidentId && !escalateNow) await routeNewIncident(incidentId, input.type, route.owner, severity, at);
  if (escalateNow) await notifyLevel(escalateNow.inc, escalateNow.level, "escalated", await loadLadderPeople(), branchId, at, "after_hours");
  return { alertId, incidentId, workOrderId };
}

// A new incident lands in its team's queue. A team of one gets it assigned
// straight away (with the push); otherwise the whole team is told. Critical
// incidents also reach everyone relevant, as a push. An emergency (SOS, hard
// impact) is never auto-assigned: the Ops Manager and the Dispatcher are
// told together, and the first one to take it is the name the driver sees.
async function routeNewIncident(incidentId: string, type: s.AlertType, team: s.Role, severity: s.Severity, at: Date) {
  if (isEmergency(type)) return notifyIncident(incidentId, "sos", { at, body: "SOS: take it within 2 minutes" });
  const people = await db.select({ id: s.users.id, role: s.users.role, active: s.users.active }).from(s.users);
  const only = soleMember(team, people);
  if (only) await assignIncident(incidentId, only, {}, { auto: true, at });
  if (severity === "critical") await notifyIncident(incidentId, "critical", { except: only ? [only] : [], at });
  else if (!only) await notifyIncident(incidentId, "new_incident", { at });
}

async function load(incidentId: string) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) throw new Error("Incident not found");
  return inc;
}

// Put one named person on the incident (Flow 4; lifecycle.ts). The time
// limit restarts from now (assignedAt) and the escalation ladder starts over
// (escalationLevel 0, escalatedAt cleared); the incident's age in reports
// still counts from openedAt. Taking it yourself is acting (actedAt); someone
// given it, by a person or by the system (`auto`: a team of one), must still
// act in time and gets the notification + push.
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
  opts: { auto?: boolean; at?: Date; expected?: { assigneeUserId: string | null } } = {}
): Promise<AssignResult> {
  const inc = await load(incidentId);
  if (!canTransition(inc.status, "assigned")) return { ok: false, code: "closed", assigneeUserId: inc.assigneeUserId };
  if (inc.status === "assigned" && inc.assigneeUserId === assigneeUserId) return { ok: true, changed: false };
  const from = opts.expected ? opts.expected.assigneeUserId : inc.assigneeUserId;
  const now = opts.at ?? new Date();
  const self = actor.userId === assigneeUserId;
  // One statement: Postgres re-checks the WHERE after waiting on the row
  // lock, so of two simultaneous writes only the first matches.
  const [won] = await db
    .update(s.incidents)
    .set({ status: "assigned", assigneeUserId, assignedAt: now, actedAt: self ? now : null, escalationLevel: 0, escalatedAt: null })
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
  await addEvent(incidentId, "assigned", { from, to: assigneeUserId, self, auto: !!opts.auto }, actor, now);
  // Someone else (or the system) put your name on it: you hear about it,
  // with a fresh time limit. The bell says who did it.
  if (!self) await notifyIncident(incidentId, "assigned", { at: now, data: { by: actor.userId ?? null } });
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
  if (inc.status === "open" && actor.userId) await assignIncident(incidentId, actor.userId, actor, { expected: { assigneeUserId: null } });
}
