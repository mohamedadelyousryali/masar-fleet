// Users → invite, change role, deactivate (docs/ux/users-and-settings.md).
// Pure rules: the server actions and the pages both read them, so the UI
// never offers what the server would refuse.
import type { Role } from "@/db/schema";
import { WORK_KINDS, canHoldWork, type WorkKind } from "@/lib/auth/permissions";

export const INVITE_TTL_DAYS = 7;
export const INVITE_TTL_MS = INVITE_TTL_DAYS * 24 * 60 * 60_000;
export const MIN_PASSWORD = 8;

export type InviteState = "accepted" | "pending" | "expired";

export function inviteState(invite: { acceptedAt: Date | null; expiresAt: Date }, now = new Date()): InviteState {
  if (invite.acceptedAt) return "accepted";
  return invite.expiresAt > now ? "pending" : "expired";
}

export const normalEmail = (raw: string) => raw.trim().toLowerCase();
export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// "Not allowed: the company needs one Admin." The last active Admin can't be
// deactivated or moved to another role.
export function removesLastAdmin(
  target: { role: Role; active: boolean },
  change: { role: Role; active: boolean },
  activeAdmins: number
) {
  const isActiveAdmin = target.role === "admin" && target.active;
  const staysActiveAdmin = change.role === "admin" && change.active;
  return isActiveAdmin && !staysActiveAdmin && activeAdmins <= 1;
}

export type OpenWork = Record<WorkKind, number>;
export const totalWork = (w: OpenWork) => WORK_KINDS.reduce((n, k) => n + w[k], 0);

// The open work a change takes away from the person: everything when they
// are deactivated, otherwise what their new role can no longer act on.
// That work must be handed over before the change is saved.
export function workToHandOver(work: OpenWork, change: { role: Role; active: boolean }): WorkKind[] {
  return WORK_KINDS.filter((k) => work[k] > 0 && (!change.active || !canHoldWork(change.role, k)));
}

// Who can take that work: active office users, not the person themselves,
// whose role can act on every kind being handed over. The Ops Manager comes
// first (the default), then the Admin, then everyone else by name.
const ORDER: Record<Role, number> = { ops_manager: 0, admin: 1, dispatcher: 2, maintenance: 3, finance: 4 };

export function handOverCandidates<U extends { id: string; role: Role; active: boolean }>(users: U[], fromUserId: string, kinds: WorkKind[]) {
  return users
    .filter((u) => u.active && u.id !== fromUserId && kinds.every((k) => canHoldWork(u.role, k)))
    .sort((a, b) => ORDER[a.role] - ORDER[b.role]);
}
