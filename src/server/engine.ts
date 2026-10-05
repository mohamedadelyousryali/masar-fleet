import "server-only";
import { and, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listLiveVehicles } from "@/db/queries/fleet";
import { complianceSnapshot } from "@/db/queries/compliance";
import { availabilityFor } from "@/domain/compliance/block-rules";
import { buildDayPlan, dispatcherByBranch, riyadhDayKey, riyadhDayStart } from "@/domain/dispatch/day-plan";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { ESCALATE_TO } from "@/domain/incident/routing";
import { addEvent, closeIncident, raiseAlert } from "./incidents";
import { maintenanceRules } from "./preventive";
import { getThresholds } from "./settings";

// The rules engine (Features.md §9). It runs every minute from the
// background scheduler (src/instrumentation.ts → /api/engine), and also
// when an open page polls (/api/tick), at most every 20 seconds.
// Each step is idempotent, so running it twice is harmless.
const MIN_INTERVAL_MS = 20_000;
// Fuel limits come from Settings → Alert rules (server/settings.ts).
const MAINTENANCE_INTERVAL_MS = 60 * 60_000; // service schedules change slowly: check hourly

const SYSTEM = { userId: undefined, driverId: undefined };

async function getState<T>(key: string): Promise<T | null> {
  const [row] = await db.select().from(s.systemState).where(eq(s.systemState.key, key));
  return (row?.value as T) ?? null;
}
async function setState(key: string, value: unknown) {
  await db.insert(s.systemState).values({ key, value }).onConflictDoUpdate({ target: s.systemState.key, set: { value } });
}

export async function runEngine(now = new Date(), force = false) {
  const last = await getState<string>("engine_ran_at");
  if (!force && last && now.getTime() - new Date(last).getTime() < MIN_INTERVAL_MS) return;
  await setState("engine_ran_at", now.toISOString());

  await rollTripsIfNewDay(now);
  const [live, thresholds] = await Promise.all([listLiveVehicles(now.getTime()), getThresholds()]);
  await conditionRules(live, now);
  await syncCompliance(now);
  await fuelRules(now, { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM });
  await escalate(now);
  await serviceRules(now, force);
}

// A new day in Riyadh → a fresh dispatch plan, so the demo never goes stale.
async function rollTripsIfNewDay(now: Date) {
  const key = riyadhDayKey(now);
  if ((await getState<string>("trips_day")) === key) return;
  const [vehicles, assignments, users] = await Promise.all([
    db.select().from(s.vehicles),
    db.select().from(s.driverAssignments),
    db.select().from(s.users),
  ]);
  const owner = dispatcherByBranch(users);
  const driverOf = new Map(assignments.filter((a) => !a.endedAt).map((a) => [a.vehicleId, a.driverId]));
  const plan = buildDayPlan(
    vehicles.map((v) => ({
      id: v.id,
      branchId: v.branchId,
      capacityKg: v.capacityKg,
      driverId: driverOf.get(v.id) ?? null,
      runsTrips: v.status === "active",
    })),
    now
  );
  // Yesterday's plan becomes history (P6 reports read it): what was on the
  // road counts as delivered, what never left is cancelled. Unfinished
  // trips that reach into the new day are replaced by the new plan.
  const dayStart = riyadhDayStart(now);
  await db
    .update(s.trips)
    .set({ status: "delivered", deliveredAt: sql`${s.trips.windowEnd}`, podPhoto: true })
    .where(and(lt(s.trips.windowEnd, dayStart), inArray(s.trips.status, ["assigned", "in_progress"])));
  await db
    .update(s.trips)
    .set({ status: "cancelled", needsReassignment: false })
    .where(and(lt(s.trips.windowEnd, dayStart), eq(s.trips.status, "planned")));
  await db.delete(s.trips).where(gte(s.trips.windowEnd, dayStart));
  const owned = plan.map((t) => ({ ...t, ownerUserId: t.status === "delivered" ? null : (owner[t.branchId] ?? null) }));
  for (let i = 0; i < owned.length; i += 200) await db.insert(s.trips).values(owned.slice(i, i + 200));
  await setState("trips_day", key);
}

// A condition that is true "right now": the tracker is silent. It opens an
// incident when it starts and closes it with a system note when it clears.
async function conditionRules(live: Awaited<ReturnType<typeof listLiveVehicles>>, now: Date) {
  const active = await db
    .select()
    .from(s.incidents)
    .where(
      and(
        inArray(s.incidents.status, ACTIVE_STATUSES),
        inArray(s.incidents.primaryType, ["tracker_offline", "wasl_not_transmitting"]),
        eq(s.incidents.scripted, false)
      )
    );

  for (const v of live) {
    // A WASL incident already covers a silent tracker (same root cause, D13).
    const has = active.some((i) => i.vehicleId === v.id);
    if (v.live.movement === "offline" && !has) {
      await raiseAlert({ type: "tracker_offline", vehicleId: v.id, at: now, data: { lastSeen: new Date(v.live.lastUpdate).toISOString() } });
    }
  }

  // Close when the tracker is back.
  for (const inc of active) {
    if (inc.primaryType === "wasl_not_transmitting") continue; // closed by syncCompliance
    const v = live.find((x) => x.id === inc.vehicleId);
    if (!v || v.live.movement === "offline") continue;
    await closeIncident(inc.id, { kind: "auto_cleared", note: "tracker_back" }, SYSTEM);
  }
}

