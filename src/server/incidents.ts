import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { decideGrouping } from "@/domain/incident/grouping";
import { ACTIVE_STATUSES, canTransition } from "@/domain/incident/lifecycle";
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

// The only way an incident changes status: checked against D7.
export async function transitionIncident(
  incidentId: string,
  to: s.IncidentStatus,
  actor: Actor,
  extra: { resolution?: string; reason?: string } = {}
) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) throw new Error("Incident not found");
  if (inc.status === to) return inc;
  if (!canTransition(inc.status, to)) throw new Error(`Can't move incident from ${inc.status} to ${to}`);
  const now = new Date();
  const patch: Partial<s.Incident> = { status: to };
  if (to === "acknowledged") {
    patch.acknowledgedAt = now;
    if (actor.userId) patch.ownerUserId = actor.userId;
  }
  if (to === "resolved") {
    patch.resolvedAt = now;
    patch.resolution = extra.resolution ?? null;
  }
  if (to === "closed" || to === "dismissed") patch.closedAt = now;
  await db.update(s.incidents).set(patch).where(eq(s.incidents.id, incidentId));
  await addEvent(incidentId, to === "acknowledged" ? "acknowledged" : "status", { from: inc.status, to, ...extra }, actor, now);
  return { ...inc, ...patch };
}

// Linked actions (work order, reassignment, message…) move an acknowledged
// incident to "in progress" automatically, so status reflects reality.
export async function markInProgress(incidentId: string, actor: Actor) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) return;
  if (inc.status === "open" || inc.status === "escalated") await transitionIncident(incidentId, "acknowledged", actor);
  const [again] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (again.status === "acknowledged") await transitionIncident(incidentId, "in_progress", actor);
}
