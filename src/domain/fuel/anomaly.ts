// Fuel anomaly checks (Features.md §6, decision path D11). Plain,
// explainable math. Every flag says exactly which number looked wrong.
import type { FuelTransaction } from "@/db/schema";

// Typical consumption by vehicle type, litres per 100 km (Saudi conditions,
// AC on). Used when a vehicle doesn't have enough history of its own yet.
export const TYPE_BASELINE_L100: Record<string, number> = {
  heavy_truck: 36,
  light_truck: 17,
  van: 12,
  pickup: 13,
};

export const CONSUMPTION_TOLERANCE = 0.25; // 25% over the vehicle's own baseline
export const LOCATION_TOLERANCE_M = 800; // vehicle must be this close to the station

export type FuelFlag =
  | { kind: "over_tank"; liters: number; tankLiters: number }
  | { kind: "location_mismatch"; distanceM: number }
  | { kind: "high_consumption"; recentL100: number; baselineL100: number; overPct: number };

export function metresBetween(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

// L/100km between consecutive fill-ups: litres put in ÷ km driven since the previous fill.
export function consumptionL100(sortedTx: FuelTransaction[]) {
  let liters = 0;
  let km = 0;
  for (let i = 1; i < sortedTx.length; i++) {
    const d = sortedTx[i].odometerKm - sortedTx[i - 1].odometerKm;
    if (d <= 0) continue;
    liters += sortedTx[i].liters;
    km += d;
  }
  return km > 0 ? (liters / km) * 100 : null;
}

// Check one fill-up against the vehicle's history.
export function checkTransaction(
  tx: FuelTransaction,
  history: FuelTransaction[], // this vehicle's fills, any order, including tx
  tankLiters: number,
  vehicleType: string,
  // Settings → Alert rules can tighten or loosen these (defaults above).
  opts: { consumptionTolerance?: number; locationToleranceM?: number } = {}
): FuelFlag[] {
  const consumptionTolerance = opts.consumptionTolerance ?? CONSUMPTION_TOLERANCE;
  const locationToleranceM = opts.locationToleranceM ?? LOCATION_TOLERANCE_M;
  const flags: FuelFlag[] = [];
  if (tx.liters > tankLiters) flags.push({ kind: "over_tank", liters: tx.liters, tankLiters });

  const distanceM = metresBetween(tx.stationLat, tx.stationLng, tx.vehicleLat, tx.vehicleLng);
  if (distanceM > locationToleranceM) flags.push({ kind: "location_mismatch", distanceM });

  const sorted = [...history].sort((a, b) => a.at.getTime() - b.at.getTime());
  const idx = sorted.findIndex((x) => x.id === tx.id);
  const before = sorted.slice(0, idx + 1);
  // Recent = the last 3 fills up to this one; baseline = everything before those.
  const recent = before.slice(-4);
  const older = before.slice(0, -3);
  const recentL100 = consumptionL100(recent);
  const baselineL100 = consumptionL100(older) ?? TYPE_BASELINE_L100[vehicleType];
  if (recentL100 && baselineL100 && recentL100 > baselineL100 * (1 + consumptionTolerance)) {
    flags.push({
      kind: "high_consumption",
      recentL100: +recentL100.toFixed(1),
      baselineL100: +baselineL100.toFixed(1),
      overPct: Math.round((recentL100 / baselineL100 - 1) * 100),
    });
  }
  return flags;
}

// What the evidence suggests (D11). The controller always decides; this only pre-fills.
export function suggestVerdict(flags: FuelFlag[], hasFaultCode: boolean, idleHigh: boolean) {
  if (flags.some((f) => f.kind === "location_mismatch" || f.kind === "over_tank")) return "fraud" as const;
  if (flags.some((f) => f.kind === "high_consumption")) {
    if (hasFaultCode) return "mechanical" as const;
    if (idleHigh) return "behavior" as const;
    return "data_error" as const;
  }
  return "ok" as const;
}
