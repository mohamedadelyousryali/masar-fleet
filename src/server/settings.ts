import "server-only";
import { eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { fuelTransactions, systemState, vehicles } from "@/db/schema";
import { listServiceSchedule } from "@/db/queries/preventive";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { cleanThresholds, countDueSoon, type Thresholds } from "@/domain/settings/thresholds";

// Alert thresholds live in system_state (a small key/value table), so the
// admin can change them without a deploy and without a schema change.
const KEY = "alert_thresholds";
const WEEK_MS = 7 * 24 * 60 * 60_000;

export async function getThresholds(): Promise<Thresholds> {
  const [row] = await db.select().from(systemState).where(eq(systemState.key, KEY));
  return cleanThresholds(row?.value);
}

export async function saveThresholds(input: unknown) {
  const value = cleanThresholds(input);
  await db.insert(systemState).values({ key: KEY, value }).onConflictDoUpdate({ target: systemState.key, set: { value } });
  return value;
}

// Settings → Alert rules → impact preview. The same checks the rules engine
// runs, replayed on stored data with the current and the proposed values:
// - fuel: every fill-up of the last 7 days, checked against its vehicle's history;
// - service: every vehicle × service today, "due soon" or not.
export async function previewThresholds(current: Thresholds, next: Thresholds, now = new Date()) {
  const recent = await db.select().from(fuelTransactions).where(gte(fuelTransactions.at, new Date(now.getTime() - WEEK_MS)));
  const ids = [...new Set(recent.map((t) => t.vehicleId))];
  const [history, fleet, schedule] = await Promise.all([
    ids.length ? db.select().from(fuelTransactions).where(inArray(fuelTransactions.vehicleId, ids)) : [],
    ids.length ? db.select().from(vehicles).where(inArray(vehicles.id, ids)) : [],
    listServiceSchedule(now),
  ]);
  const fuelAlerts = (t: Thresholds) =>
    recent.filter((tx) => {
      const v = fleet.find((x) => x.id === tx.vehicleId);
      if (!v) return false;
      const own = history.filter((h) => h.vehicleId === tx.vehicleId);
      return checkTransaction(tx, own, v.tankLiters, v.type, { consumptionTolerance: t.fuelOverPct / 100, locationToleranceM: t.fuelDistanceM }).length > 0;
    }).length;
  const statuses = schedule.map((r) => r.status);
  return {
    fuel: { checked: recent.length, current: fuelAlerts(current), next: fuelAlerts(next) },
    service: { current: countDueSoon(statuses, current), next: countDueSoon(statuses, next) },
  };
}
export type ThresholdPreview = Awaited<ReturnType<typeof previewThresholds>>;
