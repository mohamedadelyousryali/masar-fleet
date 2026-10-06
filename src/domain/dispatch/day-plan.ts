// Builds one working day of trips for the demo company. Called by the seed
// and again whenever a new day starts, so the dispatch board is never stale.
import { DEPOTS, DESTINATIONS } from "@/simulator/places";
import { SERVICE_MIN, timeRoute, roadKm } from "./route";

// Saudi Arabia is UTC+3 all year (no daylight saving).
export const RIYADH_OFFSET_MS = 3 * 3_600_000;

export function riyadhDayStart(now: Date) {
  const local = now.getTime() + RIYADH_OFFSET_MS;
  const midnightLocal = Math.floor(local / 86_400_000) * 86_400_000;
  return new Date(midnightLocal - RIYADH_OFFSET_MS);
}
export const riyadhDayKey = (now: Date) => riyadhDayStart(now).toISOString().slice(0, 10);

// Fictional customers (no real brands).
const CUSTOMERS: [string, string][] = [
  ["أسواق النور", "Al-Noor Markets"],
  ["صيدليات الشفاء", "Al-Shifa Pharmacies"],
  ["مكتبة المعرفة", "Al-Maarifa Books"],
  ["مخابز الريف", "Al-Reef Bakeries"],
  ["الوطنية للإلكترونيات", "Wataniya Electronics"],
  ["مستلزمات الواحة الطبية", "Oasis Medical Supplies"],
  ["مطاعم السنبلة", "Sunbula Restaurants"],
  ["هايبر الخليج", "Gulf Hyper"],
];

type PlanVehicle = { id: string; branchId: string; capacityKg: number; driverId: string | null; runsTrips: boolean };
// Today's plan is looked after by the branch's dispatcher: the first active
// one, if there are several (Users → hand-over moves it to someone else).
export function dispatcherByBranch(users: { id: string; role: string; branchId: string | null; active: boolean }[]) {
  const out: Record<string, string> = {};
  for (const u of users) if (u.role === "dispatcher" && u.active && u.branchId && !out[u.branchId]) out[u.branchId] = u.id;
  return out;
}

export type PlannedTrip = {
  id: string;
  branchId: string;
  customerAr: string;
  customerEn: string;
  destinationId: string;
  windowStart: Date;
  windowEnd: Date;
  weightKg: number;
  vehicleId: string | null;
  driverId: string | null;
  status: "planned" | "assigned" | "in_progress" | "delivered";
  startedAt: Date | null;
  deliveredAt: Date | null;
  podPhoto: boolean;
  plannedAt: Date | null; // planned arrival; a vehicle's route is its stops in this order
  pickupId: string | null; // null = the branch depot
  customerRef: string | null;
  recipientPhone: string | null;
  confirmedAt: Date | null; // the driver got it in the morning plan
};

// The customer's own reference (purchase order) and a recipient's mobile.
const refFor = (h: number) => `PO-${10000 + (h % 90000)}`;
const phoneFor = (h: number) => `05${String(10000000 + (h % 89999999)).padStart(8, "0")}`;

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Each vehicle gets a route of 2–6 stops: nearest-next from its depot,
// leaving between 06:00 and 08:00. The customer windows (2–3 h) are set
// around the planned arrival, so the morning plan is feasible by design.
// The orders that came in after the plan were entered by the branch's
// dispatcher: their history starts with "created", not "in the morning plan".
export function queueEvents(trips: { id: string; vehicleId: string | null; ownerUserId: string | null; windowStart: Date }[], now: Date) {
  return trips
    .filter((t) => !t.vehicleId)
    .map((t, i) => ({
      id: `se-${t.id}`,
      tripId: t.id,
      at: new Date(now.getTime() - (40 - i * 5) * 60_000),
      kind: "created",
      data: {},
      userId: t.ownerUserId,
      driverId: null,
    }));
}

