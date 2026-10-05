import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { audience, type NotificationKind } from "@/domain/incident/audience";
import { sendPush } from "@/integrations/push";

// Tell the right people about an incident (domain/incident/audience.ts):
// one bell row each, and a phone push where the rules say so.
export async function notifyIncident(incidentId: string, kind: NotificationKind, opts: { except?: string[]; at?: Date } = {}) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) return;
  const people = await db.select({ id: s.users.id, role: s.users.role, active: s.users.active }).from(s.users);
  const to = audience(kind, inc, people).filter((r) => !opts.except?.includes(r.userId));
  if (!to.length) return;
  const at = opts.at ?? new Date();
  await db.insert(s.notifications).values(
    to.map((r) => ({ id: `ntf-${crypto.randomUUID().slice(0, 8)}`, userId: r.userId, incidentId, kind, push: r.push, createdAt: at }))
  );
  for (const r of to.filter((x) => x.push)) await sendPush(r.userId, `INC-${inc.number}: ${kind}`, `/incidents/${incidentId}`);
}

// The bell: newest first, with what each one is about.
export async function listNotifications(userId: string, limit = 15) {
  return db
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
    .limit(limit);
}

export async function unreadCount(userId: string) {
  const rows = await db
    .select({ id: s.notifications.id })
    .from(s.notifications)
    .where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt)));
  return rows.length;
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
