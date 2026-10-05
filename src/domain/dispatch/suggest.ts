// Which vehicle's route can absorb this shipment? Deliberately simple rules a
// dispatcher can read and trust, NOT a black box. Every suggestion carries
// the reasons behind its rank.
import { bestInsertion, type Insertion, type Point, type Stop } from "./route";

export type Candidate = {
  vehicleId: string;
  driverId: string;
  branchId: string;
  capacityKg: number;
  available: boolean; // vehicle active + driver on duty
  docsValid: boolean; // no block rule (P5)
  origin: Point; // where it is now
  startAt: Date; // when it can set off (now)
  // Remaining stops in route order: drop-offs (id = shipment id) and pickups
  // still to do (id = "<shipment id>:pickup"). `placeId` names the place.
  stops: (Stop & { placeId: string })[];
  firstIsUnderway: boolean; // already driving to stops[0]: can't go before it
};

export type Reason =
  // Picks up at X now / after Y / on its way back, at 13:10
  | { kind: "pickup"; placeId: string; at: Date; when: "first" | "after" | "back"; afterPlaceId: string | null }
  // then Jeddah port by 14:30
  | { kind: "drop"; placeId: string; at: Date }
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

export const pickupStopId = (shipmentId: string) => `${shipmentId}:pickup`;

export function suggestFor(
  trip: {
    id: string;
    branchId: string;
    weightKg: number;
    windowStart: Date;
    windowEnd: Date;
    point: Point;
    pickup: Point & { placeId: string };
    dropPlaceId: string;
  },
  candidates: Candidate[],
  dayEnd: Date,
  limit = 4
): Suggestion[] {
  const drop: Stop = { id: trip.id, ...trip.point, windowStart: trip.windowStart, windowEnd: trip.windowEnd, kg: trip.weightKg };
  const out: Suggestion[] = [];
  for (const c of candidates) {
    // Hard rules first: these can never be broken.
    if (c.branchId !== trip.branchId || !c.available || !c.docsValid || c.capacityKg < trip.weightKg) continue;
    // The pickup has no window of its own: any time before the drop-off.
    const pickup: Stop = { id: pickupStopId(trip.id), lat: trip.pickup.lat, lng: trip.pickup.lng, windowStart: c.startAt, windowEnd: dayEnd, kg: trip.weightKg };
    const ins = bestInsertion(c.origin, c.startAt, c.stops, pickup, drop, c.capacityKg, dayEnd, c.firstIsUnderway ? 1 : 0);
    if (!ins) continue;
    const after = ins.afterStopId ? c.stops.find((s) => s.id === ins.afterStopId) : null;
    const spareKg = c.capacityKg - ins.peakKg;
    const reasons: Reason[] = [
      {
        kind: "pickup",
        placeId: trip.pickup.placeId,
        at: ins.pickupAt,
        when: !after ? "first" : ins.last ? "back" : "after",
        afterPlaceId: after?.placeId ?? null,
      },
      { kind: "drop", placeId: trip.dropPlaceId, at: ins.arrive },
      { kind: "extra_km", km: Math.round(ins.extraKm) },
      { kind: "spare", kg: spareKg },
    ];
    // Least extra driving wins (the trip to the pickup included); a busy
    // route costs a little more (spread the work).
    const score = Math.round(ins.extraKm + c.stops.length * 2);
    out.push({ vehicleId: c.vehicleId, driverId: c.driverId, score, insertion: ins, spareKg, reasons });
  }
  return out.sort((a, b) => a.score - b.score).slice(0, limit);
}
