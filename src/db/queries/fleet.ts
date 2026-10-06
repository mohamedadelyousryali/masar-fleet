import "server-only";
import { isNull } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { daysUntil, expiryStatus, type ExpiryStatus } from "@/domain/compliance/expiry";
import { liveState, recentActivity } from "@/simulator/engine";
import { getWaslOutages } from "./compliance";

// The fleet is small (tens of rows), so we load tables and join in JS.
// It keeps the queries readable while learning. When the data grows
// (telemetry, trips), those queries move to SQL joins and aggregates.
async function loadFleet() {
  const [branches, vehicles, drivers, assignments, documents] = await Promise.all([
    db.select().from(s.branches),
    db.select().from(s.vehicles).orderBy(s.vehicles.id),
    db.select().from(s.drivers).orderBy(s.drivers.id),
    db.select().from(s.driverAssignments).where(isNull(s.driverAssignments.endedAt)),
    db.select().from(s.documents),
  ]);
  const today = new Date();
  const docs = documents.map((d) => ({
    ...d,
    status: expiryStatus(d.expiresAt, today) as ExpiryStatus,
    days: daysUntil(d.expiresAt, today),
  }));
  return { branches, vehicles, drivers, assignments, docs };
}

export type FleetDoc = Awaited<ReturnType<typeof loadFleet>>["docs"][number];

// Worst document first: expired, then expiring soonest.
function worstDoc(docs: FleetDoc[]) {
  return docs
    .filter((d) => d.status !== "valid")
    .sort((a, b) => a.days - b.days)[0];
}

export async function listVehicles() {
  const f = await loadFleet();
  return f.vehicles.map((v) => {
    const a = f.assignments.find((x) => x.vehicleId === v.id);
    const vehicleDocs = f.docs.filter((d) => d.vehicleId === v.id);
    return {
      ...v,
      branch: f.branches.find((b) => b.id === v.branchId)!,
      driver: a ? f.drivers.find((d) => d.id === a.driverId) ?? null : null,
      worstDoc: worstDoc(vehicleDocs) ?? null,
    };
  });
}

// Vehicles + where they are right now (from the simulator; P2).
export async function listLiveVehicles(now: number = Date.now()) {
  const [vehicles, outages] = await Promise.all([listVehicles(), getWaslOutages()]);
  return vehicles.map((v) => ({
    id: v.id,
    plateLetters: v.plateLetters,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    type: v.type,
    capacityKg: v.capacityKg,
    branchId: v.branchId,
    status: v.status,
    driver: v.driver && { id: v.driver.id, nameAr: v.driver.nameAr, nameEn: v.driver.nameEn },
    live: liveState(
      { id: v.id, branchId: v.branchId, status: v.status, odometerKm: v.odometerKm, hasDriver: !!v.driver, silentSince: outages[v.id] ?? null },
      now
    ),
  }));
}
export type LiveVehicle = Awaited<ReturnType<typeof listLiveVehicles>>[number];

// One consistent moment for the whole fleet, plus that moment, so the UI
// computes "X seconds ago" against server time, not the viewer's clock.
export async function getLiveSnapshot() {
  const now = Date.now();
  return { now, vehicles: await listLiveVehicles(now) };
}

export async function getVehicle(id: string) {
  const [vehicles, f, outages] = await Promise.all([listVehicles(), loadFleet(), getWaslOutages()]);
  const v = vehicles.find((x) => x.id === id);
  if (!v) return null;
  const sim = { id: v.id, branchId: v.branchId, status: v.status, odometerKm: v.odometerKm, hasDriver: !!v.driver, silentSince: outages[v.id] ?? null };
  return {
    ...v,
    documents: f.docs.filter((d) => d.vehicleId === id).sort((a, b) => a.days - b.days),
    live: liveState(sim),
    activity: recentActivity(sim),
  };
}

export async function listDrivers() {
  const f = await loadFleet();
  return f.drivers.map((d) => {
    const a = f.assignments.find((x) => x.driverId === d.id);
    return {
      ...d,
      branch: f.branches.find((b) => b.id === d.branchId)!,
      vehicle: a ? f.vehicles.find((v) => v.id === a.vehicleId) ?? null : null,
      worstDoc: worstDoc(f.docs.filter((x) => x.driverId === d.id)) ?? null,
      documents: f.docs.filter((x) => x.driverId === d.id).sort((a, b) => a.days - b.days),
    };
  });
}

export async function getOverview() {
  const f = await loadFleet();
  const count = (st: s.VehicleStatus) => f.vehicles.filter((v) => v.status === st).length;

  // "Needs attention" in P1 = document problems. From P3 on, this list
  // becomes the incidents feed (grouped alerts, sorted by severity).
  const attention = f.docs
    .filter((d) => d.status !== "valid")
    .sort((a, b) => a.days - b.days)
    .slice(0, 8)
    .map((d) => ({
      ...d,
      vehicle: d.vehicleId ? f.vehicles.find((v) => v.id === d.vehicleId) ?? null : null,
      driver: d.driverId ? f.drivers.find((x) => x.id === d.driverId) ?? null : null,
    }));

  const byBranch = f.branches.map((b) => {
    const vs = f.vehicles.filter((v) => v.branchId === b.id);
    return {
      ...b,
      total: vs.length,
      active: vs.filter((v) => v.status === "active").length,
      maintenance: vs.filter((v) => v.status === "in_maintenance").length,
      blocked: vs.filter((v) => v.status === "blocked").length,
    };
  });

  return {
    kpis: {
      total: f.vehicles.length,
      active: count("active"),
      maintenance: count("in_maintenance"),
      blocked: count("blocked"),
      drivers: f.drivers.filter((d) => d.status === "on_duty").length,
      expiring: f.docs.filter((d) => d.status === "expiring").length,
    },
    attention,
    byBranch,
  };
}
