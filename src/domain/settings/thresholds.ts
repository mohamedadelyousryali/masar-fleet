// Alert thresholds the rules engine uses (Settings → Alert rules, Features.md §0/§9).
// Pure: defaults, limits, and a clean-up function. Stored in system_state
// (key "alert_thresholds"), so changing them needs no schema change.
import { CONSUMPTION_TOLERANCE, LOCATION_TOLERANCE_M } from "../fuel/anomaly";

export type Thresholds = {
  idleMinutes: number; // engine on, not moving, longer than this → idle alert
  fuelOverPct: number; // recent L/100km this much above the vehicle's own baseline → fuel alert
  fuelDistanceM: number; // card used this far from where the tracker put the vehicle → fuel alert
  serviceSoonKm: number; // a service is "due soon" inside this many km…
  serviceSoonDays: number; // …or this many days
};

export const DEFAULT_THRESHOLDS: Thresholds = {
  idleMinutes: 18,
  fuelOverPct: Math.round(CONSUMPTION_TOLERANCE * 100),
  fuelDistanceM: LOCATION_TOLERANCE_M,
  serviceSoonKm: 1000,
  serviceSoonDays: 14,
};

// Sensible bounds, so a typo can't switch a rule off or make it fire on everything.
export const THRESHOLD_LIMITS: Record<keyof Thresholds, { min: number; max: number; step: number }> = {
  idleMinutes: { min: 5, max: 120, step: 1 },
  fuelOverPct: { min: 10, max: 60, step: 1 },
  fuelDistanceM: { min: 200, max: 5000, step: 50 },
  serviceSoonKm: { min: 100, max: 5000, step: 100 },
  serviceSoonDays: { min: 1, max: 60, step: 1 },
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