export function buildDayPlan(vehicles: PlanVehicle[], now: Date): PlannedTrip[] {
  const day = riyadhDayStart(now);
  const key = riyadhDayKey(now);
  const H = 3_600_000;
  const at = (h: number) => new Date(day.getTime() + h * H);
  const trips: PlannedTrip[] = [];
  let n = 0;

  for (const v of vehicles.filter((x) => x.runsTrips && x.driverId)) {
    const depot = DEPOTS[v.branchId];
    const dests = DESTINATIONS[v.branchId];
    const hv = hash(`${key}:${v.id}`);
    const count = 2 + (hv % 5);
    // Pick the places, then order them nearest-next from the depot.
    const picked = Array.from({ length: count }, (_, i) => dests[hash(`${key}:${v.id}:${i}`) % dests.length]);
    const ordered: typeof picked = [];
    let here: { lat: number; lng: number } = depot;
    while (picked.length) {
      picked.sort((a, b) => roadKm(here, a) - roadKm(here, b));
      const nextStop = picked.shift()!;
      ordered.push(nextStop);
      here = nextStop;
    }
    const leave = at(6 + (hv % 3));
    const open = { windowStart: at(0), windowEnd: at(24) };
    const { etas } = timeRoute(depot, leave, ordered.map((p, i) => ({ ...p, id: String(i), ...open })));
    const share = 0.85 / count;
    let prevDepart = leave;
    let underway = false;
    ordered.forEach((place, i) => {
      const h = hash(`${key}:${v.id}:${i}:w`);
      const eta = etas[i];
      const startH = Math.floor((eta.arrive.getTime() - day.getTime()) / H) - (h % 2);
      const windowStart = at(startH);
      const windowEnd = at(startH + 2 + (h % 2));
      const [customerAr, customerEn] = CUSTOMERS[h % CUSTOMERS.length];
      const status = eta.depart <= now ? "delivered" : !underway && prevDepart <= now ? "in_progress" : "assigned";
      if (status === "in_progress") underway = true;
      trips.push({
        id: `t-${key}-${String(++n).padStart(3, "0")}`,
        branchId: v.branchId,
        customerAr,
        customerEn,
        destinationId: place.id,
        windowStart,
        windowEnd,
        weightKg: Math.round((v.capacityKg * share * (0.6 + (h % 40) / 100)) / 10) * 10,
        vehicleId: v.id,
        driverId: v.driverId,
        status,
        startedAt: status === "assigned" ? null : prevDepart,
        deliveredAt: status === "delivered" ? new Date(eta.arrive.getTime() + (SERVICE_MIN - 10) * 60_000) : null,
        podPhoto: status === "delivered",
        plannedAt: eta.arrive,
        pickupId: null,
        customerRef: refFor(h),
        recipientPhone: phoneFor(h),
        confirmedAt: at(5),
      });
      prevDepart = eta.depart;
    });
  }

  // A few orders that came in after the plan was made: the dispatcher's queue.
  // Their windows sit a little ahead of now, so there is always time to place them.
  const nowH = Math.floor((now.getTime() - day.getTime()) / H);
  const branches = ["ruh", "ruh", "ruh", "jed", "jed", "dmm"];
  branches.forEach((b, i) => {
    const h = hash(`${key}:queue:${i}`);
    const startH = Math.min(20, Math.max(9, nowH + 1 + (i % 3)));
    const dests = DESTINATIONS[b];
    const [customerAr, customerEn] = CUSTOMERS[h % CUSTOMERS.length];
    trips.push({
      id: `t-${key}-q${i + 1}`,
      branchId: b,
      customerAr,
      customerEn,
      destinationId: dests[h % dests.length].id,
      windowStart: at(startH),
      windowEnd: at(startH + 3),
      weightKg: 300 + (h % 12) * 100,
      vehicleId: null,
      driverId: null,
      status: "planned",
      startedAt: null,
      deliveredAt: null,
      podPhoto: false,
      plannedAt: null,
      // One order is collected from a customer site, not the depot.
      pickupId: i === 1 ? dests[(h + 3) % dests.length].id : null,
      customerRef: i % 2 === 0 ? refFor(h) : null,
      recipientPhone: phoneFor(h),
      confirmedAt: null,
    });
  });
  return trips;
}
