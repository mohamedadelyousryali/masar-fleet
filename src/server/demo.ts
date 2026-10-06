import "server-only";
import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { insertSeed, wipeAll } from "@/db/seed-insert";
import { checkTransaction, consumptionL100, TYPE_BASELINE_L100 } from "@/domain/fuel/anomaly";
import { liveState } from "@/simulator/engine";
import { DESTINATIONS } from "@/simulator/places";
import { raiseAlert } from "./incidents";
import { getWaslOutages, setWaslOutages } from "@/db/queries/compliance";
import { runEngine } from "./engine";
import { ensureCredentials } from "./bootstrap";
import { startSafetyCheck } from "./sos";

// ---------- the hero scenario (Discovery.md §4, diagram D4) ----------
//
// Plays the first beat of the case-study story on a real vehicle, then
// hands over to the people: ops manager → maintenance → dispatcher →
// driver. Everything after this function is done by clicking in the UI.

// The story's incident closes when it's handed off to a work order (D: hand-off
// closes the incident); the story goes on until that repair is closed.
const handedOffRepairOpen = sql`exists (select 1 from ${s.workOrders} where ${s.workOrders.incidentId} = ${s.incidents.id} and ${s.workOrders.status} not in ('closed', 'cancelled'))`;

export async function findHeroVehicle() {
  // A scenario in progress keeps its truck, even after it goes to the workshop.
  const [running] = await db
    .select({ vehicle: s.vehicles, driver: s.drivers })
    .from(s.incidents)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
    .innerJoin(s.driverAssignments, and(eq(s.driverAssignments.vehicleId, s.vehicles.id), isNull(s.driverAssignments.endedAt)))
    .innerJoin(s.drivers, eq(s.drivers.id, s.driverAssignments.driverId))
    .where(
      and(
        eq(s.incidents.scripted, true),
        or(inArray(s.incidents.status, ACTIVE_STATUSES), and(eq(s.incidents.closeKind, "hand_off"), handedOffRepairOpen))
      )
    )
    .orderBy(desc(s.incidents.openedAt))
    .limit(1);
  if (running) return running;

  const rows = await db
    .select({ vehicle: s.vehicles, driver: s.drivers })
    .from(s.vehicles)
    .innerJoin(s.driverAssignments, and(eq(s.driverAssignments.vehicleId, s.vehicles.id), isNull(s.driverAssignments.endedAt)))
    .innerJoin(s.drivers, eq(s.drivers.id, s.driverAssignments.driverId))
    .where(and(eq(s.vehicles.branchId, "ruh"), eq(s.vehicles.status, "active")))
    .orderBy(asc(s.vehicles.id));
  // An Urdu-speaking driver on a truck: the multilingual part of the story.
  return (
    rows.find((r) => r.driver.language === "ur" && r.vehicle.type.endsWith("truck")) ??
    rows.find((r) => r.driver.language !== "ar" && r.driver.language !== "en") ??
    rows[0] ??
    null
  );
}

