import "server-only";
import { and, desc, eq, gt, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import type { OpenWork } from "@/domain/users/rules";
import { tokenHash } from "@/lib/auth/secret";

// Users page and a user's own page (Admin only, see lib/auth/permissions.ts).

export async function listOfficeUsers() {
  return db.select().from(s.users).orderBy(s.users.nameEn);
}

// Invites not accepted yet (pending or expired), newest first.
export async function listOpenInvites() {
  return db.select().from(s.invites).where(isNull(s.invites.acceptedAt)).orderBy(desc(s.invites.sentAt));
}

const OPEN_WO: s.WorkOrderStatus[] = ["completed", "closed", "cancelled"];
const OPEN_TRIPS: s.TripStatus[] = ["planned", "assigned", "in_progress"];

// What a person is holding right now: incidents assigned to them, work
// orders and trips they look after. Hand-over moves exactly these.
export function openWorkFilters(userId: string) {
  return {
    incidents: and(eq(s.incidents.assigneeUserId, userId), inArray(s.incidents.status, ACTIVE_STATUSES)),
    workOrders: and(eq(s.workOrders.ownerUserId, userId), notInArray(s.workOrders.status, OPEN_WO)),
    trips: and(eq(s.trips.ownerUserId, userId), inArray(s.trips.status, OPEN_TRIPS)),
  };
}

export async function openWorkOf(userId: string): Promise<OpenWork> {
  const f = openWorkFilters(userId);
  const n = sql<number>`count(*)::int`;
  const [[i], [w], [t]] = await Promise.all([
    db.select({ n }).from(s.incidents).where(f.incidents),
    db.select({ n }).from(s.workOrders).where(f.workOrders),
    db.select({ n }).from(s.trips).where(f.trips),
  ]);
  return { incidents: i.n, workOrders: w.n, trips: t.n };
}

// Everyone's open work at once (Users list: can Deactivate go straight
// through, or does it need a hand-over first?).
export async function openWorkByUser(): Promise<Map<string, OpenWork>> {
  const n = sql<number>`count(*)::int`;
  const [inc, wo, tr] = await Promise.all([
    db.select({ id: s.incidents.assigneeUserId, n }).from(s.incidents).where(inArray(s.incidents.status, ACTIVE_STATUSES)).groupBy(s.incidents.assigneeUserId),
    db.select({ id: s.workOrders.ownerUserId, n }).from(s.workOrders).where(notInArray(s.workOrders.status, OPEN_WO)).groupBy(s.workOrders.ownerUserId),
    db.select({ id: s.trips.ownerUserId, n }).from(s.trips).where(inArray(s.trips.status, OPEN_TRIPS)).groupBy(s.trips.ownerUserId),
  ]);
  const out = new Map<string, OpenWork>();
  const add = (rows: { id: string | null; n: number }[], k: keyof OpenWork) => {
    for (const r of rows) {
      if (!r.id) continue;
      const w = out.get(r.id) ?? { incidents: 0, workOrders: 0, trips: 0 };
      w[k] = r.n;
      out.set(r.id, w);
    }
  };
  add(inc, "incidents");
  add(wo, "workOrders");
  add(tr, "trips");
  return out;
}

// The change log for one user: things done to them and by them on their account.
export async function userHistory(userId: string, limit = 20) {
  return db
    .select()
    .from(s.auditLog)
    .where(
      or(
        eq(s.auditLog.targetId, userId),
        and(eq(s.auditLog.actorUserId, userId), inArray(s.auditLog.action, ["profile.updated", "password.changed"]))
      )
    )
    .orderBy(desc(s.auditLog.at))
    .limit(limit);
}

export async function activeAdminCount() {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.users)
    .where(and(eq(s.users.role, "admin"), eq(s.users.active, true)));
  return n;
}

// The invite page: the invite a link belongs to, if it still works, and who sent it.
export async function inviteForToken(token: string) {
  if (!token) return null;
  const [row] = await db
    .select({ invite: s.invites, inviterAr: s.users.nameAr, inviterEn: s.users.nameEn })
    .from(s.invites)
    .leftJoin(s.users, eq(s.invites.invitedByUserId, s.users.id))
    .where(and(eq(s.invites.tokenHash, tokenHash(token)), isNull(s.invites.acceptedAt), gt(s.invites.expiresAt, new Date())));
  return row ?? null;
}
