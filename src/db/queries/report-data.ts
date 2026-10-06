import "server-only";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import type { DimValue, ReportData, ReportRow, SourceKey } from "@/domain/reports/builder";
import { serviceOfTitle } from "@/domain/maintenance/preventive";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";

const DAY = 86_400_000;
const RIYADH = 3 * 3_600_000;
const NONE = "__none";

export type ReportScope = { from: Date; to: Date; branchId?: string | null };

// Turns one source into flat, labelled rows for the report engine
// (domain/reports/builder.ts). Every row carries all its dimensions, so
// the engine can group, split and filter without going back to the DB.
export async function loadReportData(
  source: SourceKey,
  scope: ReportScope,
  locale: Locale,
  t: Dictionary,
  rb: ReportBuilderDictionary,
  now = new Date(),
): Promise<ReportData> {
  const { from, to, branchId } = scope;
  const [branches, vehicles, drivers] = await Promise.all([
    db.select().from(s.branches),
    db.select().from(s.vehicles),
    db.select({ id: s.drivers.id, nameAr: s.drivers.nameAr, nameEn: s.drivers.nameEn }).from(s.drivers),
  ]);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const none: DimValue = { k: NONE, l: rb.values.none };
  const branchById = new Map(branches.map((b) => [b.id, { k: b.id, l: name(b) }]));
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const driverById = new Map(drivers.map((d) => [d.id, { k: d.id, l: name(d) }]));
  const enumDim = <K extends string>(labels: Record<K, string>, key: K): DimValue => ({
    k: key,
    l: labels[key] ?? key,
    o: Object.keys(labels).indexOf(key),
  });

  // Weeks run from the period start, like the Fleet tab; months are
  // Riyadh calendar months.
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", { ...o, calendar: "gregory", timeZone: "Asia/Riyadh" });
  const weekLabel = fmt({ day: "numeric", month: "short" });
  const monthLabel = fmt({ month: "short", year: "numeric" });
  const dayKey = (ms: number) => new Date(ms + RIYADH).toISOString().slice(0, 10);
  const week: DimValue[] = [];
  for (let ms = from.getTime(); ms < to.getTime(); ms += 7 * DAY) week.push({ k: dayKey(ms), l: weekLabel.format(new Date(ms)) });
  const month: DimValue[] = [];
  for (let ms = from.getTime(); ms < to.getTime(); ms += DAY) {
    const k = dayKey(ms).slice(0, 7);
    if (month.at(-1)?.k !== k) month.push({ k, l: monthLabel.format(new Date(ms)) });
  }
  const time = (d: Date) => {
    const ms = d.getTime();
    return { week: week[Math.floor((ms - from.getTime()) / (7 * DAY))], month: month.find((m) => m.k === dayKey(ms).slice(0, 7))! };
  };

  const inBranch = (vehicleId: string | null) => !branchId || vehicleById.get(vehicleId ?? "")?.branchId === branchId;
  const vehicleDims = (vehicleId: string | null) => {
    const v = vehicleId ? vehicleById.get(vehicleId) : undefined;
    if (!v) return { vehicle: none, vehicleType: none, branch: none };
    return {
      vehicle: { k: v.id, l: `${v.plateNumber} ${v.plateLetters}` },
      vehicleType: enumDim(t.vehicleType, v.type),
      branch: branchById.get(v.branchId) ?? none,
    };
  };
  const driver = (id: string | null) => (id ? (driverById.get(id) ?? none) : none);
  const rows: ReportRow[] = [];

  if (source === "fuel") {
    // From a little before the period, so the first fill-up has a distance.
    const fills = await db
      .select()
      .from(s.fuelTransactions)
      .where(and(gte(s.fuelTransactions.at, new Date(from.getTime() - 10 * DAY)), lt(s.fuelTransactions.at, to)))
      .orderBy(asc(s.fuelTransactions.at));
    const lastOdo = new Map<string, number>();
    for (const f of fills) {
      const prev = lastOdo.get(f.vehicleId);
      lastOdo.set(f.vehicleId, f.odometerKm);
      if (f.at < from || !inBranch(f.vehicleId)) continue;
      const km = prev != null && f.odometerKm > prev ? f.odometerKm - prev : null;
      const vd = vehicleDims(f.vehicleId);
      rows.push({
        d: { ...vd, driver: driver(f.driverId), station: { k: f.stationNameEn, l: locale === "ar" ? f.stationNameAr : f.stationNameEn }, ...time(f.at) },
        v: { liters: f.liters, sar: f.amountSar, km, litersKm: km == null ? null : f.liters },
      });
    }
  }

  if (source === "checks") {
    const checks = await db
      .select({ c: s.fuelInvestigations, openedAt: s.incidents.openedAt })
      .from(s.fuelInvestigations)
      .innerJoin(s.incidents, eq(s.incidents.id, s.fuelInvestigations.incidentId))
      .where(and(gte(s.incidents.openedAt, from), lt(s.incidents.openedAt, to)));
    const verdicts = Object.keys(t.verdict);
    for (const { c, openedAt } of checks) {
      if (!inBranch(c.vehicleId)) continue;
      const { vehicle, branch } = vehicleDims(c.vehicleId);
      const verdict: DimValue = c.verdict ? enumDim(t.verdict, c.verdict) : { k: "waiting", l: rb.values.waiting, o: verdicts.length };
      rows.push({
        d: { verdict, vehicle, branch, driver: driver(c.driverId), ...time(openedAt) },
        v: { fraud: c.verdict === "fraud" ? 1 : 0, waiting: c.verdict ? 0 : 1 },
      });
    }
  }

  if (source === "work_orders") {
    const [orders, workshops] = await Promise.all([
      db.select().from(s.workOrders).where(and(gte(s.workOrders.createdAt, from), lt(s.workOrders.createdAt, to))),
      db.select().from(s.workshops),
    ]);
    const workshopById = new Map(workshops.map((w) => [w.id, { k: w.id, l: name(w) }]));
    for (const wo of orders) {
      if (!inBranch(wo.vehicleId)) continue;
      const scheduled = serviceOfTitle(wo.titleAr, wo.titleEn) != null;
      const end = wo.completedAt ?? wo.closedAt ?? now;
      rows.push({
        d: {
          ...vehicleDims(wo.vehicleId),
          workshop: wo.workshopId ? (workshopById.get(wo.workshopId) ?? none) : none,
          status: enumDim(t.woStatus, wo.status),
          kind: scheduled ? { k: "scheduled", l: rb.values.scheduled, o: 0 } : { k: "unplanned", l: rb.values.unplanned, o: 1 },
          ...time(wo.createdAt),
        },
        v: {
          completed: wo.status === "completed" || wo.status === "closed" ? 1 : 0,
          cost: wo.costSar,
          downtimeH: wo.startedAt && wo.status !== "cancelled" ? Math.max(0, end.getTime() - wo.startedAt.getTime()) / 3_600_000 : 0,
        },
      });
    }
  }

  if (source === "shipments") {
    const trips = await db
      .select()
      .from(s.trips)
      .where(and(gte(s.trips.windowStart, from), lt(s.trips.windowStart, to), branchId ? eq(s.trips.branchId, branchId) : undefined));
    for (const tr of trips) {
      const { vehicle } = vehicleDims(tr.vehicleId);
      const onTime =
        tr.status === "delivered" ? (tr.deliveredAt && tr.deliveredAt <= tr.windowEnd ? 100 : 0) : tr.status === "failed" ? 0 : null;
      rows.push({
        d: {
          customer: { k: tr.customerEn, l: locale === "ar" ? tr.customerAr : tr.customerEn },
          branch: branchById.get(tr.branchId) ?? none,
          driver: driver(tr.driverId),
          vehicle,
          status: enumDim(t.tripStatus, tr.status),
          ...time(tr.windowStart),
        },
        v: { delivered: tr.status === "delivered" ? 1 : 0, failed: tr.status === "failed" ? 1 : 0, onTime, weightT: tr.weightKg / 1000 },
      });
    }
  }

  if (source === "incidents") {
    const incidents = await db.select().from(s.incidents).where(and(gte(s.incidents.openedAt, from), lt(s.incidents.openedAt, to)));
    const kinds = Object.keys(rb.values.closeKind);
    for (const i of incidents) {
      if (!inBranch(i.vehicleId)) continue;
      const { vehicle, branch } = vehicleDims(i.vehicleId);
      const outcome: DimValue =
        i.status === "closed" && i.closeKind
          ? enumDim(rb.values.closeKind, i.closeKind)
          : { k: "open", l: rb.values.open, o: kinds.length };
      rows.push({
        d: { type: enumDim(t.alertType, i.primaryType), severity: enumDim(t.severity, i.severity), outcome, branch, vehicle, ...time(i.openedAt) },
        v: {
          mttr: i.closedAt ? (i.closedAt.getTime() - i.openedAt.getTime()) / 60_000 : null,
          slaMet: i.escalationLevel === 0 ? 100 : 0,
          escalated: i.escalationLevel > 0 ? 1 : 0,
        },
      });
    }
  }

  return { rows, buckets: { week, month } };
}
