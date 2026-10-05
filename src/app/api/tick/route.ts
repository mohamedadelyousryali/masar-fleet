import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { runEngine } from "@/server/engine";
import { ensureSeeded } from "@/server/bootstrap";
import { sidebarCounts } from "@/db/queries/ops";
import { unreadCount } from "@/server/notifications";
import { getCurrentDriver, getCurrentUser } from "@/lib/session";

// Heartbeat from any open page (office or driver app): runs the rules engine
// (throttled inside) and returns a small fingerprint, so the page knows
// when something changed and it should re-render.
export async function GET(request: Request) {
  const forDriver = new URL(request.url).searchParams.get("scope") === "driver";
  const [user, driver] = await Promise.all([getCurrentUser(), getCurrentDriver()]);
  if (!user && !driver) return new Response("Unauthorized", { status: 401 });
  await ensureSeeded();
  await runEngine();

  if (forDriver && driver) {
    const [msgs, trips] = await Promise.all([
      db.select({ id: s.messages.id, ack: s.messages.acknowledgedAt }).from(s.messages).where(eq(s.messages.driverId, driver.id)),
      db
        .select({ id: s.trips.id, status: s.trips.status })
        .from(s.trips)
        .where(and(eq(s.trips.driverId, driver.id), isNull(s.trips.deliveredAt))),
    ]);
    return Response.json({ messages: msgs.length, unacked: msgs.filter((m) => !m.ack).length, trips: trips.map((t) => `${t.id}:${t.status}`).join(",") });
  }
  // The bell's count too, so a new notification shows without a reload.
  return Response.json({ ...(await sidebarCounts()), unread: user ? await unreadCount(user.id) : 0 });
}
