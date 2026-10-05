import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { runEngine } from "@/server/engine";
import { ensureSeeded } from "@/server/bootstrap";
import { sidebarCounts } from "@/db/queries/ops";
import { unreadCount } from "@/server/notifications";
import { emergencyFingerprint } from "@/db/queries/emergencies";
import { getCurrentDriver, getCurrentUser } from "@/lib/session";
import { driverSafetyState } from "@/server/sos";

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
    const [msgs, trips, safety] = await Promise.all([
      db.select({ id: s.messages.id, ack: s.messages.acknowledgedAt }).from(s.messages).where(eq(s.messages.driverId, driver.id)),
      db
        .select({ id: s.trips.id, status: s.trips.status })
        .from(s.trips)
        .where(and(eq(s.trips.driverId, driver.id), isNull(s.trips.deliveredAt))),
      driverSafetyState(driver.id),
    ]);
    // "Are you OK?" opened by a hard impact, and "Office got it – <name>" (Flow 5).
    const sos = safety ? `${safety.check.id}:${safety.check.answer ?? "asking"}:${safety.incident?.status ?? ""}:${safety.incident?.nameEn ?? ""}` : "";
    return Response.json({
      messages: msgs.length,
      unacked: msgs.filter((m) => !m.ack).length,
      trips: trips.map((t) => `${t.id}:${t.status}`).join(","),
      sos,
    });
  }
  // The bell's count too, so a new notification shows without a reload; and
  // the emergencies, so the SOS banner appears within seconds.
  const [counts, sos, unread] = await Promise.all([sidebarCounts(), emergencyFingerprint(), user ? unreadCount(user.id) : 0]);
  return Response.json({ ...counts, sos, unread });
}
