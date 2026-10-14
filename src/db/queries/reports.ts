import "server-only";
import { and, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { buildFleetReport } from "@/domain/reports/fleet-report";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { buildWorkshopReport } from "@/domain/reports/workshop-report";

const DAY = 86_400_000;

// Loads just the rows the period needs, then hands them to the pure report
// builder (domain/reports/fleet-report.ts), where every formula lives.
export async function getFleetReport(
  opts: { from: Date; to: Date; branchId?: string | null; perBranch?: boolean },
  now = new Date()
) {
  const { from, to } = opts;
  const [branches, allVehicles, fuel, workOrders, incidents, trips, docs, renewalRows] = await Promise.all([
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
    db
      .select({
        at: s.documentRenewals.at,
        costSar: s.documentRenewals.costSar,
        vehicleId: s.documents.vehicleId,
        driverBranchId: s.drivers.branchId,
      })
      .from(s.documentRenewals)
      .innerJoin(s.documents, eq(s.documents.id, s.documentRenewals.documentId))
      .leftJoin(s.drivers, eq(s.drivers.id, s.documents.driverId))
      .where(and(gte(s.documentRenewals.at, from), lt(s.documentRenewals.at, to))),
  ]);
  const renewals = renewalRows.map((r) => ({ at: r.at, costSar: r.costSar, vehicleId: r.vehicleId, branchId: r.driverBranchId }));

  // A blocked vehicle has been down since its oldest expired critical document.
  const expiredSince = new Map<string, Date>();
  for (const d of docs) {
    const prev = expiredSince.get(d.vehicleId!);
    if (!prev || d.expiresAt < prev) expiredSince.set(d.vehicleId!, d.expiresAt);
  }

  const build = (vs: typeof allVehicles) =>
    buildFleetReport({
      from,
      to,
      now,
      vehicles: vs.map((v) => ({ ...v, blockedSince: expiredSince.get(v.id) ?? null })),
      fuel,
      workOrders,
      incidents,
      trips,
      renewals,
    });
  const vehicles = opts.branchId ? allVehicles.filter((v) => v.branchId === opts.branchId) : allVehicles;
  const report = build(vehicles);
  // The same rows, one report per branch (the overview compares branches).
  const byBranch = opts.perBranch
    ? branches.map((b) => ({ branch: b, report: build(allVehicles.filter((v) => v.branchId === b.id)) }))
    : [];
  return { report, vehicles, branches, byBranch };
}

// Workshops tab: every work order (comebacks can follow the period), the
// math in domain/reports/workshop-report.ts. A branch narrows by vehicle.
export async function getWorkshopReport(opts: { from: Date; to: Date; branchId?: string | null }) {
  const [workshops, vehicles, rows] = await Promise.all([
    db.select({ id: s.workshops.id, nameAr: s.workshops.nameAr, nameEn: s.workshops.nameEn }).from(s.workshops),
    db
      .select({ id: s.vehicles.id, branchId: s.vehicles.branchId, plateLetters: s.vehicles.plateLetters, plateNumber: s.vehicles.plateNumber })
      .from(s.vehicles),
    db
      .select({
        id: s.workOrders.id,
        number: s.workOrders.number,
        vehicleId: s.workOrders.vehicleId,
        workshopId: s.workOrders.workshopId,
        status: s.workOrders.status,
        kind: s.workOrders.kind,
        serviceKeys: s.workOrders.serviceKeys,
        system: s.workOrders.system,
        titleAr: s.workOrders.titleAr,
        titleEn: s.workOrders.titleEn,
        createdAt: s.workOrders.createdAt,
        startedAt: s.workOrders.startedAt,
        quotedAt: s.workOrders.quotedAt,
        approvalAt: s.workOrders.approvalAt,
        repairStartedAt: s.workOrders.repairStartedAt,
        completedAt: s.workOrders.completedAt,
        closedAt: s.workOrders.closedAt,
        etaAt: s.workOrders.etaAt,
        costSar: s.workOrders.costSar,
        quotePartsSar: s.workOrders.quotePartsSar,
        quoteLaborSar: s.workOrders.quoteLaborSar,
        invoiceNo: s.workOrders.invoiceNo,
      })
      .from(s.workOrders),
  ]);
  const branchOf = new Map(vehicles.map((v) => [v.id, v.branchId]));
  const orders = opts.branchId ? rows.filter((o) => branchOf.get(o.vehicleId) === opts.branchId) : rows;
  const report = buildWorkshopReport({ from: opts.from, to: opts.to, orders, allOrders: rows });
  return { report, workshops, vehicles };
}

// The data we have starts 12 weeks back (seed history); earlier dates show empty.
export async function earliestDataDate() {
  const [row] = await db.select({ at: s.fuelTransactions.at }).from(s.fuelTransactions).orderBy(s.fuelTransactions.at).limit(1);
  return row?.at ?? null;
}
