// The fleet simulator.
//
// Key idea: it's STATELESS. A vehicle's position is a pure function of
// (vehicle, time). Every vehicle runs the same daily loop on a real road
// route, shifted by its own offset, so asking "where is v-012 at 10:42?"
// always gives the same answer without storing anything. That makes it
// free to host (no background worker, nothing to write) and reproducible
// for screenshots. Real telematics would replace this module and nothing
// downstream would change, because it returns the same shape.
import routesJson from "./routes.json";
import { DEPOTS, DESTINATIONS, type Place } from "./places";
import type { VehicleStatus } from "@/db/schema";
import { SILENT_AFTER_MIN } from "../domain/incident/silence";

type Route = {
  branchId: string;
  destinationId: string;
  distanceM: number;
  durationS: number;
  coords: [number, number][];
};
const ROUTES = routesJson as Route[];

export type Movement = "moving" | "idle" | "stopped" | "offline";

export type Phase = "loading" | "to_customer" | "at_customer" | "to_depot" | "parked";

export type LiveState = {
  vehicleId: string;
  lat: number;
  lng: number;
  speedKmh: number;
  heading: number; // degrees, 0 = north
  ignition: boolean;
  fuelPct: number;
  odometerKm: number;
  movement: Movement;
  phase: Phase;
  destination: Place | null;
  lastUpdate: number; // epoch ms
  // How long the engine has been running without moving (0 when not idle).
  idleForMs?: number;
  simulated: true;
};

// ---------- thresholds (P2-2 acceptance criteria) ----------
export const IDLE_AFTER_MS = 3 * 60_000; // engine on + not moving for 3 min
export const OFFLINE_AFTER_MS = SILENT_AFTER_MIN * 60_000; // no data for 15 min (domain/incident/silence.ts)
const REPORT_EVERY_MS = 5_000; // devices report every 5 s

// ---------- deterministic helpers ----------
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
// A stable pseudo-random number in [0, 1) for (vehicle, salt).
const rnd = (id: string, salt: string) => (hash(`${id}:${salt}`) % 10_000) / 10_000;

