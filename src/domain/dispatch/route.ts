// A vehicle's day is an ordered route of stops, not fixed time slots.
// Each stop keeps its customer's delivery window. Times here are simple,
// explainable estimates: straight-line distance × a road factor, a steady
// city speed, and a fixed time to unload at each stop.

export type Point = { lat: number; lng: number };

export const ROAD_FACTOR = 1.3; // roads are longer than a straight line
export const SPEED_KMH = 45; // average city/ring-road speed for a loaded truck
export const SERVICE_MIN = 25; // unloading + paperwork at each stop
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

export type Stop = Point & { id: string; windowStart: Date; windowEnd: Date };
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

export type Insertion = {
  position: number; // index in the remaining stops where the new one goes
  extraKm: number;
  arrive: Date;
  afterStopId: string | null; // the stop it comes right after (null: goes first)
  finish: Date;
};

// Where can this route take one more stop? Try every position, keep the ones
// where every stop (old and new) is still inside its window, and pick the one
// that adds the least driving. null = it can't be done today. `from` skips
// positions before a stop the truck is already driving to.
export function bestInsertion(origin: Point, startAt: Date, stops: Stop[], add: Stop, dayEnd: Date, from = 0): Insertion | null {
  const before = timeRoute(origin, startAt, stops);
  const wasLate = new Set(before.etas.filter((e) => e.late).map((e) => e.id));
  let best: Insertion | null = null;
  for (let i = from; i <= stops.length; i++) {
    const trial = [...stops.slice(0, i), add, ...stops.slice(i)];
    const r = timeRoute(origin, startAt, trial);
    // A stop that was already going to be late doesn't rule the route out;
    // making an on-time stop late (or the new one) does.
    const breaks = r.etas.some((e) => e.late && (e.id === add.id || !wasLate.has(e.id)));
    if (breaks || r.finish > dayEnd) continue;
    const extraKm = r.km - before.km;
    if (!best || extraKm < best.extraKm) {
      best = { position: i, extraKm, arrive: r.etas[i].arrive, afterStopId: i > 0 ? stops[i - 1].id : null, finish: r.finish };
    }
  }
  return best;
}
