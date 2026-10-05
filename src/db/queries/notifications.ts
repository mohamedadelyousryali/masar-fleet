import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";

// The header bell: one user's unread notifications, newest first, with the
// name of whoever caused each one.
export async function listUnreadNotifications(userId: string) {
  const [rows, users] = await Promise.all([
    db
      .select()
      .from(s.notifications)
      .where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt)))
      .orderBy(desc(s.notifications.createdAt))
      .limit(20),
    db.select({ id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users),
  ]);
  return rows.map((n) => ({ ...n, by: users.find((u) => u.id === n.data.by) ?? null }));
}
