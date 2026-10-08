// Fuel anomaly checks (Features.md §6, decision path D11). Plain,
// explainable math. Every flag says exactly which number looked wrong.
import type { FuelTransaction, FuelType } from "@/db/schema";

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
// The tracker ping that counts for a fill must be this close in time to it;
// none → the location can't be checked (never a pass).
export const GPS_WINDOW_MIN = 10;
// Tank sizes on paper vs. what a tank really takes (filler neck, reserve):
// the market flags above ~110%.
export const OVER_TANK_TOLERANCE = 0.1;
// Two fills of the same vehicle this close together are worth a look.
export const REPEAT_WINDOW_H = 3;
// Consumption is only judged over at least this distance, so one partial or
// missed fill doesn't swing it.
export const MIN_CONSUMPTION_KM = 400;
// Official pump prices, SAR per litre, VAT included (Aramco, Jan 2026).
// The card price may sit a little above (station fees), not more.
export const OFFICIAL_PRICE_SAR: Record<FuelType, number> = { diesel: 1.79, gasoline_91: 2.18, gasoline_95: 2.33 };
export const PRICE_TOLERANCE = 0.03;
export const VAT_RATE = 0.15;

export type FuelFlag =
  | { kind: "over_tank"; liters: number; tankLiters: number }
  | { kind: "location_mismatch"; distanceM: number }
  | { kind: "high_consumption"; recentL100: number; baselineL100: number; overPct: number }
  | { kind: "wrong_fuel"; fuel: FuelType; expected: FuelType }
  | { kind: "price_high"; perLiter: number; official: number; overPct: number }
  | { kind: "repeat_fill"; minutes: number; liters: number }
  | { kind: "odometer_back"; km: number; previousKm: number };
export type FuelRule = FuelFlag["kind"];
export const FUEL_RULES: FuelRule[] = ["over_tank", "location_mismatch", "high_consumption", "wrong_fuel", "price_high", "repeat_fill", "odometer_back"];

// The vehicle facts the rules need.
export type FuelVehicle = { tankLiters: number; type: string; fuelType: FuelType };

// A data_error verdict can correct the fact that caused the flag: the tank
// size on the vehicle, or a station pinned in the wrong place.
export type DataFix = { tankLiters?: number; moveStation?: boolean };

// No tracker position near the fill: say so, don't call it fine.
export const hasGps = (tx: Pick<FuelTransaction, "vehicleLat" | "vehicleLng">) => tx.vehicleLat != null && tx.vehicleLng != null;

// What the VAT inside a VAT-inclusive amount is, when the export doesn't say.
export const vatOf = (amountSar: number) => +((amountSar * VAT_RATE) / (1 + VAT_RATE)).toFixed(2);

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
  vehicle: FuelVehicle,
  // Settings → Alert rules can tighten or loosen these (defaults above).
  opts: { consumptionTolerance?: number; locationToleranceM?: number } = {}
): FuelFlag[] {
  const consumptionTolerance = opts.consumptionTolerance ?? CONSUMPTION_TOLERANCE;
  const locationToleranceM = opts.locationToleranceM ?? LOCATION_TOLERANCE_M;
  const { tankLiters } = vehicle;
  const flags: FuelFlag[] = [];
  if (tx.liters > tankLiters * (1 + OVER_TANK_TOLERANCE)) flags.push({ kind: "over_tank", liters: tx.liters, tankLiters });

  if (hasGps(tx)) {
    const distanceM = metresBetween(tx.stationLat, tx.stationLng, tx.vehicleLat!, tx.vehicleLng!);
    if (distanceM > locationToleranceM) flags.push({ kind: "location_mismatch", distanceM });
  }

  if (tx.fuelType && tx.fuelType !== vehicle.fuelType) flags.push({ kind: "wrong_fuel", fuel: tx.fuelType, expected: vehicle.fuelType });

  const official = OFFICIAL_PRICE_SAR[tx.fuelType ?? vehicle.fuelType];
  const perLiter = tx.amountSar / tx.liters;
  if (perLiter > official * (1 + PRICE_TOLERANCE)) {
    flags.push({ kind: "price_high", perLiter: +perLiter.toFixed(2), official, overPct: Math.round((perLiter / official - 1) * 100) });
  }

  const sorted = [...history].sort((a, b) => a.at.getTime() - b.at.getTime());
  const idx = sorted.findIndex((x) => x.id === tx.id);
  const prev = idx > 0 ? sorted[idx - 1] : null;
  if (prev) {
    const minutes = Math.round((tx.at.getTime() - prev.at.getTime()) / 60_000);
    if (minutes < REPEAT_WINDOW_H * 60) flags.push({ kind: "repeat_fill", minutes, liters: Math.round(prev.liters + tx.liters) });
    if (tx.odometerKm < prev.odometerKm) flags.push({ kind: "odometer_back", km: tx.odometerKm, previousKm: prev.odometerKm });
  }

  const before = sorted.slice(0, idx + 1);
  // Recent = the last 3 fills up to this one; baseline = everything before those.
  const recent = before.slice(-4);
  const older = before.slice(0, -3);
  const recentKm = recent.length > 1 ? recent.at(-1)!.odometerKm - recent[0].odometerKm : 0;
  const recentL100 = recentKm >= MIN_CONSUMPTION_KM ? consumptionL100(recent) : null;
  const baselineL100 = consumptionL100(older) ?? TYPE_BASELINE_L100[vehicle.type];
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
  if (flags.some((f) => f.kind === "location_mismatch" || f.kind === "over_tank" || f.kind === "repeat_fill" || f.kind === "wrong_fuel")) return "fraud" as const;
  // A price above the pump or a meter that went backwards: usually a typo in the export.
  if (flags.some((f) => f.kind === "odometer_back" || f.kind === "price_high") && !flags.some((f) => f.kind === "high_consumption"))
    return "data_error" as const;
  if (flags.some((f) => f.kind === "high_consumption")) {
    if (hasFaultCode) return "mechanical" as const;
    if (idleHigh) return "behavior" as const;
    return "data_error" as const;
  }
  return "ok" as const;
}
