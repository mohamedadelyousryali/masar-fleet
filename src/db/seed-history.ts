// Twelve weeks of history for the demo company (P6: reports, preventive
// maintenance, driver scores). Pure and deterministic like seed-data.ts, and
// built ON TOP of it: it reads the base seed and only adds older rows, so
// everything the base seed makes (today's trips, the hero truck, the last
// 14 days of fuel, last week's incidents) stays exactly the same.
//
// The story it tells (simulated, and labeled as such in the app): Masar went
// live about 12 weeks ago. Since then fuel waste has dropped as anomalies
// get caught, fewer vehicles break down, incidents get resolved faster and
// more deliveries arrive on time. Reports should be able to show that.
import type * as s from "./schema";
import { HISTORY_OUTCOME, closedEventData, type buildSeed } from "./seed-data";
import { consumptionL100, TYPE_BASELINE_L100 } from "../domain/fuel/anomaly";
import { riyadhDayKey, riyadhDayStart } from "../domain/dispatch/day-plan";

// Typical customer delivery windows in past days (Riyadh time).
const WINDOWS_H: [number, number][] = [
  [6, 9],
  [9, 12],
  [12, 15],
  [15, 18],
];
import { ALERT_DEFAULTS, SLA_MINUTES } from "../domain/incident/routing";
import { SERVICES } from "../domain/maintenance/preventive";
import { DESTINATIONS } from "../simulator/places";

export const HISTORY_DAYS = 84; // 12 weeks
const DAY = 86_400_000;
const HOUR = 3_600_000;
const MIN = 60_000;

// Own random stream, so adding history never shifts the base seed's numbers.
let seed = 6_060_606;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min: number, max: number) => min + rand() * (max - min);
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
function pickWeighted<T>(items: T[], weight: (x: T) => number) {
  const total = items.reduce((a, x) => a + weight(x), 0);
  let r = rand() * total;
  for (const x of items) {
    r -= weight(x);
    if (r <= 0) return x;
  }
  return items[items.length - 1];
}

const DAILY_KM: Record<string, number> = { heavy_truck: 260, light_truck: 180, van: 150, pickup: 160 };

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

// Unplanned repairs: [titleAr, titleEn, cost range SAR for a light vehicle, hours in the workshop]
const REPAIRS: [string, string, [number, number], [number, number]][] = [
  ["تغيير فحمات الفرامل", "Replace brake pads", [650, 1200], [4, 10]],
  ["إصلاح ضاغط المكيف", "Repair AC compressor", [1800, 3500], [10, 30]],
  ["تغيير إطار بعد انفجار", "Replace tire after blowout", [700, 1400], [3, 8]],
  ["إصلاح تسريب سائل التبريد", "Fix coolant leak", [900, 2200], [8, 24]],
  ["تغيير الدينامو", "Replace alternator", [1500, 2800], [6, 20]],
  ["تنظيف وإصلاح البخاخات", "Clean and repair fuel injectors", [1600, 3800], [12, 40]],
  ["تغيير البطارية", "Replace battery", [450, 900], [1, 4]],
  ["إصلاح نظام التعليق", "Repair suspension", [2200, 5200], [16, 60]],
];
const TYPE_COST: Record<string, number> = { heavy_truck: 2.4, light_truck: 1.3, van: 1, pickup: 1 };

// Preventive service cost range (SAR) for a light vehicle.
const SERVICE_COST: Record<string, [number, number]> = {
  oil: [320, 520],
  tires: [220, 380],
  brakes: [450, 850],
  cooling: [380, 640],
};

type Base = ReturnType<typeof buildSeed>;

