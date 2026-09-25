import "server-only";
import { and, eq, gt, inArray, lte } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listLiveVehicles } from "@/db/queries/fleet";
import { buildDayPlan, riyadhDayKey } from "@/domain/dispatch/day-plan";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { ESCALATE_TO } from "@/domain/incident/routing";
import { raiseAlert, transitionIncident } from "./incidents";

// The rules engine (Features.md §9). There's no background worker (free
// hosting): it runs when the live map polls, at most every 20 seconds.
// Each step is idempotent, so running it twice is harmless.
const MIN_INTERVAL_MS = 20_000;
export const IDLE_ALERT_AFTER_MS = 18 * 60_000; // Settings → Alert rules, later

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
  const live = await listLiveVehicles(now.getTime());
  await conditionRules(live, now);
  await fuelRules(now);
  await escalate(now);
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
  await db.delete(s.trips);
  for (let i = 0; i < plan.length; i += 200) await db.insert(s.trips).values(plan.slice(i, i + 200));
  await setState("trips_day", key);
}

// Conditions that are true "right now": idle too long, tracker offline.
// They open an incident when they start and resolve it when they clear.
async function conditionRules(live: Awaited<ReturnType<typeof listLiveVehicles>>, now: Date) {
  const active = await db
    .select()
    .from(s.incidents)
    .where(
      and(
        inArray(s.incidents.status, ACTIVE_STATUSES),
        inArray(s.incidents.primaryType, ["idle_too_long", "tracker_offline"]),
        eq(s.incidents.scripted, false)
      )
    );

  for (const v of live) {
    const idle = v.live.movement === "idle" && (v.live.idleForMs ?? 0) > IDLE_ALERT_AFTER_MS;
    const offline = v.live.movement === "offline";
    const has = (t: s.AlertType) => active.some((i) => i.vehicleId === v.id && i.primaryType === t);
    if (idle && !has("idle_too_long")) {
      await raiseAlert({ type: "idle_too_long", vehicleId: v.id, at: now, data: { idleMinutes: Math.round((v.live.idleForMs ?? 0) / 60_000) } });
    }
    if (offline && !has("tracker_offline")) {
      await raiseAlert({ type: "tracker_offline", vehicleId: v.id, at: now, data: { lastSeen: new Date(v.live.lastUpdate).toISOString() } });
    }
  }

  // Auto-resolve when the condition is gone (the vehicle moved, the tracker is back).
  for (const inc of active) {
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
async function fuelRules(now: Date) {
  const since = new Date((await getState<string>("fuel_checked_until")) ?? now.toISOString());
  const fresh = await db
    .select()
    .from(s.fuelTransactions)
    .where(and(gt(s.fuelTransactions.at, since), lte(s.fuelTransactions.at, now)));
  for (const tx of fresh) {
    const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, tx.vehicleId));
    const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, tx.vehicleId));
    const flags = checkTransaction(tx, history, vehicle.tankLiters, vehicle.type);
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
