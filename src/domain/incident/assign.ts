// Flow 4: Assign an incident (docs/ux/incidents.md). Who may put a name on
// an incident, and who can be picked. Pure: the incident page reads it to
// decide what to offer, the server action reads it to refuse the rest.
import type { IncidentStatus, Role } from "@/db/schema";

// Teams that handle incidents. Finance never takes one.
export const ASSIGNABLE_ROLES: Role[] = ["ops_manager", "dispatcher", "maintenance", "admin"];

// Above any single assignee: may reassign anything, to anyone.
const SUPERVISORS: Role[] = ["ops_manager", "admin"];

type Actor = { id: string; role: Role };
type Target = { status: IncidentStatus; assigneeUserId: string | null };

// "Assign to me" on an incident nobody has taken: anyone on a team that
// handles incidents (Flow 2). Once someone has it, only they or a supervisor
// can move it, so taking it over is a reassignment.
export function canTakeIt(actor: Actor, inc: Target) {
  if (inc.status === "closed" || inc.assigneeUserId === actor.id) return false;
  if (!ASSIGNABLE_ROLES.includes(actor.role)) return false;
  return inc.status === "open" || canReassign(actor, inc);
}

// "Assign → someone else": the current assignee, the Ops Manager, the Admin.
export function canReassign(actor: Actor, inc: Target) {
  if (inc.status === "closed") return false;
  return SUPERVISORS.includes(actor.role) || (!!inc.assigneeUserId && inc.assigneeUserId === actor.id);
}

// The one check the server runs before writing anything.
export function mayAssign(actor: Actor, inc: Target, toUserId: string) {
  return toUserId === actor.id ? canTakeIt(actor, inc) : canReassign(actor, inc);
}

type Person = { id: string; role: Role; active: boolean; nameEn: string; nameAr: string };

// The picker: active people from the teams that handle incidents, grouped by
// team, the incident's own team first, then the rest in a fixed order.
export function assignCandidates<P extends Person>(people: P[], team: Role, locale: "ar" | "en") {
  const order = [team, ...ASSIGNABLE_ROLES.filter((r) => r !== team)].filter((r) => ASSIGNABLE_ROLES.includes(r));
  const name = (p: P) => (locale === "ar" ? p.nameAr : p.nameEn);
  return order
    .map((role) => ({
      role,
      people: people
        .filter((p) => p.active && p.role === role)
        .sort((a, b) => name(a).localeCompare(name(b), locale)),
    }))
    .filter((g) => g.people.length > 0);
}

export function isAssignable(p: { role: Role; active: boolean }) {
  return p.active && ASSIGNABLE_ROLES.includes(p.role);
}
