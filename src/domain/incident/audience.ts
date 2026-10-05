// Who hears about an incident, and how (docs/ux/incidents.md, "For every
// alert"): before anyone is assigned the team gets it in its queue and an
// in-app notification; after assignment only the assignee gets the push;
// critical goes to everyone relevant, as a push. Pure.
import type { AlertType, Role, Severity } from "@/db/schema";

// escalated / escalation_reminder: the people at the new step of the ladder
// (server/escalation.ts picks them and passes them in).
// sos: an emergency, to the Ops Manager and the Dispatcher together, as a push.
export type NotificationKind = "new_incident" | "assigned" | "critical" | "escalated" | "escalation_reminder" | "sos";

type Person = { id: string; role: Role; active: boolean };
type About = { ownerRole: Role; primaryType: AlertType; severity: Severity; assigneeUserId: string | null };

// Critical: the team, the Ops Manager, and for SOS / hard impact the Dispatcher too.
export function criticalRoles(i: Pick<About, "ownerRole" | "primaryType">): Role[] {
  const roles = new Set<Role>([i.ownerRole, "ops_manager"]);
  if (i.primaryType === "sos" || i.primaryType === "hard_impact") roles.add("dispatcher");
  return [...roles];
}

export function audience(kind: NotificationKind, i: About, people: Person[]): { userId: string; push: boolean }[] {
  const active = people.filter((p) => p.active);
  if (kind === "escalated" || kind === "escalation_reminder") return [];
  if (kind === "assigned") return i.assigneeUserId ? [{ userId: i.assigneeUserId, push: true }] : [];
  if (kind === "new_incident") return active.filter((p) => p.role === i.ownerRole).map((p) => ({ userId: p.id, push: false }));
  const roles = criticalRoles(i);
  return active.filter((p) => roles.includes(p.role) || p.id === i.assigneeUserId).map((p) => ({ userId: p.id, push: true }));
}

// The team has exactly one active person: they get it straight away.
export function soleMember(role: Role, people: Person[]) {
  const team = people.filter((p) => p.active && p.role === role);
  return team.length === 1 ? team[0].id : null;
}
