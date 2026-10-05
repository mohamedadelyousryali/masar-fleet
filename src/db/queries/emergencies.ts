import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { EMERGENCY_TYPES, nearestPlace } from "@/domain/incident/sos";
import { listLiveVehicles } from "./fleet";

// SOS / hard-impact incidents (docs/ux/incidents.md, Flow 5).

type EmergencyData = {
  answer?: s.SafetyAnswer;
  channel?: "app" | "sms";
  lat?: number | null;
  lng?: number | null;
  phoneLat?: number;
  phoneLng?: number;
};

const emergencyData = (alerts: s.Alert[]) =>
  (alerts.find((a) => EMERGENCY_TYPES.includes(a.type))?.data ?? {}) as EmergencyData;

// Emergencies nobody in the office has taken yet: the red banner on every
// office page for the Ops Manager and the Dispatcher.
export async function listUntakenEmergencies() {
  const rows = await db
    .select({ incident: s.incidents, vehicle: s.vehicles, driver: s.drivers })
    .from(s.incidents)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
    .leftJoin(s.driverAssignments, and(eq(s.driverAssignments.vehicleId, s.vehicles.id), isNull(s.driverAssignments.endedAt)))
    .leftJoin(s.drivers, eq(s.drivers.id, s.driverAssignments.driverId))
    .where(and(eq(s.incidents.status, "open"), inArray(s.incidents.primaryType, EMERGENCY_TYPES)));
  if (!rows.length) return [];
  const alerts = await db.select().from(s.alerts).where(inArray(s.alerts.incidentId, rows.map((r) => r.incident.id)));
  return rows
    .map((r) => ({ ...r, answer: emergencyData(alerts.filter((a) => a.incidentId === r.incident.id)).answer ?? null }))
    .sort((a, b) => a.incident.openedAt.getTime() - b.incident.openedAt.getTime());
}

// A small fingerprint for the office heartbeat, so the banner appears and
// disappears within seconds when an emergency is raised or taken.
export async function emergencyFingerprint() {
  const rows = await db
    .select({ id: s.incidents.id, status: s.incidents.status })
    .from(s.incidents)
    .where(and(inArray(s.incidents.status, ACTIVE_STATUSES), inArray(s.incidents.primaryType, EMERGENCY_TYPES)));
  return rows.map((r) => `${r.id}:${r.status}`).sort().join(",");
}

// What the incident page needs to act: the driver's answer, how it came in,
// and where the truck is now (to read to 911 if the driver doesn't answer).
export async function getEmergencyInfo(vehicleId: string, alerts: s.Alert[], now = Date.now()) {
  const d = emergencyData(alerts);
  const live = (await listLiveVehicles(now)).find((v) => v.id === vehicleId)?.live ?? null;
  const lat = live?.lat ?? d.lat ?? null;
  const lng = live?.lng ?? d.lng ?? null;
  return {
    answer: d.answer ?? null,
    channel: d.channel ?? "app",
    live: lat != null && lng != null ? { lat, lng, lastUpdate: live?.lastUpdate ?? null, near: nearestPlace(lat, lng) } : null,
    phone: d.phoneLat != null && d.phoneLng != null ? { lat: d.phoneLat, lng: d.phoneLng } : null,
  };
}
