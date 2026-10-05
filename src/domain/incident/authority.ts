// Who may close an incident (docs/ux/incidents.md, Flow 2
// and "Who can assign"). The server checks these on every action; the
// incident page reads them to decide what to show. Pure.
import type { IncidentStatus, Role } from "@/db/schema";

// Admin > Ops Manager > the teams (docs/ux/sign-in-and-roles.md).
export const ROLE_RANK: Record<Role, number> = {
  admin: 3,
  ops_manager: 2,
  dispatcher: 1,
  maintenance: 1,
  finance: 0,
};

const above = (a: Role, b: Role) => ROLE_RANK[a] > ROLE_RANK[b];

type Person = { id: string; role: Role };
type Held = { status: IncidentStatus; ownerRole: Role; assigneeUserId: string | null };

// Taking and assigning: domain/incident/assign.ts (Flow 4).

// Closing (nothing needed, quick fix or hand-off): only the assignee or
// someone above them. Nobody on it yet: its own team or someone above the
// team, who then becomes the assignee.
export function canClose(me: Person, i: Held, assigneeRole: Role | null) {
  if (i.status === "closed") return false;
  if (i.status === "open" || !i.assigneeUserId) return me.role === i.ownerRole || above(me.role, i.ownerRole);
  if (i.assigneeUserId === me.id) return true;
  return !!assigneeRole && above(me.role, assigneeRole);
}
