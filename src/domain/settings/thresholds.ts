// Alert thresholds the rules engine uses (Settings → Alert rules,
// docs/ux/users-and-settings.md). The Admin tunes when alerts fire, within
// these limits. What stays fixed in code: who gets each alert, the
// escalation chain, time limits (SLA), office hours and the tracker / WASL
// timings ("idle too long" is gone from the product).
// Pure: defaults, limits, and a clean-up function. Stored in system_state
// (key "alert_thresholds"), so changing them needs no schema change.
import { CONSUMPTION_TOLERANCE, LOCATION_TOLERANCE_M } from "../fuel/anomaly";

export type Thresholds = {
  fuelOverPct: number; // recent L/100km this much above the vehicle's own baseline → fuel alert
  fuelDistanceM: number; // card used this far from where the tracker put the vehicle → fuel alert
  serviceSoonKm: number; // a service is "due soon" inside this many km…
  serviceSoonDays: number; // …or this many days
  approvalSar: number; // a repair quote at or above this waits for the Ops manager…
  financeApprovalSar: number; // …and at or above this, for Finance
  overrunPct: number; // the final cost may pass the approved quote by this much before it goes back for approval
  maxOffRoadPerBranch: number; // at most this many vehicles of a branch in the workshop at once
  workshopDailyCapacity: number; // vehicles a workshop takes in per day
};

export const DEFAULT_THRESHOLDS: Thresholds = {
  fuelOverPct: Math.round(CONSUMPTION_TOLERANCE * 100),
  fuelDistanceM: LOCATION_TOLERANCE_M,
  serviceSoonKm: 1000,
  serviceSoonDays: 14,
  approvalSar: 5000,
  financeApprovalSar: 20000,
  overrunPct: 10,
  maxOffRoadPerBranch: 3,
  workshopDailyCapacity: 4,
};

// Sensible bounds, so a typo can't switch a rule off or make it fire on everything.
export const THRESHOLD_LIMITS: Record<keyof Thresholds, { min: number; max: number; step: number }> = {
  fuelOverPct: { min: 10, max: 60, step: 1 },
  fuelDistanceM: { min: 200, max: 5000, step: 50 },
  serviceSoonKm: { min: 100, max: 5000, step: 100 },
  serviceSoonDays: { min: 1, max: 60, step: 1 },
  approvalSar: { min: 500, max: 100000, step: 500 },
  financeApprovalSar: { min: 1000, max: 500000, step: 1000 },
  overrunPct: { min: 0, max: 50, step: 1 },
  maxOffRoadPerBranch: { min: 1, max: 50, step: 1 },
  workshopDailyCapacity: { min: 1, max: 30, step: 1 },
};

export const THRESHOLD_KEYS = Object.keys(DEFAULT_THRESHOLDS) as (keyof Thresholds)[];

// Anything missing or out of range falls back to the default / nearest limit.
export function cleanThresholds(input: unknown): Thresholds {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_THRESHOLDS };
  for (const key of THRESHOLD_KEYS) {
    const n = Number(raw[key]);
    if (raw[key] === undefined || raw[key] === null || raw[key] === "" || !Number.isFinite(n)) continue;
    const { min, max } = THRESHOLD_LIMITS[key];
    out[key] = Math.round(Math.min(max, Math.max(min, n)));
  }
  return out;
}

// Save refuses a value outside its range instead of clamping it, so the form
// can keep what was typed and say what's allowed. Returns the bad keys.
export function outOfRange(input: Record<string, unknown>): (keyof Thresholds)[] {
  return THRESHOLD_KEYS.filter((key) => {
    const n = Number(input[key]);
    const { min, max } = THRESHOLD_LIMITS[key];
    return input[key] === "" || input[key] === null || !Number.isFinite(n) || n < min || n > max;
  });
}

// Reset: the values that would change, [key, from, to].
export function resetChanges(current: Thresholds) {
  return THRESHOLD_KEYS.filter((k) => current[k] !== DEFAULT_THRESHOLDS[k]).map((k) => [k, current[k], DEFAULT_THRESHOLDS[k]] as const);
}

// Impact preview: services that would show as "due soon" (not yet overdue)
// with these limits, from each service's km and days left today.
export function countDueSoon(rows: { kmLeft: number | null; daysLeft: number }[], t: Pick<Thresholds, "serviceSoonKm" | "serviceSoonDays">) {
  return rows.filter((r) => {
    const overdue = r.daysLeft < 0 || (r.kmLeft !== null && r.kmLeft < 0);
    return !overdue && (r.daysLeft <= t.serviceSoonDays || (r.kmLeft !== null && r.kmLeft <= t.serviceSoonKm));
  }).length;
}