export function buildHistory(base: Base, now: Date = new Date()) {
  seed = 6_060_606;
  const t0 = now.getTime();
  // 0 = twelve weeks ago (before Masar), 1 = today.
  const progress = (ms: number) => Math.min(1, Math.max(0, 1 - (t0 - ms) / (HISTORY_DAYS * DAY)));
  const driverOf = new Map(base.driverAssignments.map((a) => [a.vehicleId, a.driverId]));
  const driverById = new Map(base.drivers.map((d) => [d.id, d]));

  // ---------- fuel: extend each vehicle's 14 days back to 12 weeks ----------
  const fuel: s.FuelTransaction[] = [];
  let f = 1;
  for (const v of base.vehicles) {
    const fills = base.fuelTransactions.filter((x) => x.vehicleId === v.id).sort((a, b) => a.at.getTime() - b.at.getTime());
    if (!fills.length) continue;
    const baseline = consumptionL100(fills) ?? TYPE_BASELINE_L100[v.type];
    const first = fills[0];
    const price = first.amountSar / first.liters;
    // The oldest base fill-up paid for the km driven before it.
    let km = Math.round((first.liters * 100) / baseline);
    let at = first.at.getTime() - (km / DAILY_KM[v.type]) * DAY;
    let odo = first.odometerKm - km;
    const older: s.FuelTransaction[] = [];
    // A week more than the reports window, so the first week's distance is measurable.
    while (at > t0 - (HISTORY_DAYS + 7) * DAY) {
      const gapDays = 1 + rand();
      km = Math.round(DAILY_KM[v.type] * gapDays * (0.85 + rand() * 0.3));
      // Waste shrinks over time: ~10% above baseline before Masar, ~0% now.
      const waste = 1 + 0.1 * (1 - progress(at));
      const liters = Math.min(Math.round((km * baseline * waste * (0.96 + rand() * 0.08)) / 100), v.tankLiters - 5);
      const station = pick(fills);
      older.push({
        id: `fh-${String(f++).padStart(5, "0")}`,
        vehicleId: v.id,
        cardRef: null, // the seed predates card imports
        driverId: first.driverId,
        at: new Date(Math.round(at)),
        liters,
        amountSar: +(liters * price).toFixed(2),
        stationNameAr: station.stationNameAr,
        stationNameEn: station.stationNameEn,
        stationLat: station.stationLat,
        stationLng: station.stationLng,
        vehicleLat: station.stationLat + (rand() - 0.5) * 0.0008,
        vehicleLng: station.stationLng + (rand() - 0.5) * 0.0008,
        odometerKm: odo,
        source: "card",
        fuelType: first.fuelType,
        vatSar: +((liters * price * 15) / 115).toFixed(2),
        hasReceipt: false,
      });
      at -= gapDays * DAY;
      odo -= km;
    }
    older.reverse();
    fuel.push(...older);
  }

  // ---------- work orders: scheduled services + unplanned repairs ----------
  type WO = typeof s.workOrders.$inferInsert;
  const workOrders: Omit<WO, "number">[] = [];
  let w = 1;
  const workshopFor = (branchId: string) => `ws-${branchId}-1`; // the branch's own depot workshop
  const addWorkOrder = (
    v: s.Vehicle,
    title: [string, string],
    doneAt: number,
    hours: number,
    cost: number,
    external = false
  ) => {
    const startedAt = doneAt - hours * HOUR;
    const n = w++;
    workOrders.push({
      id: `wo-h${String(n).padStart(4, "0")}`,
      vehicleId: v.id,
      workshopId: external && v.branchId !== "dmm" ? `ws-${v.branchId}-2` : workshopFor(v.branchId),
      titleAr: title[0],
      titleEn: title[1],
      status: "closed",
      incidentId: null,
      createdAt: new Date(startedAt - between(2, 30) * HOUR),
      startedAt: new Date(startedAt),
      completedAt: new Date(doneAt),
      closedAt: new Date(doneAt + between(0.5, 3) * HOUR),
      costSar: Math.round(cost / 5) * 5,
      // Final cost split: parts carry most of a repair bill.
      partsSar: Math.round((cost * 0.65) / 5) * 5,
      laborSar: Math.round(cost / 5) * 5 - Math.round((cost * 0.65) / 5) * 5,
      resolution: "fixed",
      // The cycle's own marks, fixed (no extra rand() so the rest of the
      // history stays the same): quoted in the first hour, repair started a
      // little later, an invoice number, and who handed over and collected.
      quotedAt: new Date(startedAt + Math.min(1, hours / 4) * HOUR),
      repairStartedAt: new Date(startedAt + Math.min(2, hours / 3) * HOUR),
      invoiceNo: `INV-${20000 + n}`,
      arrivedBy: "driver",
      collectedBy: n % 4 === 0 ? "office" : "driver",
      pickupOk: true,
    });
  };

  for (const v of base.vehicles) {
    const daily = DAILY_KM[v.type];
    for (const svc of SERVICES) {
      // Days one service cycle lasts: the km limit or the time limit, whichever comes first.
      const cycleDays = Math.min(svc.days, svc.km ? svc.km[v.type] / daily : Infinity);
      // Where each vehicle is in its cycle today: a few overdue, some due soon, most fine.
      const r = rand();
      const used = r < 0.06 ? between(1.02, 1.12) : r < 0.18 ? between(0.9, 0.98) : between(0.02, 0.85);
      let doneAt = t0 - used * cycleDays * DAY;
      const [lo, hi] = SERVICE_COST[svc.key];
      const cost = () => between(lo, hi) * TYPE_COST[v.type];
      addWorkOrder(v, [svc.titleAr, svc.titleEn], doneAt, between(2, 6), cost());
      // Earlier cycles that fall inside the 12 weeks.
      doneAt -= cycleDays * between(0.93, 1.02) * DAY;
      while (doneAt > t0 - HISTORY_DAYS * DAY) {
        addWorkOrder(v, [svc.titleAr, svc.titleEn], doneAt, between(2, 6), cost());
        doneAt -= cycleDays * between(0.93, 1.02) * DAY;
      }
    }
    // Unplanned repairs: about twice as common before Masar as now.
    if (v.status === "retired") continue;
    for (let d = HISTORY_DAYS; d >= 3; d--) {
      const day = t0 - d * DAY;
      const chance = 0.011 - 0.006 * progress(day);
      if (rand() >= chance) continue;
      const [ar, en, [clo, chi], [hlo, hhi]] = pick(REPAIRS);
      const hours = between(hlo, hhi) * (v.type === "heavy_truck" ? 1.5 : 1);
      const doneAt = day + between(9, 16) * HOUR + hours * HOUR;
      if (doneAt > t0 - 2 * HOUR) continue;
      addWorkOrder(v, [ar, en], doneAt, hours, between(clo, chi) * TYPE_COST[v.type], rand() < 0.4);
    }
  }
  workOrders.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  // WO-1001… for history; the live counter continues at WO-2001 (seed-data.ts).
  const numberedWorkOrders: WO[] = workOrders.map((x, i) => ({ ...x, number: 1001 + i }));
  if (numberedWorkOrders.length > 999) throw new Error("Too many history work orders for WO-1001…1999");

  // Hours each vehicle spent in the workshop, per Riyadh day (to keep trips off those days).
  const inWorkshop = (vehicleId: string, dayStart: number) =>
    workOrders
      .filter((x) => x.vehicleId === vehicleId)
      .reduce((h, x) => {
        const s0 = x.startedAt!.getTime();
        const s1 = x.closedAt!.getTime();
        return h + Math.max(0, Math.min(s1, dayStart + DAY) - Math.max(s0, dayStart)) / HOUR;
      }, 0);

  // ---------- trips: what each vehicle delivered, day by day ----------
  const trips: Omit<s.Trip, "number">[] = [];
  const today = riyadhDayStart(now).getTime();
  for (let d = HISTORY_DAYS; d >= 1; d--) {
    const dayStart = today - d * DAY;
    const key = riyadhDayKey(new Date(dayStart));
    // Friday is the weekend in Saudi Arabia: only a few urgent runs.
    const friday = new Date(dayStart + 3 * HOUR).getUTCDay() === 5;
    let n = 0;
    for (const v of base.vehicles) {
      const driverId = driverOf.get(v.id);
      if (!driverId || v.status === "out_of_service") continue;
      if (v.status === "blocked" && d <= 6) continue; // its papers expired recently
      if (v.status === "in_maintenance" && d <= 2) continue;
      if (inWorkshop(v.id, dayStart) >= 6) continue;
      const count = friday ? (rand() < 0.4 ? 1 : 0) : 1 + (rand() < 0.5 ? 1 : 0) + (rand() < 0.1 ? 1 : 0);
      const windows = [...WINDOWS_H].sort(() => rand() - 0.5).slice(0, count).sort((a, b) => a[0] - b[0]);
      const driver = driverById.get(driverId)!;
      for (const [h0, h1] of windows) {
        const windowStart = dayStart + h0 * HOUR;
        const windowEnd = dayStart + h1 * HOUR;
        // Better drivers are more often on time; everyone improves as dispatch gets smarter.
        const onTimeChance = Math.min(0.99, Math.max(0.6, 0.85 + 0.08 * progress(windowStart) + (driver.score - 78) / 250));
        const failed = rand() < 0.015;
        const onTime = rand() < onTimeChance;
        const [customerAr, customerEn] = pick(CUSTOMERS);
        trips.push({
          id: `th-${key}-${String(++n).padStart(3, "0")}`,
          branchId: v.branchId,
          customerAr,
          customerEn,
          destinationId: pick(DESTINATIONS[v.branchId]).id,
          windowStart: new Date(windowStart),
          windowEnd: new Date(windowEnd),
          weightKg: Math.round((v.capacityKg * between(0.3, 0.9)) / 10) * 10,
          vehicleId: v.id,
          driverId,
          status: failed ? "failed" : "delivered",
          needsReassignment: false,
          previousVehicleId: null,
          incidentId: null,
          startedAt: new Date(windowStart + between(0, 30) * MIN),
          deliveredAt: failed ? null : new Date(windowEnd + (onTime ? -between(10, 100) : between(10, 120)) * MIN),
          podPhoto: !failed,
          plannedAt: new Date(windowStart + 60 * MIN),
          ownerUserId: null,
          pickupId: null,
          customerRef: null,
          cargo: null,
          recipientName: null,
          recipientPhone: null,
          addressNote: null,
          cancelReason: null,
          failReason: failed ? "customer_closed" : null,
          pickupPlannedAt: null,
          confirmedAt: new Date(windowStart - 60 * MIN),
        });
      }
    }
  }
  // SH numbers count up to today's plan (which starts at SH-5001).
  if (trips.length >= 5000) throw new Error("Too many history trips for TR numbers below 5001");
  const numberedTrips: s.Trip[] = trips.map((x, i) => ({ ...x, number: 5001 - trips.length + i }));

  // ---------- incidents: 11 weeks before last week (MTTR history) ----------
  const incidents: (typeof s.incidents.$inferInsert)[] = [];
  const incidentEvents: (typeof s.incidentEvents.$inferInsert)[] = [];
  const owners: Partial<Record<s.Role, string>> = {
    dispatcher: "u-dispatch",
    ops_manager: "u-ops",
    maintenance: "u-maint",
  };
  const TYPES: [s.AlertType, number, number][] = [
    // type, share, how long it usually takes to fix (× the week's typical MTTR)
    ["tracker_offline", 0.2, 1],
    ["fuel_anomaly", 0.18, 1.1],
    ["fault_code", 0.15, 1.9],
    ["driver_issue", 0.12, 1.5],
  ];
  const withDriver = base.vehicles.filter((v) => driverOf.has(v.id) && v.status !== "out_of_service");
  // Drivers with a weaker driving score idle more and waste more fuel.
  const behaviourWeight = (v: s.Vehicle) => (100 - (driverById.get(driverOf.get(v.id)!)?.score ?? 80)) ** 1.5 + 5;
  const raw: { openedAt: number; type: s.AlertType; minutes: number; vehicleId: string; severity: s.Severity }[] = [];
  for (let d = HISTORY_DAYS; d >= 8; d--) {
    const day = t0 - d * DAY;
    const k = progress(day);
    const expected = 2 - 0.9 * k;
    const count = Math.floor(expected) + (rand() < expected % 1 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const [type, , factor] = pickWeighted(TYPES, (x) => x[1]);
      const vehicle =
        type === "fuel_anomaly" || type === "driver_issue"
          ? pickWeighted(withDriver, behaviourWeight)
          : pick(withDriver);
      const typical = 290 - 180 * k; // minutes to resolve: ~5 h before Masar → under 2 h now
      // About a quarter of the driver-side problems were emergencies (SOS):
      // critical, to the Ops Manager. The rest follow the rules table.
      const emergency = type === "driver_issue" && rand() < 0.25;
      const severity: s.Severity = emergency ? "critical" : ALERT_DEFAULTS[type].severity;
      raw.push({
        openedAt: day + between(6, 20) * HOUR,
        type: emergency ? "sos" : type,
        minutes: Math.max(8, Math.round(typical * factor * between(0.6, 1.4))),
        vehicleId: vehicle.id,
        severity,
      });
    }
  }
  raw.sort((a, b) => a.openedAt - b.openedAt);
  raw.forEach((r, i) => {
    const id = `inc-p${String(i + 1).padStart(3, "0")}`;
    const role = ALERT_DEFAULTS[r.type].owner;
    const owner = owners[role] ?? null;
    const openedAt = new Date(r.openedAt);
    const ackAt = new Date(r.openedAt + Math.min(r.minutes - 1, between(2, 25 - 15 * progress(r.openedAt))) * MIN);
    const resolvedAt = new Date(r.openedAt + r.minutes * MIN);
    incidents.push({
      id,
      number: 101 + i, // INC-101…, older than the seeded INC-1001…
      vehicleId: r.vehicleId,
      primaryType: r.type,
      severity: r.severity,
      status: "closed",
      ownerRole: role,
      assigneeUserId: owner,
      openedAt,
      assignedAt: ackAt,
      closedAt: resolvedAt,
      ...HISTORY_OUTCOME[r.type],
      slaMinutes: SLA_MINUTES[r.severity],
      scripted: false,
    });
    incidentEvents.push(
      { id: `${id}-e1`, incidentId: id, at: openedAt, kind: "opened", data: { type: r.type } },
      { id: `${id}-e2`, incidentId: id, at: ackAt, kind: "assigned", actorUserId: owner, data: { to: owner, self: true } },
      { id: `${id}-e3`, incidentId: id, at: resolvedAt, kind: "closed", actorUserId: owner, data: closedEventData(r.type) }
    );
  });
  if (incidents.length > 899) throw new Error("Too many history incidents for INC-101…999");

  return {
    fuelTransactions: fuel,
    workOrders: numberedWorkOrders,
    trips: numberedTrips,
    incidents,
    incidentEvents,
  };
}

// Insert order respects foreign keys (all of these point at base-seed rows).
export const HISTORY_ORDER = ["fuelTransactions", "workOrders", "trips", "incidents", "incidentEvents"] as const;
