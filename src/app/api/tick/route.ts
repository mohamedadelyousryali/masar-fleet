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
import { canView, type Module } from "@/lib/auth/permissions";
import { EMERGENCY_ROLES } from "@/domain/incident/sos";

// Heartbeat from any open page (office or driver app): runs the rules engine
// (throttled inside) and returns a small fingerprint, so the page knows
// when something changed and it should re-render. Each scope needs its own
// session: a driver never gets the office's counts.
export async function GET(request: Request) {
  const forDriver = new URL(request.url).searchParams.get("scope") === "driver";
  const [user, driver] = await Promise.all([forDriver ? null : getCurrentUser(), forDriver ? getCurrentDriver() : null]);
  if (!user && !driver) return new Response("Unauthorized", { status: 401 });
  await ensureSeeded();
  await runEngine();

  if (driver) {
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
  if (!user) return new Response("Unauthorized", { status: 401 });
  // The bell's count too, so a new notification shows without a reload; and
  // the emergencies, so the SOS banner appears within seconds. Only the
  // sidebar counts of modules this role can open, and the emergencies only
  // for the roles the banner shows to (office layout).
  const seesSos = EMERGENCY_ROLES.includes(user.role) || user.role === "admin";
  const [counts, sos, unread] = await Promise.all([sidebarCounts(), seesSos ? emergencyFingerprint() : "", unreadCount(user.id)]);
  const visible = Object.fromEntries(Object.entries(counts).filter(([m]) => canView(user.role, m as Module)));
  return Response.json({ ...visible, sos, unread });
}
