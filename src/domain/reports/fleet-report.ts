// Reports & analytics (Features.md §11). Pure math over rows the query layer
// loads; no database here, so every number on the reports page can be
// traced back to a formula in this file.
//
// Definitions (kept deliberately simple and explainable):
// - Distance: odometer difference between consecutive fill-ups, counted in
//   the period of the later fill-up.
// - Cost per km = (fuel spend + maintenance spend) ÷ distance.
// - Maintenance spend: work orders completed in the period (their cost).
// - Renewals: what renewing documents cost, on the day it was filed. Kept
//   apart from the running cost (fuel + maintenance) and from cost per km;
//   spending = all three.
//   Preventive = a scheduled-service work order (see preventive.ts); the rest is reactive.
// - MTTR: minutes from an incident opening to it being resolved, for incidents opened in the period.
// - On time: a finished trip delivered before its window closed. Failed trips count as late.
// - Each vehicle-day is "productive" if it ran a trip, "down" if it was out
//   of service, blocked (an expired critical document) or 6+ hours in the
//   workshop, otherwise "idle".
// - Utilization = productive ÷ (productive + idle): days it couldn't work
//   don't count against it. The down share is shown on its own.
// - The weekend (Friday) counts only when the vehicle worked: an empty
//   Friday is a day off, not an idle day.
import { isPreventive } from "../maintenance/faults";

const DAY = 86_400_000;
const DOWN_DAY_HOURS = 6;
const WEEKEND = new Set([5]); // Friday (Date#getUTCDay)

export type ReportVehicle = {
  id: string;
  type: string;
  branchId: string;
  status: string;
  // When a blocked vehicle's block began (its oldest expired critical document).
  blockedSince?: Date | null;
};
export type ReportFuel = { vehicleId: string; at: Date; liters: number; amountSar: number; odometerKm: number };
export type ReportWorkOrder = {
  vehicleId: string;
  kind?: string | null;
  serviceKeys?: string[] | null;
  titleAr: string;
  titleEn: string;
  status: string;
  startedAt: Date | null;
  completedAt: Date | null;
  closedAt: Date | null;
  costSar: number | null;
};
export type ReportIncident = { vehicleId: string; primaryType: string; openedAt: Date; resolvedAt: Date | null };
export type ReportTrip = {
  vehicleId: string | null;
  status: string;
  windowStart: Date;
  windowEnd: Date;
  deliveredAt: Date | null;
};

// A vehicle document counts to its vehicle; a driver's to the driver's branch.
export type ReportRenewal = { at: Date; costSar: number; vehicleId: string | null; branchId: string | null };

export type ReportInput = {
  from: Date;
  to: Date;
  now: Date;
  vehicles: ReportVehicle[];
  fuel: ReportFuel[]; // should include a few fills before `from`, to measure the first distance
  workOrders: ReportWorkOrder[];
  incidents: ReportIncident[];
  trips: ReportTrip[];
  renewals?: ReportRenewal[];
};

type Totals = {
  km: number;
  liters: number;
  fuelSar: number;
  preventiveSar: number;
  reactiveSar: number;
  renewalSar: number;
  downtimeH: number;
  anomalies: number;
  resolvedMinutes: number[];
  tripsDone: number;
  tripsOnTime: number;
  productive: number;
  idle: number;
  down: number;
};

const emptyTotals = (): Totals => ({
  km: 0,
  liters: 0,
  fuelSar: 0,
  preventiveSar: 0,
  reactiveSar: 0,
  renewalSar: 0,
  downtimeH: 0,
  anomalies: 0,
  resolvedMinutes: [],
  tripsDone: 0,
  tripsOnTime: 0,
  productive: 0,
  idle: 0,
  down: 0,
});

