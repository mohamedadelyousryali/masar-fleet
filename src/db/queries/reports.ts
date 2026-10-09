import "server-only";
import { and, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { buildFleetReport } from "@/domain/reports/fleet-report";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";

const DAY = 86_400_000;

// Loads just the rows the period needs, then hands them to the pure report
// builder (domain/reports/fleet-report.ts), where every formula lives.
export async function getFleetReport(opts: { from: Date; to: Date; branchId?: string | null }, now = new Date()) {
  const { from, to } = opts;
  const [branches, allVehicles, fuel, workOrders, incidents, trips, docs] = await Promise.all([
    db.select().from(s.branches),
    db.select().from(s.vehicles).orderBy(s.vehicles.id),
    // A little before the period, so the first fill-up's distance can be measured.
    db
      .select({
        vehicleId: s.fuelTransactions.vehicleId,
        at: s.fuelTransactions.at,
        liters: s.fuelTransactions.liters,
        amountSar: s.fuelTransactions.amountSar,
        odometerKm: s.fuelTransactions.odometerKm,
      })
      .from(s.fuelTransactions)
      .where(and(gte(s.fuelTransactions.at, new Date(from.getTime() - 10 * DAY)), lt(s.fuelTransactions.at, to))),
    db
      .select({
        vehicleId: s.workOrders.vehicleId,
        titleAr: s.workOrders.titleAr,
        titleEn: s.workOrders.titleEn,
        kind: s.workOrders.kind,
        serviceKeys: s.workOrders.serviceKeys,
        status: s.workOrders.status,
        startedAt: s.workOrders.startedAt,
        completedAt: s.workOrders.completedAt,
        closedAt: s.workOrders.closedAt,
        costSar: s.workOrders.costSar,
      })
      .from(s.workOrders),
    db
      .select({
        vehicleId: s.incidents.vehicleId,
        primaryType: s.incidents.primaryType,
        openedAt: s.incidents.openedAt,
        resolvedAt: s.incidents.closedAt, // closed = resolved; age counts from the first alert
      })
      .from(s.incidents)
      .where(and(gte(s.incidents.openedAt, from), lt(s.incidents.openedAt, to))),
    db
      .select({
        vehicleId: s.trips.vehicleId,
        status: s.trips.status,
        windowStart: s.trips.windowStart,
        windowEnd: s.trips.windowEnd,
        deliveredAt: s.trips.deliveredAt,
      })
      .from(s.trips)
      .where(
        and(
          gte(s.trips.windowStart, from),
          lt(s.trips.windowStart, to),
          inArray(s.trips.status, ["delivered", "failed", "in_progress"])
        )
      ),
    db
      .select({ vehicleId: s.documents.vehicleId, expiresAt: s.documents.expiresAt })
      .from(s.documents)
      .where(and(isNotNull(s.documents.vehicleId), inArray(s.documents.type, CRITICAL_VEHICLE_DOCS), lt(s.documents.expiresAt, now))),
  ]);

  // A blocked vehicle has been down since its oldest expired critical document.
  const expiredSince = new Map<string, Date>();
  for (const d of docs) {
    const prev = expiredSince.get(d.vehicleId!);
    if (!prev || d.expiresAt < prev) expiredSince.set(d.vehicleId!, d.expiresAt);
  }

  const vehicles = opts.branchId ? allVehicles.filter((v) => v.branchId === opts.branchId) : allVehicles;
  const report = buildFleetReport({
    from,
    to,
    now,
    vehicles: vehicles.map((v) => ({ ...v, blockedSince: expiredSince.get(v.id) ?? null })),
    fuel,
    workOrders,
    incidents,
    trips,
  });
  return { report, vehicles, branches };
}

// The data we have starts 12 weeks back (seed history); earlier dates show empty.
export async function earliestDataDate() {
  const [row] = await db.select({ at: s.fuelTransactions.at }).from(s.fuelTransactions).orderBy(s.fuelTransactions.at).limit(1);
  return row?.at ?? null;
}
