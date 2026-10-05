// Which vehicle's route can absorb this stop? Deliberately simple rules a
// dispatcher can read and trust, NOT a black box. Every suggestion carries
// the reasons behind its rank.
import { bestInsertion, timeRoute, type Insertion, type Point, type Stop } from "./route";

export type Candidate = {
  vehicleId: string;
  driverId: string;
  branchId: string;
  capacityKg: number;
  loadKg: number; // weight of the stops still on board / to deliver today
  available: boolean; // vehicle active + driver on duty
  docsValid: boolean; // no block rule (P5)
  origin: Point; // where it is now
  startAt: Date; // when it can set off (now)
  stops: (Stop & { placeId: string })[]; // remaining stops, in route order
  firstIsUnderway: boolean; // already driving to stops[0]: can't go before it
};

export type Reason =
  | { kind: "after_stop"; placeId: string; at: Date } // on the way to X (there at 13:00)
  | { kind: "goes_first"; at: Date } // free now, can be there at 13:00
  | { kind: "arrive"; at: Date } // when it would reach this shipment
  | { kind: "extra_km"; km: number }
  | { kind: "spare"; kg: number };

export type Suggestion = {
  vehicleId: string;
  driverId: string;
  score: number;
  insertion: Insertion;
  spareKg: number;
  reasons: Reason[];
};

export function suggestFor(
  trip: { id: string; branchId: string; weightKg: number; windowStart: Date; windowEnd: Date; point: Point },
  candidates: Candidate[],
  dayEnd: Date,
  limit = 4
): Suggestion[] {
  const add: Stop = { id: trip.id, lat: trip.point.lat, lng: trip.point.lng, windowStart: trip.windowStart, windowEnd: trip.windowEnd };
  const out: Suggestion[] = [];
  for (const c of candidates) {
    // Hard rules first: these can never be broken.
    if (c.branchId !== trip.branchId || !c.available || !c.docsValid) continue;
    const spareKg = c.capacityKg - c.loadKg - trip.weightKg;
    if (spareKg < 0) continue;
    const ins = bestInsertion(c.origin, c.startAt, c.stops, add, dayEnd, c.firstIsUnderway ? 1 : 0);
    if (!ins) continue;
    const after = ins.afterStopId ? c.stops.find((s) => s.id === ins.afterStopId) : null;
    const afterAt = after ? timeRoute(c.origin, c.startAt, c.stops).etas.find((e) => e.id === after.id)!.arrive : null;
    const reasons: Reason[] = [
      after && afterAt ? { kind: "after_stop", placeId: after.placeId, at: afterAt } : { kind: "goes_first", at: ins.arrive },
      { kind: "spare", kg: spareKg },
      ...(after ? [{ kind: "arrive", at: ins.arrive } as const] : []),
      { kind: "extra_km", km: Math.round(ins.extraKm) },
    ];
    // Least extra driving wins; a busy route costs a little (spread the work).
    const score = Math.round(ins.extraKm + c.stops.length * 2);
    out.push({ vehicleId: c.vehicleId, driverId: c.driverId, score, insertion: ins, spareKg, reasons });
  }
  return out.sort((a, b) => a.score - b.score).slice(0, limit);
}
