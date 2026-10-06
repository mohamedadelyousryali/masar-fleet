import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";

// The vehicle profile's Fuel, Maintenance and Costs tabs
// (docs/ux/monitoring.md): a fixed 30-day window; other ranges are Reports'.
export const UPKEEP_DAYS = 30;

export async function vehicleUpkeep(vehicleId: string, now = new Date()) {
  const since = new Date(now.getTime() - UPKEEP_DAYS * 86_400_000);
  const [fills, workOrders, openIssues, drivers, workshops] = await Promise.all([
    db
      .select()
      .from(s.fuelTransactions)
      .where(and(eq(s.fuelTransactions.vehicleId, vehicleId), gte(s.fuelTransactions.at, since)))
      .orderBy(desc(s.fuelTransactions.at)),
    db.select().from(s.workOrders).where(eq(s.workOrders.vehicleId, vehicleId)).orderBy(desc(s.workOrders.createdAt)),
    db
      .select()
      .from(s.issues)
      .where(and(eq(s.issues.vehicleId, vehicleId), eq(s.issues.status, "open")))
      .orderBy(desc(s.issues.createdAt)),
    db.select({ id: s.drivers.id, nameAr: s.drivers.nameAr, nameEn: s.drivers.nameEn }).from(s.drivers),
    db.select({ id: s.workshops.id, nameAr: s.workshops.nameAr, nameEn: s.workshops.nameEn }).from(s.workshops),
  ]);
  const txIds = fills.map((f) => f.id);
  const checks = txIds.length
    ? await db
        .select({ incidentId: s.fuelInvestigations.incidentId, transactionId: s.fuelInvestigations.transactionId, verdict: s.fuelInvestigations.verdict })
        .from(s.fuelInvestigations)
        .where(inArray(s.fuelInvestigations.transactionId, txIds))
    : [];
  const driver = (id: string | null) => drivers.find((d) => d.id === id) ?? null;

  // L/100 km from the odometer between the first and last fill-up in the
  // window; the first fill-up's litres belong to the km before it.
  const byOdo = [...fills].sort((a, b) => a.odometerKm - b.odometerKm);
  const km = byOdo.length >= 2 ? byOdo[byOdo.length - 1].odometerKm - byOdo[0].odometerKm : 0;
  const litersAfterFirst = byOdo.slice(1).reduce((sum, f) => sum + f.liters, 0);
  const fuelSar = fills.reduce((sum, f) => sum + f.amountSar, 0);
  const maintenanceSar = workOrders
    .filter((w) => w.status === "closed" && w.closedAt && w.closedAt >= since)
    .reduce((sum, w) => sum + (w.costSar ?? 0), 0);

  return {
    fills: fills.map((f) => ({ ...f, driver: driver(f.driverId), check: checks.find((c) => c.transactionId === f.id) ?? null })),
    fuel: {
      count: fills.length,
      liters: fills.reduce((sum, f) => sum + f.liters, 0),
      sar: fuelSar,
      per100km: km > 0 ? (litersAfterFirst / km) * 100 : null,
    },
    workOrders: workOrders.map((w) => ({ ...w, workshop: workshops.find((x) => x.id === w.workshopId) ?? null })),
    openIssues: openIssues.map((i) => ({ ...i, reporter: driver(i.reportedByDriverId) })),
    costs: { fuelSar, maintenanceSar, total: fuelSar + maintenanceSar, km, perKm: km > 0 ? (fuelSar + maintenanceSar) / km : null },
  };
}

export type VehicleUpkeep = Awaited<ReturnType<typeof vehicleUpkeep>>;

// The newest active incident per vehicle, for the Live map's side panel.
export async function activeIncidentByVehicle() {
  const rows = await db
    .select({ id: s.incidents.id, number: s.incidents.number, vehicleId: s.incidents.vehicleId, type: s.incidents.primaryType })
    .from(s.incidents)
    .where(inArray(s.incidents.status, ACTIVE_STATUSES))
    .orderBy(desc(s.incidents.openedAt));
  const out: Record<string, { id: string; number: number; type: s.AlertType }> = {};
  for (const r of rows) if (!out[r.vehicleId]) out[r.vehicleId] = { id: r.id, number: r.number, type: r.type };
  return out;
}
