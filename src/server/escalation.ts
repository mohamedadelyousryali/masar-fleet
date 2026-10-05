import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import {
  ESCALATION_CHANNELS,
  LEVEL,
  LEVEL_ROLE,
  decideEscalation,
  type EscalationLevel,
  type Staff,
} from "@/domain/incident/escalation";
import { addEvent } from "./incidents";
import { notifyIncident } from "./notifications";

// Applies the escalation ladder (domain/incident/escalation.ts) to the
// database: who is on staff, who gets told, and the timeline entries.

export type LadderPerson = { id: string; role: s.Role; branchId: string | null };

// Active Ops Managers and Admins. Someone tied to a branch only hears about
// that branch's vehicles; branchId null covers the whole company.
export async function loadLadderPeople(): Promise<LadderPerson[]> {
  return db
    .select({ id: s.users.id, role: s.users.role, branchId: s.users.branchId })
    .from(s.users)
    .where(and(eq(s.users.active, true), inArray(s.users.role, ["ops_manager", "admin"])));
}

const covers = (p: LadderPerson, branchId: string | null) => !p.branchId || !branchId || p.branchId === branchId;

export function staffFor(people: LadderPerson[], branchId: string | null): Staff {
  return { hasOpsManager: people.some((p) => p.role === "ops_manager" && covers(p, branchId)) };
}

function recipientsFor(people: LadderPerson[], level: EscalationLevel, branchId: string | null) {
  const role = LEVEL_ROLE[level];
  return role ? people.filter((p) => p.role === role && covers(p, branchId)).map((p) => p.id) : [];
}

// Tell the people at `level`: push + in-app, never SMS (ESCALATION_CHANNELS).
// The timeline event names who was told; each also gets a bell row.
export async function notifyLevel(
  inc: { id: string; number: number },
  level: EscalationLevel,
  kind: "escalated" | "escalation_reminder",
  people: LadderPerson[],
  branchId: string | null,
  at: Date,
  // "after_hours": a critical/high one sent straight to the on-call Ops Manager.
  reason?: "after_hours"
) {
  const to = recipientsFor(people, level, branchId);
  const role = LEVEL_ROLE[level];
  await addEvent(inc.id, kind, { level, to: role, notified: to, channels: [...ESCALATION_CHANNELS], ...(reason ? { reason } : {}) }, {}, at);
  // Push + bell, through the one notification system.
  await notifyIncident(inc.id, kind, {
    to,
    at,
    body:
      kind === "escalation_reminder"
        ? `Reminder: nobody has taken it yet (${role})`
        : reason === "after_hours"
          ? `After hours: sent straight to ${role}`
          : `Escalated to ${role}: nobody acted in time`,
  });
}

// Every tick: each active incident whose holder ran out of time climbs one
// step per missed time limit; at the Admin it's a reminder instead.
export async function runEscalation(now: Date) {
  const rows = await db
    .select({ incident: s.incidents, branchId: s.vehicles.branchId, assigneeRole: s.users.role })
    .from(s.incidents)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
    .leftJoin(s.users, eq(s.users.id, s.incidents.assigneeUserId))
    .where(inArray(s.incidents.status, ACTIVE_STATUSES));
  if (!rows.length) return;
  const people = await loadLadderPeople();

  for (const { incident: inc, branchId, assigneeRole } of rows) {
    const d = decideEscalation({ ...inc, assigneeRole }, now, staffFor(people, branchId));
    if (d.kind === "wait") continue;
    // Apply only if nobody acted since we read it (taking or assigning it
    // changes the status, the assignee or acted_at).
    const [updated] = await db
      .update(s.incidents)
      .set({ escalationLevel: d.level, escalatedAt: d.escalatedAt })
      .where(
        and(
          eq(s.incidents.id, inc.id),
          eq(s.incidents.status, inc.status),
          isNull(s.incidents.actedAt),
          inc.assigneeUserId ? eq(s.incidents.assigneeUserId, inc.assigneeUserId) : isNull(s.incidents.assigneeUserId),
          eq(s.incidents.escalationLevel, inc.escalationLevel)
        )
      )
      .returning({ id: s.incidents.id });
    if (!updated) continue;
    for (const level of d.climbed) await notifyLevel(inc, level, "escalated", people, branchId, now);
    if (d.remind) await notifyLevel(inc, LEVEL.admin, "escalation_reminder", people, branchId, now);
  }
}