const round = (n: number, d = 0) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function summarize(t: Totals) {
  const maintSar = t.preventiveSar + t.reactiveSar;
  const days = t.productive + t.idle + t.down;
  return {
    km: Math.round(t.km),
    fuelSar: Math.round(t.fuelSar),
    preventiveSar: Math.round(t.preventiveSar),
    reactiveSar: Math.round(t.reactiveSar),
    maintSar: Math.round(maintSar),
    totalSar: Math.round(t.fuelSar + maintSar),
    renewalSar: Math.round(t.renewalSar),
    spendSar: Math.round(t.fuelSar + maintSar + t.renewalSar),
    costPerKm: t.km > 0 ? round((t.fuelSar + maintSar) / t.km, 2) : null,
    fuelPerKm: t.km > 0 ? round(t.fuelSar / t.km, 2) : null,
    maintPerKm: t.km > 0 ? round(maintSar / t.km, 2) : null,
    l100: t.km > 0 ? round((t.liters / t.km) * 100, 1) : null,
    downtimeH: round(t.downtimeH, 1),
    anomalies: t.anomalies,
    incidentsResolved: t.resolvedMinutes.length,
    mttrMinutes: t.resolvedMinutes.length ? Math.round(avg(t.resolvedMinutes)!) : null,
    tripsDone: t.tripsDone,
    onTimePct: t.tripsDone ? round((t.tripsOnTime / t.tripsDone) * 100, 1) : null,
    utilizationPct: t.productive + t.idle ? round((t.productive / (t.productive + t.idle)) * 100, 1) : null,
    productivePct: days ? round((t.productive / days) * 100, 1) : null,
    idlePct: days ? round((t.idle / days) * 100, 1) : null,
    downPct: days ? round((t.down / days) * 100, 1) : null,
    preventiveSharePct: maintSar > 0 ? round((t.preventiveSar / maintSar) * 100, 1) : null,
  };
}
export type ReportSummary = ReturnType<typeof summarize>;

const overlapMs = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));

