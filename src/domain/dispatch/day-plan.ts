// Builds one working day of trips for the demo company. Called by the seed
// and again whenever a new day starts, so the dispatch board is never stale.
import { DESTINATIONS } from "@/simulator/places";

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

// Four delivery windows (Riyadh time): 06–09, 09–12, 12–15, 15–18.
export const WINDOWS_H: [number, number][] = [
  [6, 9],
  [9, 12],
  [12, 15],
  [15, 18],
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
};

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function buildDayPlan(vehicles: PlanVehicle[], now: Date): PlannedTrip[] {
  const day = riyadhDayStart(now);
  const key = riyadhDayKey(now);
  const at = (h: number) => new Date(day.getTime() + h * 3_600_000);
  const trips: PlannedTrip[] = [];
  let n = 0;

  const statusFor = (start: Date, end: Date) =>
    end <= now ? "delivered" : start <= now ? "in_progress" : "assigned";

  for (const v of vehicles.filter((x) => x.runsTrips && x.driverId)) {
    const dests = DESTINATIONS[v.branchId];
    WINDOWS_H.forEach(([s, e], w) => {
      const h = hash(`${key}:${v.id}:${w}`);
      const [customerAr, customerEn] = CUSTOMERS[h % CUSTOMERS.length];
      const start = at(s);
      const end = at(e);
      const status = statusFor(start, end);
      trips.push({
        id: `t-${key}-${String(++n).padStart(3, "0")}`,
        branchId: v.branchId,
        customerAr,
        customerEn,
        destinationId: dests[h % dests.length].id,
        windowStart: start,
        windowEnd: end,
        weightKg: Math.round((v.capacityKg * (0.4 + (h % 50) / 100)) / 10) * 10,
        vehicleId: v.id,
        driverId: v.driverId,
        status,
        startedAt: status === "assigned" ? null : new Date(start.getTime() + 20 * 60_000),
        deliveredAt: status === "delivered" ? new Date(end.getTime() - 25 * 60_000) : null,
        podPhoto: status === "delivered",
      });
    });
  }

  // A few orders nobody has taken yet: the dispatcher's queue.
  const branches = ["ruh", "ruh", "ruh", "jed", "jed", "dmm"];
  branches.forEach((b, i) => {
    const h = hash(`${key}:queue:${i}`);
    const [s, e] = WINDOWS_H[2 + (i % 2)];
    const dests = DESTINATIONS[b];
    const [customerAr, customerEn] = CUSTOMERS[h % CUSTOMERS.length];
    trips.push({
      id: `t-${key}-q${i + 1}`,
      branchId: b,
      customerAr,
      customerEn,
      destinationId: dests[h % dests.length].id,
      windowStart: at(s),
      windowEnd: at(e),
      weightKg: 800 + (h % 30) * 100,
      vehicleId: null,
      driverId: null,
      status: "planned",
      startedAt: null,
      deliveredAt: null,
      podPhoto: false,
    });
  });
  return trips;
}
