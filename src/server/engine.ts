import "server-only";
import { and, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listLiveVehicles } from "@/db/queries/fleet";
import { complianceSnapshot } from "@/db/queries/compliance";
import { availabilityFor } from "@/domain/compliance/block-rules";
import { buildDayPlan, riyadhDayKey, riyadhDayStart } from "@/domain/dispatch/day-plan";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { ESCALATE_TO } from "@/domain/incident/routing";
import { addEvent, raiseAlert, transitionIncident } from "./incidents";
import { maintenanceRules } from "./preventive";
import { getThresholds } from "./settings";

// The rules engine (Features.md §9). There's no background worker (free
// hosting): it runs when the live map polls, at most every 20 seconds.
// Each step is idempotent, so running it twice is harmless.
const MIN_INTERVAL_MS = 20_000;
// Idle and fuel limits come from Settings → Alert rules (server/settings.ts).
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
  await conditionRules(live, now, thresholds.idleMinutes * 60_000);
  await syncCompliance(now);
  await fuelRules(now, { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM });
  await escalate(now);
  await serviceRules(now, force);
}

// A new day in Riyadh → a fresh dispatch plan, so the demo never goes stale.
async function rollTripsIfNewDay(now: Date) {
  const key = riyadhDayKey(now);
  if ((await getState<string>("trips_day")) === key) return;
  const [vehicles, assignments] = await Promise.all([
    db.select().from(s.vehicles),
    db.select().from(s.driverAssignments),
  ]);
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
  for (let i = 0; i < plan.length; i += 200) await db.insert(s.trips).values(plan.slice(i, i + 200));
  await setState("trips_day", key);
}

// Conditions that are true "right now": idle too long, tracker offline.
// They open an incident when they start and resolve it when they clear.
async function conditionRules(live: Awaited<ReturnType<typeof listLiveVehicles>>, now: Date, idleAfterMs: number) {
  const active = await db
    .select()
    .from(s.incidents)
    .where(
      and(
        inArray(s.incidents.status, ACTIVE_STATUSES),
        inArray(s.incidents.primaryType, ["idle_too_long", "tracker_offline", "wasl_not_transmitting"]),
        eq(s.incidents.scripted, false)
      )
    );

  for (const v of live) {
    const idle = v.live.movement === "idle" && (v.live.idleForMs ?? 0) > idleAfterMs;
    const offline = v.live.movement === "offline";
    // A WASL incident already covers a silent tracker (same root cause, D13).
    const covers = (i: s.Incident, t: s.AlertType) => i.primaryType === t || (t === "tracker_offline" && i.primaryType === "wasl_not_transmitting");
    const has = (t: s.AlertType) => active.some((i) => i.vehicleId === v.id && covers(i, t));
    if (idle && !has("idle_too_long")) {
      await raiseAlert({ type: "idle_too_long", vehicleId: v.id, at: now, data: { idleMinutes: Math.round((v.live.idleForMs ?? 0) / 60_000) } });
    }
    if (offline && !has("tracker_offline")) {
      await raiseAlert({ type: "tracker_offline", vehicleId: v.id, at: now, data: { lastSeen: new Date(v.live.lastUpdate).toISOString() } });
    }
  }

  // Auto-resolve when the condition is gone (the vehicle moved, the tracker is back).
  for (const inc of active) {
    if (inc.primaryType === "wasl_not_transmitting") continue; // resolved by syncCompliance
    const v = live.find((x) => x.id === inc.vehicleId);
    if (!v) continue;
    const stillTrue =
      inc.primaryType === "idle_too_long" ? v.live.movement === "idle" : v.live.movement === "offline";
    if (stillTrue) continue;
    if (inc.status === "open" || inc.status === "escalated") await transitionIncident(inc.id, "acknowledged", SYSTEM);
    await transitionIncident(inc.id, "resolved", SYSTEM, { resolution: "auto_cleared" });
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

// Nobody picked it up within the SLA → hand it one level up (D7).
async function escalate(now: Date) {
  const open = await db.select().from(s.incidents).where(eq(s.incidents.status, "open"));
  for (const inc of open) {
    if (now.getTime() - inc.openedAt.getTime() < inc.slaMinutes * 60_000) continue;
    const next = ESCALATE_TO[inc.ownerRole];
    await transitionIncident(inc.id, "escalated", SYSTEM, { reason: next ? `${inc.ownerRole}>${next}` : undefined });
    if (next) await db.update(s.incidents).set({ ownerRole: next }).where(eq(s.incidents.id, inc.id));
  }
}

// ---------- compliance (P5, Features.md §8, D6) ----------
// Expired critical documents and WASL silence are conditions, like
// "tracker offline": they open an incident when they start, block the
// vehicle while they last, and resolve it when they clear (e.g. the document
// was renewed). Exported so a renewal can apply its effect immediately.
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

    const expiredDocs = r.reasons.flatMap((x) => (x.kind === "document_expired" ? [x] : []));
    if (onRoad && expiredDocs.length && !covered("document_expired")) {
      incidentId =
        (await raiseAlert({
          type: "document_expired",
          vehicleId: v.id,
          at: now,
          data: { docs: expiredDocs.map(({ docId, docType, daysAgo }) => ({ docId, docType, daysAgo })) },
        })) ?? incidentId;
    }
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

    // Auto-resolve when the condition is gone.
    for (const inc of r.incidents) {
      if (inc.scripted) continue;
      const cleared =
        inc.primaryType === "document_expired"
          ? expiredDocs.length === 0
          : inc.primaryType === "wasl_not_transmitting"
            ? !wasl
            : false; // "tracker offline" (with any WASL alert in it) clears in conditionRules
      if (!cleared) continue;
      if (inc.status === "open" || inc.status === "escalated") await transitionIncident(inc.id, "acknowledged", SYSTEM);
      await transitionIncident(inc.id, "resolved", SYSTEM, { resolution: "compliance_cleared" });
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