export async function playHeroScenario(now = new Date()) {
  const hero = await findHeroVehicle();
  if (!hero) throw new Error("No active vehicle available for the scenario");
  const { vehicle, driver } = hero;

  // Already running? Don't start a second copy.
  const [running] = await db
    .select()
    .from(s.incidents)
    .where(and(eq(s.incidents.vehicleId, vehicle.id), eq(s.incidents.scripted, true), inArray(s.incidents.status, ACTIVE_STATUSES)));
  if (running) return running.id;

  await ensureUpcomingTrips(vehicle, driver.id, now);
  const txId = await injectHighConsumption(vehicle, driver.id, now);

  // Two alerts, 1 minute apart, about the same truck: the engine groups them
  // into ONE incident for the Ops Manager, who gives the fuel verdict (D13).
  const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, vehicle.id));
  const tx = history.find((t) => t.id === txId)!;
  const flags = checkTransaction(tx, history, vehicle.tankLiters, vehicle.type);
  const { incidentId } = await raiseAlert({
    type: "fuel_anomaly",
    vehicleId: vehicle.id,
    at: new Date(now.getTime() - 2 * 60_000),
    data: { transactionId: txId, flags },
    scripted: true,
  });
  await raiseAlert({
    type: "fault_code",
    vehicleId: vehicle.id,
    at: new Date(now.getTime() - 60_000),
    data: { code: "P0172", descriptionEn: "Fuel system too rich (bank 1)", descriptionAr: "خليط الوقود غني جدًا (البنك ١)" },
    context: { faultCode: "P0172" },
    scripted: true,
  });
  await db
    .insert(s.systemState)
    .values({ key: "fuel_checked_until", value: now.toISOString() })
    .onConflictDoUpdate({ target: s.systemState.key, set: { value: now.toISOString() } });
  return incidentId;
}

// The story needs trips to reassign, whatever the time of day.
async function ensureUpcomingTrips(vehicle: s.Vehicle, driverId: string, now: Date) {
  const upcoming = await db
    .select()
    .from(s.trips)
    .where(and(eq(s.trips.vehicleId, vehicle.id), inArray(s.trips.status, ["assigned", "in_progress"]), gt(s.trips.windowEnd, now)));
  const dests = DESTINATIONS[vehicle.branchId];
  const customers: [string, string][] = [
    ["أسواق النور", "Al-Noor Markets"],
    ["صيدليات الشفاء", "Al-Shifa Pharmacies"],
    ["هايبر الخليج", "Gulf Hyper"],
  ];
  for (let i = upcoming.length; i < 3; i++) {
    const start = new Date(now.getTime() + (45 + i * 100) * 60_000);
    await db.insert(s.trips).values({
      id: `t-hero-${now.getTime()}-${i}`,
      branchId: vehicle.branchId,
      customerAr: customers[i][0],
      customerEn: customers[i][1],
      destinationId: dests[(i + 2) % dests.length].id,
      windowStart: start,
      windowEnd: new Date(start.getTime() + 90 * 60_000),
      weightKg: Math.round((vehicle.capacityKg * 0.6) / 10) * 10,
      vehicleId: vehicle.id,
      driverId,
      status: "assigned",
      plannedAt: new Date(start.getTime() + 30 * 60_000),
      confirmedAt: now,
    });
  }
}

// The last three fill-ups show ~42% more fuel per km than this truck's own
// history, and the truck really was at the station (so: not theft).
async function injectHighConsumption(vehicle: s.Vehicle, driverId: string, now: Date) {
  const since = new Date(now.getTime() - 3 * 86_400_000);
  const all = (await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, vehicle.id))).sort(
    (a, b) => a.at.getTime() - b.at.getTime()
  );
  const older = all.filter((t) => t.at < since);
  const recentIds = all.filter((t) => t.at >= since).map((t) => t.id);
  if (recentIds.length) {
    // A fuel check from an earlier run may point at these fill-ups.
    await db.update(s.fuelInvestigations).set({ transactionId: null }).where(inArray(s.fuelInvestigations.transactionId, recentIds));
    await db.delete(s.fuelTransactions).where(inArray(s.fuelTransactions.id, recentIds));
  }
  const baseline = consumptionL100(older) ?? TYPE_BASELINE_L100[vehicle.type];
  const last = older.at(-1);
  let odo = last?.odometerKm ?? vehicle.odometerKm;
  const dailyKm = vehicle.type === "heavy_truck" ? 260 : 180;
  const times = [now.getTime() - 50 * 3_600_000, now.getTime() - 26 * 3_600_000, now.getTime() - 35 * 60_000];
  let lastId = "";
  for (const [i, t] of times.entries()) {
    const km = Math.round(dailyKm * (i === 0 ? 1.1 : 1));
    odo += km;
    const liters = Math.min(Math.round((km * baseline * 1.42) / 100), vehicle.tankLiters - 5);
    const pos = liveState({ id: vehicle.id, branchId: vehicle.branchId, status: "active", odometerKm: vehicle.odometerKm, hasDriver: true }, t);
    lastId = `f-hero-${now.getTime()}-${i}`;
    await db.insert(s.fuelTransactions).values({
      id: lastId,
      vehicleId: vehicle.id,
      driverId,
      at: new Date(t),
      liters,
      amountSar: +(liters * 1.66).toFixed(2),
      stationNameAr: "محطة الطريق الدائري الشرقي",
      stationNameEn: "Eastern Ring Rd station",
      stationLat: pos.lat,
      stationLng: pos.lng,
      vehicleLat: pos.lat + 0.0002,
      vehicleLng: pos.lng - 0.0002,
      odometerKm: odo,
      source: "card",
    });
  }
  return lastId;
}