// Check every fill-up that arrived since the last run (D11).
async function fuelRules(now: Date, limits: { consumptionTolerance: number; locationToleranceM: number }) {
  const since = new Date((await getState<string>("fuel_checked_until")) ?? now.toISOString());
  const fresh = await db
    .select()
    .from(s.fuelTransactions)
    .where(and(gt(s.fuelTransactions.at, since), lte(s.fuelTransactions.at, now)));
  for (const tx of fresh) {
    const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, tx.vehicleId));
    const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, tx.vehicleId));
    const flags = checkTransaction(tx, history, vehicle.tankLiters, vehicle.type, limits);
    if (flags.length) {
      await raiseAlert({ type: "fuel_anomaly", vehicleId: tx.vehicleId, at: now, data: { transactionId: tx.id, flags } });
    }
  }
  await setState("fuel_checked_until", now.toISOString());
}

// Nobody picked it up within the time limit → hand it one level up. One
// step for now; the full ladder (assignee → Ops Manager → Admin, office
// hours) comes with the escalation flow.
async function escalate(now: Date) {
  const open = await db
    .select()
    .from(s.incidents)
    .where(and(eq(s.incidents.status, "open"), eq(s.incidents.escalationLevel, 0)));
  for (const inc of open) {
    if (now.getTime() - inc.openedAt.getTime() < inc.slaMinutes * 60_000) continue;
    const next = ESCALATE_TO[inc.ownerRole];
    await db
      .update(s.incidents)
      .set({ escalationLevel: 1, ...(next ? { ownerRole: next } : {}) })
      .where(eq(s.incidents.id, inc.id));
    await addEvent(inc.id, "escalated", { from: inc.ownerRole, to: next ?? inc.ownerRole }, SYSTEM, now);
  }
}

// ---------- compliance (P5, Features.md §8, D6) ----------
// Expired critical documents and WASL silence are conditions: they block the
// vehicle while they last and lift when they clear (e.g. the document was
// renewed). WASL silence also opens an incident, closed when data flows again.
// Exported so a renewal can apply its effect immediately.
export async function syncCompliance(now = new Date()) {
  const snap = await complianceSnapshot(now);
  const activeIds = snap.vehicles.flatMap((r) => r.incidents.map((i) => i.id));
  const activeAlerts = activeIds.length
    ? await db.select({ type: s.alerts.type, vehicleId: s.alerts.vehicleId }).from(s.alerts).where(inArray(s.alerts.incidentId, activeIds))
    : [];

  for (const r of snap.vehicles) {
    const v = r.vehicle;
    const covered = (t: s.AlertType) =>
      r.incidents.some((i) => i.primaryType === t) || activeAlerts.some((a) => a.vehicleId === v.id && a.type === t);
    // Only vehicles that would otherwise be working. One in the workshop or
    // written off isn't news; its problems show on the dashboard instead.
    const onRoad = v.status === "active" || v.status === "blocked";
    let incidentId: string | null = r.incidents[0]?.id ?? null;

    // Expired documents still block the vehicle (below) but don't open an
    // incident: Compliance handles them (docs/ux/incidents.md).
    const wasl = r.reasons.find((x) => x.kind === "wasl_not_transmitting");
    if (onRoad && wasl && !covered("wasl_not_transmitting")) {
      incidentId =
        (await raiseAlert({ type: "wasl_not_transmitting", vehicleId: v.id, at: now, data: { silentMinutes: wasl.silentMinutes } })) ??
        incidentId;
    }

    // Availability follows the rules: active ⇄ blocked.
    const next = availabilityFor(v.status, r.reasons);
    if (next !== v.status) {
      await db.update(s.vehicles).set({ status: next }).where(eq(s.vehicles.id, v.id));
      if (next === "blocked") {
        // A blocked vehicle can't legally run its remaining trips: they go
        // back to dispatch, like a breakdown (D10). Trips already on the road finish.
        const affected = await db
          .select({ id: s.trips.id })
          .from(s.trips)
          .where(and(eq(s.trips.vehicleId, v.id), eq(s.trips.status, "assigned"), gt(s.trips.windowEnd, now)));
        if (affected.length) {
          await db
            .update(s.trips)
            .set({ status: "planned", needsReassignment: true, previousVehicleId: v.id, vehicleId: null, driverId: null, incidentId })
            .where(inArray(s.trips.id, affected.map((t) => t.id)));
        }
        if (incidentId) await addEvent(incidentId, "action", { action: "vehicle_blocked", tripsReleased: affected.length }, {}, now);
      }
    }

    // Close with a system note when WASL receives data again. ("Tracker
    // offline", with any WASL alert in it, clears in conditionRules.)
    for (const inc of r.incidents) {
      if (inc.scripted || inc.primaryType !== "wasl_not_transmitting" || wasl) continue;
      await closeIncident(inc.id, { kind: "auto_cleared", note: "wasl_back" }, SYSTEM);
    }
  }
}

// Preventive maintenance (P6): overdue services raise a maintenance-due alert.
async function serviceRules(now: Date, force: boolean) {
  const last = await getState<string>("maintenance_checked_at");
  if (!force && last && now.getTime() - new Date(last).getTime() < MAINTENANCE_INTERVAL_MS) return;
  await setState("maintenance_checked_at", now.toISOString());
  await maintenanceRules(now);
}