// ---------- geometry ----------
function metres(a: [number, number], b: [number, number]) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function bearing(a: [number, number], b: [number, number]) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b[0] - a[0])) * Math.cos(toRad(b[1]));
  const x =
    Math.cos(toRad(a[1])) * Math.sin(toRad(b[1])) -
    Math.sin(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.cos(toRad(b[0] - a[0]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Precompute cumulative distance along each route once.
const CUMULATIVE = new Map<Route, number[]>();
for (const r of ROUTES) {
  const cum = [0];
  for (let i = 1; i < r.coords.length; i++) cum.push(cum[i - 1] + metres(r.coords[i - 1], r.coords[i]));
  CUMULATIVE.set(r, cum);
}

// Point at fraction f (0..1) along the route, and the heading there.
function pointAlong(route: Route, f: number, reverse: boolean) {
  const cum = CUMULATIVE.get(route)!;
  const total = cum[cum.length - 1];
  const target = (reverse ? 1 - f : f) * total;
  let i = cum.findIndex((d) => d >= target);
  if (i <= 0) i = 1;
  const seg = cum[i] - cum[i - 1] || 1;
  const t = (target - cum[i - 1]) / seg;
  const a = route.coords[i - 1];
  const b = route.coords[i];
  const lng = a[0] + (b[0] - a[0]) * t;
  const lat = a[1] + (b[1] - a[1]) * t;
  return { lat, lng, heading: reverse ? bearing(b, a) : bearing(a, b) };
}

// ---------- the daily loop ----------
// loading (engine on) → drive to customer → at customer (engine on, then
// off) → drive back → parked at depot (engine off) → repeat.
function planFor(vehicleId: string, branchId: string) {
  const options = ROUTES.filter((r) => r.branchId === branchId);
  const route = options[hash(vehicleId) % options.length];
  const trafficFactor = 1.1 + rnd(vehicleId, "traffic") * 0.5; // real traffic is slower than the router
  const driveMs = route.durationS * 1000 * trafficFactor;
  // Some drivers leave the engine running for a long time at the customer:
  // that's exactly what the "idle" status is for.
  const customerIdleMs = (2 + rnd(vehicleId, "idle") * 18) * 60_000;
  const segments: [Phase, number][] = [
    ["loading", 6 * 60_000],
    ["to_customer", driveMs],
    ["at_customer", customerIdleMs + 10 * 60_000],
    ["to_depot", driveMs],
    ["parked", 12 * 60_000],
  ];
  const cycleMs = segments.reduce((s, [, d]) => s + d, 0);
  const offsetMs = rnd(vehicleId, "offset") * cycleMs;
  return { route, driveMs, customerIdleMs, segments, cycleMs, offsetMs };
}

// Tank drains over the day and gets refilled once a day (95% → 25%).
// P3 replaces this with real consumption math for fuel anomalies.
function fuelAt(vehicleId: string, now: number) {
  return Math.round(25 + 70 * (1 - ((now / 86_400_000 + rnd(vehicleId, "fuel")) % 1)));
}

function depotSpot(vehicleId: string, branchId: string) {
  // Spread parked vehicles around the yard so markers don't stack.
  const d = DEPOTS[branchId];
  return {
    lat: d.lat + (rnd(vehicleId, "py") - 0.5) * 0.004,
    lng: d.lng + (rnd(vehicleId, "px") - 0.5) * 0.004,
  };
}

export type SimVehicle = {
  id: string;
  branchId: string;
  status: VehicleStatus;
  odometerKm: number;
  hasDriver: boolean;
  // Demo control "cut WASL signal": the moment the tracker stopped reporting
  // (epoch ms). Stored in the DB, passed in here, so this module stays pure.
  silentSince?: number | null;
};

// A couple of devices are "offline" (a real everyday problem: unplugged
// tracker, no signal), so the offline status has something to show.
function isOfflineDevice(vehicleId: string) {
  return hash(vehicleId) % 19 === 7;
}

// When the tracker last reported, if it has gone quiet (null = reporting
// normally). Offline devices have been silent for 25 or 12 minutes, so the
// demo shows both a silent tracker (past the 15-min limit: an incident, not
// yet blocked, which takes 2 h) and a warning.
export function silentSinceFor(v: Pick<SimVehicle, "id" | "silentSince">, now: number): number | null {
  if (v.silentSince != null && v.silentSince <= now) return v.silentSince;
  if (!isOfflineDevice(v.id)) return null;
  return now - (hash(v.id) % 2 === 0 ? 25 : 12) * 60_000;
}

function parked(v: SimVehicle, now: number): LiveState {
  return {
    vehicleId: v.id,
    simulated: true,
    fuelPct: fuelAt(v.id, now),
    ...depotSpot(v.id, v.branchId),
    speedKmh: 0,
    heading: 0,
    ignition: false,
    odometerKm: v.odometerKm,
    movement: "stopped",
    phase: "parked",
    destination: null,
    lastUpdate: Math.floor(now / REPORT_EVERY_MS) * REPORT_EVERY_MS,
  };
}

export function liveState(v: SimVehicle, now: number = Date.now()): LiveState {
  // Not available, or nobody to drive it: it sits in the depot, engine off.
  const idle = v.status !== "active" || !v.hasDriver;

  // A silent tracker: we show the last position and time we got. The UI
  // must never pretend it's live. This holds whatever the vehicle's
  // availability, so blocking a vehicle doesn't "fix" its tracker.
  const silentAt = silentSinceFor(v, now);
  if (silentAt !== null) {
    // A vehicle blocked *because* it went quiet was out working: freeze it where it was.
    const wasWorking = (v.status === "active" || v.status === "blocked") && v.hasDriver;
    const frozen = wasWorking ? runLoop(v, silentAt) : parked(v, silentAt);
    if (now - silentAt < OFFLINE_AFTER_MS) return frozen;
    return { ...frozen, movement: "offline", speedKmh: 0 };
  }

  return idle ? parked(v, now) : runLoop(v, now);
}

function runLoop(v: SimVehicle, now: number): LiveState {
  const plan = planFor(v.id, v.branchId);
  const cyclesDone = Math.floor((now + plan.offsetMs) / plan.cycleMs);
  let t = (now + plan.offsetMs) % plan.cycleMs;
  let phase: Phase = "parked";
  let into = 0;
  for (const [p, d] of plan.segments) {
    if (t < d) {
      phase = p;
      into = t;
      break;
    }
    t -= d;
  }

  const routeKm = plan.route.distanceM / 1000;
  const destination = DESTINATIONS[v.branchId].find((d) => d.id === plan.route.destinationId) ?? null;
  const odometerKm = Math.round(v.odometerKm + cyclesDone * routeKm * 2 + progressKm(phase, into, plan, routeKm));
  const reportedAt = Math.floor(now / REPORT_EVERY_MS) * REPORT_EVERY_MS;
  const common = { vehicleId: v.id, simulated: true as const, odometerKm, lastUpdate: reportedAt, destination };
  const fuelPct = fuelAt(v.id, now);

  if (phase === "to_customer" || phase === "to_depot") {
    const f = into / plan.driveMs;
    const p = pointAlong(plan.route, f, phase === "to_depot");
    const avg = (plan.route.distanceM / (plan.driveMs / 1000)) * 3.6;
    // Speed wobbles around the average like real traffic; never below 8.
    const speedKmh = Math.max(8, Math.round(avg * (0.75 + 0.5 * Math.abs(Math.sin(now / 40_000 + rnd(v.id, "w") * 6)))));
    return { ...common, lat: p.lat, lng: p.lng, heading: p.heading, speedKmh, ignition: true, fuelPct, movement: "moving", phase };
  }

  if (phase === "at_customer") {
    const end = pointAlong(plan.route, 1, false);
    const engineOn = into < plan.customerIdleMs;
    return {
      ...common,
      lat: end.lat,
      lng: end.lng,
      heading: end.heading,
      speedKmh: 0,
      ignition: engineOn,
      fuelPct,
      movement: engineOn && into > IDLE_AFTER_MS ? "idle" : "stopped",
      idleForMs: engineOn ? into : 0,
      phase,
    };
  }

  // loading / parked, at the depot
  const spot = depotSpot(v.id, v.branchId);
  const engineOn = phase === "loading";
  return {
    ...common,
    ...spot,
    heading: 0,
    speedKmh: 0,
    ignition: engineOn,
    fuelPct,
    movement: engineOn && into > IDLE_AFTER_MS ? "idle" : "stopped",
    idleForMs: engineOn ? into : 0,
    phase,
    destination: phase === "loading" ? destination : null,
  };
}

function progressKm(phase: Phase, into: number, plan: ReturnType<typeof planFor>, routeKm: number) {
  if (phase === "to_customer") return (into / plan.driveMs) * routeKm;
  if (phase === "at_customer") return routeKm;
  if (phase === "to_depot") return routeKm + (into / plan.driveMs) * routeKm;
  if (phase === "parked") return routeKm * 2;
  return 0;
}

// ---------- activity timeline (vehicle profile → Activity tab) ----------
export type ActivityEvent = { at: number; phase: Phase; destination: Place | null };

// The phase changes over the last few hours, newest first.
export function recentActivity(v: SimVehicle, now: number = Date.now(), hours = 6): ActivityEvent[] {
  if (v.status !== "active" || !v.hasDriver) return [];
  const plan = planFor(v.id, v.branchId);
  const destination = DESTINATIONS[v.branchId].find((d) => d.id === plan.route.destinationId) ?? null;
  const since = now - hours * 3_600_000;
  const events: ActivityEvent[] = [];
  let cycleStart = Math.floor((now + plan.offsetMs) / plan.cycleMs) * plan.cycleMs - plan.offsetMs;
  while (cycleStart + plan.cycleMs > since) {
    let at = cycleStart;
    for (const [phase, d] of plan.segments) {
      if (at <= now && at >= since) events.push({ at, phase, destination });
      at += d;
    }
    cycleStart -= plan.cycleMs;
  }
  return events.sort((a, b) => b.at - a.at);
}
