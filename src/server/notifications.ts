import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { audience, type NotificationKind } from "@/domain/incident/audience";
import { sendPush } from "@/integrations/push";

// Tell the right people about an incident (domain/incident/audience.ts):
// one bell row each, and a phone push where the rules say so. The one way
// every incident flow notifies (new, assigned, critical, escalation, SOS).
// `to` names the people explicitly (escalation picks the next step on the
// ladder); they all get the push. Each person's Settings > Notifications
// choices apply: no push when push is off, no bell row when in-app is off.
export async function notifyIncident(
  incidentId: string,
  kind: NotificationKind,
  opts: { except?: string[]; to?: string[]; body?: string; data?: Record<string, unknown>; at?: Date } = {}
) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) return;
  const people = await db
    .select({ id: s.users.id, role: s.users.role, active: s.users.active, notifyPush: s.users.notifyPush, notifyInApp: s.users.notifyInApp })
    .from(s.users);
  const pref = new Map(people.map((p) => [p.id, p]));
  const picked = opts.to ? [...new Set(opts.to)].map((userId) => ({ userId, push: true })) : audience(kind, inc, people);
  const to = picked.filter((r) => !opts.except?.includes(r.userId) && pref.get(r.userId)?.active);
  if (!to.length) return;
  const at = opts.at ?? new Date();
  const bell = to.filter((r) => pref.get(r.userId)?.notifyInApp !== false);
  const push = to.filter((r) => r.push && pref.get(r.userId)?.notifyPush !== false);
  if (bell.length) {
    await db.insert(s.notifications).values(
      bell.map((r) => ({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: r.userId,
        incidentId,
        kind,
        push: push.some((p) => p.userId === r.userId),
        data: opts.data ?? {},
        createdAt: at,
      }))
    );
  }
  await sendPush(
    push.map((r) => r.userId),
    { title: `INC-${inc.number}`, body: opts.body ?? kind, url: `/incidents/${incidentId}` }
  );
}

// The bell: newest first, with what each one is about.
export async function listNotifications(userId: string, limit = 15) {
  const [rows, users] = await Promise.all([
    db
      .select({
        notification: s.notifications,
        incident: { id: s.incidents.id, number: s.incidents.number, primaryType: s.incidents.primaryType, severity: s.incidents.severity },
        plate: { letters: s.vehicles.plateLetters, number: s.vehicles.plateNumber },
      })
      .from(s.notifications)
      .innerJoin(s.incidents, eq(s.incidents.id, s.notifications.incidentId))
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
      .where(eq(s.notifications.userId, userId))
      .orderBy(desc(s.notifications.createdAt))
      .limit(limit),
    db.select({ id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users),
  ]);
  // Who caused it (e.g. who assigned it to you), when the row says.
  return rows.map((r) => ({ ...r, by: users.find((u) => u.id === r.notification.data.by) ?? null }));
}

export async function unreadCount(userId: string) {
  return (await unreadRows(userId)).length;
}

// Critical, SOS and escalations: the ones that need someone now.
export const isCriticalKind = (kind: string) => kind === "critical" || kind === "sos" || kind.startsWith("escalat");

// The bell badge: how many unread, and how many of those are critical.
export async function unreadSummary(userId: string) {
  const rows = await unreadRows(userId);
  return { all: rows.length, critical: rows.filter((r) => isCriticalKind(r.kind)).length };
}

function unreadRows(userId: string) {
  return db
    .select({ kind: s.notifications.kind })
    .from(s.notifications)
    .where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt)));
}

// Opening an incident reads its notifications; "Mark all read" reads them all.
export async function markRead(userId: string, incidentIds?: string[]) {
  await db
    .update(s.notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(s.notifications.userId, userId),
        isNull(s.notifications.readAt),
        incidentIds ? inArray(s.notifications.incidentId, incidentIds) : undefined
      )
    );
}