// ---------- WASL outage (P5) ----------
// "Cut the WASL signal" on a working Riyadh truck (not the hero's): its
// tracker went quiet 2 h 5 min back, so it's past both limits
// (domain/incident/silence.ts): one incident for the Ops Manager (15 min)
// and blocked from new trips (2 h), so its trips not started yet go back to
// dispatch. "Restore" brings the signal back: the incident closes itself
// and the block lifts.
const WASL_CUT_MINUTES = 125;

export async function cutWaslSignal(now = new Date()) {
  const hero = await findHeroVehicle();
  const outages = await getWaslOutages();
  const candidates = await db
    .select({ vehicle: s.vehicles })
    .from(s.vehicles)
    .innerJoin(s.trips, eq(s.trips.vehicleId, s.vehicles.id))
    .where(and(eq(s.vehicles.branchId, "ruh"), eq(s.vehicles.status, "active"), eq(s.trips.status, "assigned"), gt(s.trips.windowEnd, now)))
    .orderBy(asc(s.vehicles.id));
  const pick = candidates.map((c) => c.vehicle).find((v) => v.id !== hero?.vehicle.id && !(v.id in outages));
  if (!pick) return null;
  await setWaslOutages({ ...outages, [pick.id]: now.getTime() - WASL_CUT_MINUTES * 60_000 });
  await runEngine(now, true);
  return pick.id;
}

export async function restoreWaslSignal(now = new Date()) {
  await setWaslOutages({});
  await runEngine(now, true);
}

// ---------- hard impact (Flow 5) ----------
// There's no real G-sensor feed (Tech backlog 12), so this plays the
// tracker's "hard impact" event on the hero driver's truck (the first driver
// on the driver app's demo sign-in). Their phone asks "Are you OK?"; with no
// answer in 60 s it becomes a critical incident.

export async function simulateHardImpact(now = new Date()) {
  const hero = await findHeroVehicle();
  let pick = hero?.vehicle.status === "active" ? hero : null;
  if (!pick) {
    [pick] = await db
      .select({ vehicle: s.vehicles, driver: s.drivers })
      .from(s.vehicles)
      .innerJoin(s.driverAssignments, and(eq(s.driverAssignments.vehicleId, s.vehicles.id), isNull(s.driverAssignments.endedAt)))
      .innerJoin(s.drivers, eq(s.drivers.id, s.driverAssignments.driverId))
      .where(eq(s.vehicles.status, "active"))
      .orderBy(asc(s.vehicles.id))
      .limit(1);
  }
  if (!pick) return null;
  await startSafetyCheck({ driverId: pick.driver.id, trigger: "hard_impact", at: now });
  return { driver: pick.driver, vehicle: pick.vehicle };
}

// ---------- reset ----------

export async function resetDemo() {
  await wipeAll(db);
  await insertSeed(db, new Date());
  // The fresh users and drivers have no password or PIN hashes yet.
  await ensureCredentials(true);
}
