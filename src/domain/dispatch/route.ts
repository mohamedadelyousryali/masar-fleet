// A vehicle's day is an ordered route of stops, not fixed time slots.
// Each shipment is two stops: its pickup (often the depot) and its drop-off,
// and the pickup always comes first. Times here are simple, explainable
// estimates: straight-line distance × a road factor, a steady city speed,
// and a fixed time to load or unload at each stop. Pure: no database.

export type Point = { lat: number; lng: number };

export const ROAD_FACTOR = 1.3; // roads are longer than a straight line
export const SPEED_KMH = 45; // average city/ring-road speed for a loaded truck
export const SERVICE_MIN = 25; // loading / unloading + paperwork at each stop
export const DAY_END_H = 23; // last deliveries by 23:00 Riyadh time
const MIN = 60_000;

export function roadKm(a: Point, b: Point) {
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * ROAD_FACTOR;
}
export const driveMinutes = (km: number) => Math.round((km / SPEED_KMH) * 60);

// `kg` is what the stop changes on board: + at a pickup, − at a drop-off
// (0 when not known). A drop-off whose pickup isn't in the list is already
// on the truck.
export type Stop = Point & { id: string; windowStart: Date; windowEnd: Date; kind?: "pickup" | "drop"; kg?: number };
export type Eta = { id: string; arrive: Date; depart: Date; late: boolean };

// Drive the stops in order from `origin`, leaving at `startAt`. A truck that
// arrives before a window opens waits for it.
export function timeRoute(origin: Point, startAt: Date, stops: Stop[]): { etas: Eta[]; km: number; finish: Date } {
  let at = startAt.getTime();
  let here = origin;
  let km = 0;
  const etas: Eta[] = [];
  for (const s of stops) {
    const leg = roadKm(here, s);
    km += leg;
    const arrive = Math.max(at + driveMinutes(leg) * MIN, s.windowStart.getTime());
    const depart = arrive + SERVICE_MIN * MIN;
    etas.push({ id: s.id, arrive: new Date(arrive), depart: new Date(depart), late: arrive > s.windowEnd.getTime() });
    at = depart;
    here = s;
  }
  return { etas, km, finish: new Date(at) };
}

// The heaviest the truck gets along the route: what's on board now (every
// drop-off whose pickup isn't still ahead), then + at pickups, − at drop-offs.
export function peakLoad(stops: Stop[]) {
  const signed = (s: Stop) => (s.kind === "pickup" ? Math.abs(s.kg ?? 0) : -Math.abs(s.kg ?? 0));
  let load = -stops.reduce((sum, s) => sum + signed(s), 0);
  let peak = load;
  for (const s of stops) {
    load += signed(s);
    peak = Math.max(peak, load);
  }
  return peak;
}

export type Insertion = {
  pickupPos: number; // where the pickup goes in the remaining stops
  dropPos: number; // where the drop-off goes, counted after the pickup is in
  extraKm: number;
  pickupAt: Date;
  arrive: Date; // at the drop-off
  afterStopId: string | null; // the stop the pickup comes right after (null: goes first)
  last: boolean; // the pickup comes after every other stop ("on its way back")
  peakKg: number;
  finish: Date;
};

// Where can this route take one more shipment? Try every place for the
// pickup and every later place for the drop-off. Keep only the ones where
// every stop that was on time still is, the new drop-off makes its window,
// the truck is never over capacity and the day ends in time; pick the one
// that adds the least driving (the detour to the pickup included). null =
// it can't be done today. `from` skips positions before a stop the truck is
// already driving to.
export function bestInsertion(
  origin: Point,
  startAt: Date,
  stops: Stop[],
  pickup: Stop,
  drop: Stop,
  capacityKg: number,
  dayEnd: Date,
  from = 0
): Insertion | null {
  const before = timeRoute(origin, startAt, stops);
  const wasLate = new Set(before.etas.filter((e) => e.late).map((e) => e.id));
  const p = { ...pickup, kind: "pickup" as const };
  const d = { ...drop, kind: "drop" as const };
  let best: Insertion | null = null;
  for (let i = from; i <= stops.length; i++) {
    const withPickup = [...stops.slice(0, i), p, ...stops.slice(i)];
    for (let j = i + 1; j <= withPickup.length; j++) {
      const trial = [...withPickup.slice(0, j), d, ...withPickup.slice(j)];
      const peak = peakLoad(trial);
      if (peak > capacityKg) continue;
      const r = timeRoute(origin, startAt, trial);
      // A stop that was already going to be late doesn't rule the route out;
      // making an on-time stop late (or the new one) does.
      const breaks = r.etas.some((e) => e.late && (e.id === d.id || (e.id !== p.id && !wasLate.has(e.id))));
      if (breaks || r.finish > dayEnd) continue;
      const extraKm = r.km - before.km;
      if (!best || extraKm < best.extraKm) {
        best = {
          pickupPos: i,
          dropPos: j,
          extraKm,
          pickupAt: r.etas[i].arrive,
          arrive: r.etas[j].arrive,
          afterStopId: i > 0 ? stops[i - 1].id : null,
          last: i === stops.length && i > 0,
          peakKg: peak,
          finish: r.finish,
        };
      }
    }
  }
  return best;
}