export function buildFleetReport(input: ReportInput) {
  const from = input.from.getTime();
  const to = Math.min(input.to.getTime(), input.now.getTime());
  const vehicleIds = new Set(input.vehicles.map((v) => v.id));

  // Weekly buckets from the start of the period; the last one may be partial.
  const weekStarts: number[] = [];
  for (let t = from; t < to; t += 7 * DAY) weekStarts.push(t);
  const weekOf = (ms: number) => (ms < from || ms >= to ? -1 : Math.floor((ms - from) / (7 * DAY)));
  // Halves of the period, to answer "is it getting cheaper?"
  const mid = from + (to - from) / 2;
  const halfOf = (ms: number) => (ms < from || ms >= to ? -1 : ms < mid ? 0 : 1);

  const all = emptyTotals();
  const weeks = weekStarts.map(() => emptyTotals());
  const halves = [emptyTotals(), emptyTotals()];
  // Daily buckets, for the running cost on the overview.
  const dayCount = Math.ceil((to - from) / DAY);
  const days = Array.from({ length: Math.max(0, dayCount) }, () => emptyTotals());
  const perVehicle = new Map(input.vehicles.map((v) => [v.id, emptyTotals()]));

  // Add to the period, its week, its half and its vehicle in one go.
  const add = (ms: number, vehicleId: string, f: (t: Totals) => void) => {
    const w = weekOf(ms);
    if (w < 0) return;
    f(all);
    f(weeks[w]);
    f(halves[halfOf(ms)]);
    f(days[Math.floor((ms - from) / DAY)]);
    const v = perVehicle.get(vehicleId);
    if (v) f(v);
  };

  // ---- fuel + distance ----
  const fillsByVehicle = new Map<string, ReportFuel[]>();
  for (const f of input.fuel) {
    if (!vehicleIds.has(f.vehicleId)) continue;
    const list = fillsByVehicle.get(f.vehicleId) ?? [];
    list.push(f);
    fillsByVehicle.set(f.vehicleId, list);
  }
  for (const [vehicleId, fills] of fillsByVehicle) {
    fills.sort((a, b) => a.at.getTime() - b.at.getTime());
    fills.forEach((f, i) => {
      const ms = f.at.getTime();
      const prev = fills[i - 1];
      const km = prev ? f.odometerKm - prev.odometerKm : 0;
      add(ms, vehicleId, (t) => {
        t.fuelSar += f.amountSar;
        // Only count litres we can pair with a distance, so L/100km stays honest.
        if (km > 0 && km < 5000) {
          t.km += km;
          t.liters += f.liters;
        }
      });
    });
  }

  // ---- maintenance: spend + downtime ----
  const downByVehicleDay = new Map<string, number>(); // `${vehicleId}:${dayIndex}` → hours in workshop
  for (const wo of input.workOrders) {
    if (!vehicleIds.has(wo.vehicleId) || wo.status === "cancelled") continue;
    const doneAt = wo.completedAt ?? wo.closedAt;
    if (doneAt && wo.costSar) {
      const preventive = isPreventive(wo);
      add(doneAt.getTime(), wo.vehicleId, (t) => {
        if (preventive) t.preventiveSar += wo.costSar!;
        else t.reactiveSar += wo.costSar!;
      });
    }
    if (wo.startedAt) {
      const s = wo.startedAt.getTime();
      const e = (wo.closedAt ?? input.now).getTime();
      // Spread downtime over the weeks and days it covers.
      for (let d = Math.floor((Math.max(s, from) - from) / DAY); from + d * DAY < Math.min(e, to); d++) {
        const d0 = from + d * DAY;
        const ms = overlapMs(s, e, d0, Math.min(d0 + DAY, to));
        if (ms <= 0) continue;
        add(d0, wo.vehicleId, (t) => {
          t.downtimeH += ms / 3_600_000;
        });
        const key = `${wo.vehicleId}:${d}`;
        downByVehicleDay.set(key, (downByVehicleDay.get(key) ?? 0) + ms / 3_600_000);
      }
    }
  }

  // ---- document renewals ----
  const branchIds = new Set(input.vehicles.map((v) => v.branchId));
  for (const rn of input.renewals ?? []) {
    if (rn.vehicleId ? !vehicleIds.has(rn.vehicleId) : !rn.branchId || !branchIds.has(rn.branchId)) continue;
    add(rn.at.getTime(), rn.vehicleId ?? "", (t) => {
      t.renewalSar += rn.costSar;
    });
  }

  // ---- incidents: MTTR + fuel anomalies ----
  for (const inc of input.incidents) {
    if (!vehicleIds.has(inc.vehicleId)) continue;
    const ms = inc.openedAt.getTime();
    add(ms, inc.vehicleId, (t) => {
      if (inc.primaryType === "fuel_anomaly") t.anomalies += 1;
      if (inc.resolvedAt) t.resolvedMinutes.push((inc.resolvedAt.getTime() - ms) / 60_000);
    });
  }

  // ---- trips: on-time + which vehicle-days were productive ----
  const productiveDays = new Set<string>();
  for (const trip of input.trips) {
    if (!trip.vehicleId || !vehicleIds.has(trip.vehicleId)) continue;
    const ms = trip.windowStart.getTime();
    if (ms < from || ms >= to) continue;
    if (trip.status === "delivered" || trip.status === "failed" || trip.status === "in_progress") {
      productiveDays.add(`${trip.vehicleId}:${Math.floor((ms - from) / DAY)}`);
    }
    if (trip.status !== "delivered" && trip.status !== "failed") continue;
    const onTime = trip.status === "delivered" && !!trip.deliveredAt && trip.deliveredAt <= trip.windowEnd;
    add(ms, trip.vehicleId, (t) => {
      t.tripsDone += 1;
      if (onTime) t.tripsOnTime += 1;
    });
  }

  // ---- utilization, one vehicle-day at a time ----
  for (const v of input.vehicles) {
    if (v.status === "retired") continue;
    // Blocked with no known start (e.g. WASL silence): today only.
    const blockedFrom =
      v.status === "blocked" ? (v.blockedSince ?? new Date(input.now.getTime() - DAY)).getTime() : Infinity;
    for (let d = 0; d < dayCount; d++) {
      const key = `${v.id}:${d}`;
      // Midday of that day, so the weekday is right in any Gulf time zone.
      const weekend = WEEKEND.has(new Date(from + d * DAY + DAY / 2).getUTCDay());
      if (weekend && !productiveDays.has(key)) continue;
      const state =
        v.status === "out_of_service" ||
        from + (d + 1) * DAY > blockedFrom ||
        (downByVehicleDay.get(key) ?? 0) >= DOWN_DAY_HOURS
          ? "down"
          : productiveDays.has(key)
            ? "productive"
            : "idle";
      add(from + d * DAY, v.id, (t) => {
        t[state] += 1;
      });
    }
  }

  const summary = summarize(all);
  const first = summarize(halves[0]);
  const second = summarize(halves[1]);
  const change = (a: number | null, b: number | null) => (a && b !== null ? round(((b - a) / a) * 100, 1) : null);

  return {
    summary,
    // Second half vs first half of the period: negative cost change = cheaper.
    trend: {
      costPerKm: { first: first.costPerKm, second: second.costPerKm, changePct: change(first.costPerKm, second.costPerKm) },
      mttr: { first: first.mttrMinutes, second: second.mttrMinutes, changePct: change(first.mttrMinutes, second.mttrMinutes) },
      onTime: { first: first.onTimePct, second: second.onTimePct },
      utilization: { first: first.utilizationPct, second: second.utilizationPct },
    },
    weeks: weekStarts.map((start, i) => ({ start: new Date(start), ...summarize(weeks[i]) })),
    days: days.map((d, i) => ({
      start: new Date(from + i * DAY),
      fuelSar: Math.round(d.fuelSar),
      maintSar: Math.round(d.preventiveSar + d.reactiveSar),
      renewalSar: Math.round(d.renewalSar),
    })),
    vehicles: input.vehicles.map((v) => ({ vehicleId: v.id, ...summarize(perVehicle.get(v.id)!) })),
  };
}
export type FleetReport = ReturnType<typeof buildFleetReport>;
