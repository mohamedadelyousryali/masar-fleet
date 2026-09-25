// Reassignment suggestions (Features.md §5). Deliberately simple scoring
// that a dispatcher can read and trust, NOT a black box. Every suggestion
// carries the reasons behind its rank.

export type Candidate = {
  vehicleId: string;
  driverId: string;
  capacityKg: number;
  distanceKm: number; // from its current position to the trip's depot
  tripsInWindow: number; // trips it already has overlapping this one
  tripsToday: number; // total load today (fairness)
  available: boolean; // vehicle status active + driver on duty
  docsValid: boolean;
};

export type Reason =
  | { kind: "distance"; km: number }
  | { kind: "free_in_window" }
  | { kind: "busy_in_window"; count: number }
  | { kind: "capacity"; spareKg: number }
  | { kind: "light_day"; trips: number };

export type Suggestion = { vehicleId: string; driverId: string; score: number; reasons: Reason[] };

// Hard rules first (can't break them), then a score (lower = better).
export function suggestFor(trip: { weightKg: number }, candidates: Candidate[], limit = 3): Suggestion[] {
  return candidates
    .filter((c) => c.available && c.docsValid && c.capacityKg >= trip.weightKg)
    .map((c) => {
      const score =
        c.distanceKm * 1 + // each km away costs 1 point
        c.tripsInWindow * 40 + // double-booking is expensive
        c.tripsToday * 3; // spread the work
      const reasons: Reason[] = [
        { kind: "distance", km: +c.distanceKm.toFixed(1) },
        c.tripsInWindow === 0 ? { kind: "free_in_window" } : { kind: "busy_in_window", count: c.tripsInWindow },
        { kind: "capacity", spareKg: c.capacityKg - trip.weightKg },
      ];
      if (c.tripsToday <= 2) reasons.push({ kind: "light_day", trips: c.tripsToday });
      return { vehicleId: c.vehicleId, driverId: c.driverId, score: Math.round(score), reasons };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, limit);
}
