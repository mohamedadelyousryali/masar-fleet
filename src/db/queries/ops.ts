import "server-only";
import { cache } from "react";
import { and, desc, eq, gt, gte, inArray, isNull, or } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES, minutesToResolve } from "@/domain/incident/lifecycle";
import { severityRank } from "@/domain/incident/routing";
import type { NextStepInput } from "@/domain/incident/next-step";
import { checkTransaction, metresBetween, suggestVerdict } from "@/domain/fuel/anomaly";
import { suggestFor, type Candidate } from "@/domain/dispatch/suggest";
import { riyadhDayStart } from "@/domain/dispatch/day-plan";
import { DEPOTS, DESTINATIONS } from "@/simulator/places";
import { listLiveVehicles } from "./fleet";
import { blockingCount, complianceSnapshot } from "./compliance";
import { getThresholds } from "@/server/settings";

const vehicleCols = {
  id: s.vehicles.id,
  plateLetters: s.vehicles.plateLetters,
  plateNumber: s.vehicles.plateNumber,
  make: s.vehicles.make,
  model: s.vehicles.model,
  type: s.vehicles.type,
  branchId: s.vehicles.branchId,
  status: s.vehicles.status,
  tankLiters: s.vehicles.tankLiters,
  capacityKg: s.vehicles.capacityKg,
};

export const placeById = (id: string) =>
  Object.values(DESTINATIONS).flat().find((p) => p.id === id) ?? null;

// ---------- incidents ----------

export async function listIncidents(filter: "active" | "all" = "active") {
  const rows = await db
    .select({ incident: s.incidents, vehicle: vehicleCols, assignee: { id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn } })
    .from(s.incidents)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
    .leftJoin(s.users, eq(s.users.id, s.incidents.assigneeUserId))
    .where(filter === "active" ? inArray(s.incidents.status, ACTIVE_STATUSES) : undefined)
    .orderBy(desc(s.incidents.openedAt))
    .limit(200);
  const alerts = rows.length
    ? await db.select().from(s.alerts).where(inArray(s.alerts.incidentId, rows.map((r) => r.incident.id)))
    : [];
  return rows
    .map((r) => ({ ...r, alertCount: alerts.filter((a) => a.incidentId === r.incident.id).length }))
    // Most urgent first, then newest: this list answers "what do I do now?"
    .sort(
      (a, b) =>
        severityRank(b.incident.severity) - severityRank(a.incident.severity) ||
        b.incident.openedAt.getTime() - a.incident.openedAt.getTime()
    );
}

export async function countActiveIncidents() {
  const rows = await db.select({ id: s.incidents.id, ownerRole: s.incidents.ownerRole }).from(s.incidents).where(inArray(s.incidents.status, ACTIVE_STATUSES));
  return rows;
}

export async function incidentMetrics(now = new Date()) {
  const since = new Date(now.getTime() - 7 * 86_400_000);
  const rows = await db.select().from(s.incidents).where(gte(s.incidents.openedAt, since));
  const resolved = rows.map((r) => minutesToResolve(r.openedAt, r.closedAt)).filter((x): x is number => x !== null);
  const alerts = await db.select({ id: s.alerts.id }).from(s.alerts).where(gte(s.alerts.firedAt, since));
  return {
    mttrMinutes: resolved.length ? Math.round(resolved.reduce((a, b) => a + b, 0) / resolved.length) : null,
    resolvedCount: resolved.length,
    openedCount: rows.length,
    alertsPerIncident: rows.length ? +(Math.max(alerts.length, rows.length) / rows.length).toFixed(1) : null,
  };
}

export async function getIncident(id: string) {
  const [row] = await db
    .select({ incident: s.incidents, vehicle: vehicleCols })
    .from(s.incidents)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
    .where(eq(s.incidents.id, id));
  if (!row) return null;
  const [alerts, events, investigations, workOrders, trips, messages, issues, users, drivers, assignment, upcomingTrips] = await Promise.all([
    db.select().from(s.alerts).where(eq(s.alerts.incidentId, id)).orderBy(s.alerts.firedAt),
    db.select().from(s.incidentEvents).where(eq(s.incidentEvents.incidentId, id)).orderBy(s.incidentEvents.at),
    db.select().from(s.fuelInvestigations).where(eq(s.fuelInvestigations.incidentId, id)),
    db.select().from(s.workOrders).where(eq(s.workOrders.incidentId, id)),
    db.select().from(s.trips).where(eq(s.trips.incidentId, id)),
    db.select().from(s.messages).where(eq(s.messages.incidentId, id)).orderBy(s.messages.createdAt),
    db.select().from(s.issues).where(eq(s.issues.incidentId, id)),
    db.select().from(s.users),
    db.select().from(s.drivers),
    db
      .select()
      .from(s.driverAssignments)
      .where(and(eq(s.driverAssignments.vehicleId, row.vehicle.id), isNull(s.driverAssignments.endedAt))),
    // The vehicle's trips still ahead: what "trip cover" would hand to Dispatch.
    db
      .select()
      .from(s.trips)
      .where(and(eq(s.trips.vehicleId, row.vehicle.id), inArray(s.trips.status, ["assigned", "in_progress"]), gt(s.trips.windowEnd, new Date()))),
  ]);
  const driver = drivers.find((d) => d.id === assignment[0]?.driverId) ?? null;
  return {
    ...row,
    driver,
    alerts,
    events,
    investigation: investigations[0] ?? null,
    workOrders,
    trips,
    messages,
    issues,
    users,
    drivers,
    upcomingTrips,
  };
}
export type IncidentDetail = NonNullable<Awaited<ReturnType<typeof getIncident>>>;

// What the next-step suggestion (domain/incident/next-step.ts) reads.
export function nextStepInput(inc: IncidentDetail): NextStepInput {
  return {
    alerts: inc.alerts,
    fuelVerdict: inc.investigation?.verdict ?? null,
    hasFuelCheck: !!inc.investigation,
    hasWorkOrder: inc.workOrders.length > 0,
    upcomingTrips: inc.upcomingTrips.length,
    hasDriver: !!inc.driver,
  };
}

// Everything the fuel controller needs to decide in minutes (D11).
export async function getFuelEvidence(incidentId: string) {
  const inc = await getIncident(incidentId);
  if (!inc) return null;
  const fuelAlert = inc.alerts.find((a) => a.type === "fuel_anomaly");
  const txId = (fuelAlert?.data as { transactionId?: string } | undefined)?.transactionId;
  const history = (await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, inc.vehicle.id))).sort(
    (a, b) => a.at.getTime() - b.at.getTime()
  );
  const tx = history.find((t) => t.id === txId) ?? history.at(-1) ?? null;
  // Same limits the engine used (Settings → Alert rules).
  const limits = await getThresholds();
  const flags = tx
    ? checkTransaction(tx, history, inc.vehicle.tankLiters, inc.vehicle.type, {
        consumptionTolerance: limits.fuelOverPct / 100,
        locationToleranceM: limits.fuelDistanceM,
      })
    : [];
  const hasFaultCode = inc.alerts.some((a) => a.type === "fault_code");
  const distanceM = tx ? metresBetween(tx.stationLat, tx.stationLng, tx.vehicleLat, tx.vehicleLng) : null;
  return {
    incident: inc,
    tx,
    recent: history.slice(-8).reverse(),
    flags,
    distanceM,
    faultCodes: inc.alerts.filter((a) => a.type === "fault_code"),
    suggested: suggestVerdict(flags, hasFaultCode, false),
  };
}

// ---------- fuel ----------

export async function listFuel(now = new Date()) {
  const since = new Date(now.getTime() - 7 * 86_400_000);
  const [tx, vehicles, anomalies] = await Promise.all([
    db.select().from(s.fuelTransactions).where(gte(s.fuelTransactions.at, since)).orderBy(desc(s.fuelTransactions.at)),
    db.select(vehicleCols).from(s.vehicles),
    db
      .select({ incident: s.incidents, vehicle: vehicleCols })
      .from(s.incidents)
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.incidents.vehicleId))
      .where(eq(s.incidents.primaryType, "fuel_anomaly"))
      .orderBy(desc(s.incidents.openedAt)),
  ]);
  const vehicle = (id: string) => vehicles.find((v) => v.id === id)!;
  // Fuel checks handed off from an incident (the incident is closed by then).
  const checks = anomalies.length
    ? await db
        .select({ incidentId: s.fuelInvestigations.incidentId, verdict: s.fuelInvestigations.verdict })
        .from(s.fuelInvestigations)
        .where(inArray(s.fuelInvestigations.incidentId, anomalies.map((a) => a.incident.id)))
    : [];
  return {
    transactions: tx.map((t) => ({
      ...t,
      vehicle: vehicle(t.vehicleId),
      distanceM: metresBetween(t.stationLat, t.stationLng, t.vehicleLat, t.vehicleLng),
    })),
    anomalies: anomalies.map((a) => {
      const check = checks.find((c) => c.incidentId === a.incident.id) ?? null;
      // Still needs someone: the incident is open, or its fuel check has no verdict yet.
      return { ...a, check, pending: ACTIVE_STATUSES.includes(a.incident.status) || (!!check && !check.verdict) };
    }),
    totals: {
      liters: Math.round(tx.reduce((a, t) => a + t.liters, 0)),
      sar: Math.round(tx.reduce((a, t) => a + t.amountSar, 0)),
      // 15% VAT is included in Saudi pump prices; this much is recoverable.
      vatSar: Math.round(tx.reduce((a, t) => a + t.amountSar, 0) * (15 / 115)),
    },
  };
}

// ---------- maintenance ----------

export async function listMaintenance() {
  const [workOrders, issues, vehicles, workshops] = await Promise.all([
    db.select().from(s.workOrders).orderBy(desc(s.workOrders.createdAt)),
    db.select().from(s.issues).orderBy(desc(s.issues.createdAt)),
    db.select(vehicleCols).from(s.vehicles),
    db.select().from(s.workshops),
  ]);
  const vehicle = (id: string) => vehicles.find((v) => v.id === id)!;
  return {
    workOrders: workOrders.map((w) => ({ ...w, vehicle: vehicle(w.vehicleId), workshop: workshops.find((x) => x.id === w.workshopId) ?? null })),
    issues: issues.map((i) => ({ ...i, vehicle: vehicle(i.vehicleId) })),
    inWorkshop: vehicles.filter((v) => v.status === "in_maintenance"),
    workshops,
  };
}

export async function getWorkOrder(id: string) {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo) return null;
  const [[vehicle], workshops, issues, alerts, [incident]] = await Promise.all([
    db.select(vehicleCols).from(s.vehicles).where(eq(s.vehicles.id, wo.vehicleId)),
    db.select().from(s.workshops),
    db.select().from(s.issues).where(eq(s.issues.workOrderId, id)),
    // Alerts that fired while the vehicle was in the workshop land here
    // instead of opening incidents (domain/incident/grouping.ts).
    db.select().from(s.alerts).where(eq(s.alerts.workOrderId, id)).orderBy(desc(s.alerts.firedAt)),
    // "Opened from incident INC-…": the other half of the hand-off link.
    wo.incidentId
      ? db.select({ id: s.incidents.id, number: s.incidents.number }).from(s.incidents).where(eq(s.incidents.id, wo.incidentId))
      : Promise.resolve([]),
  ]);
  // Trips this vehicle gave up when it was checked in (they went to dispatch),
  // so the work order can hand the story over to the dispatcher.
  const released = wo.startedAt
    ? await db
        .select({ id: s.trips.id, needsReassignment: s.trips.needsReassignment })
        .from(s.trips)
        .where(and(eq(s.trips.previousVehicleId, wo.vehicleId), gte(s.trips.windowEnd, wo.startedAt)))
    : [];
  return {
    ...wo,
    vehicle,
    workshop: workshops.find((w) => w.id === wo.workshopId) ?? null,
    workshops,
    issues,
    alerts,
    incident: incident ?? null,
    releasedTrips: { total: released.length, waiting: released.filter((t) => t.needsReassignment).length },
  };
}

export async function listWorkshops(branchId?: string) {
  const rows = await db.select().from(s.workshops);
  return branchId ? rows.filter((w) => w.branchId === branchId) : rows;
}

// ---------- dispatch ----------

export async function getDispatch(now = new Date()) {
  const dayStart = riyadhDayStart(now);
  const [trips, live, drivers, compliance] = await Promise.all([
    db.select().from(s.trips).where(gte(s.trips.windowEnd, dayStart)).orderBy(s.trips.windowStart),
    listLiveVehicles(now.getTime()),
    db.select().from(s.drivers),
    complianceSnapshot(now),
  ]);
  const byVehicle = (id: string | null) => live.find((v) => v.id === id) ?? null;
  // Block rules (P5): the same reasons the server checks when assigning.
  const blockReasons = (vehicleId: string) => {
    const row = compliance.vehicles.find((r) => r.vehicle.id === vehicleId);
    return row ? [...row.reasons, ...row.driverReasons] : [];
  };

  const suggestionsFor = (trip: s.Trip) => {
    const candidates: Candidate[] = live
      .filter((v) => v.branchId === trip.branchId && v.driver)
      .map((v) => {
        const theirs = trips.filter((t) => t.vehicleId === v.id && t.status !== "delivered" && t.status !== "cancelled");
        const overlapping = theirs.filter((t) => t.windowStart < trip.windowEnd && t.windowEnd > trip.windowStart).length;
        const depot = DEPOTS[trip.branchId];
        const driver = drivers.find((d) => d.id === v.driver!.id);
        return {
          vehicleId: v.id,
          driverId: v.driver!.id,
          capacityKg: v.capacityKg,
          distanceKm: metresBetween(v.live.lat, v.live.lng, depot.lat, depot.lng) / 1000,
          tripsInWindow: overlapping,
          tripsToday: trips.filter((t) => t.vehicleId === v.id).length,
          available: v.status === "active" && driver?.status !== "on_leave",
          docsValid: blockReasons(v.id).length === 0,
        };
      });
    return suggestFor(trip, candidates);
  };

  const needs = trips.filter((t) => t.needsReassignment && t.status === "planned");
  const queue = trips.filter((t) => !t.needsReassignment && t.status === "planned");
  // Trips handed over from an incident link back to it.
  const incidentIds = [...new Set(needs.map((t) => t.incidentId).filter((x): x is string => !!x))];
  const fromIncidents = incidentIds.length
    ? await db.select({ id: s.incidents.id, number: s.incidents.number }).from(s.incidents).where(inArray(s.incidents.id, incidentIds))
    : [];
  return {
    trips: trips.map((t) => ({ ...t, place: placeById(t.destinationId) })),
    vehicles: live.map((v) => ({ ...v, blockReasons: blockReasons(v.id) })),
    needsReassignment: needs.map((t) => ({
      ...t,
      place: placeById(t.destinationId),
      previousVehicle: byVehicle(t.previousVehicleId),
      fromIncident: fromIncidents.find((i) => i.id === t.incidentId) ?? null,
      suggestions: suggestionsFor(t).map((sg) => ({ ...sg, vehicle: byVehicle(sg.vehicleId)! })),
    })),
    queue: queue.map((t) => ({
      ...t,
      place: placeById(t.destinationId),
      suggestions: suggestionsFor(t).map((sg) => ({ ...sg, vehicle: byVehicle(sg.vehicleId)! })),
    })),
  };
}

// ---------- messages ----------

export async function listThreads() {
  const [msgs, drivers] = await Promise.all([
    db.select().from(s.messages).orderBy(desc(s.messages.createdAt)).limit(500),
    db.select().from(s.drivers),
  ]);
  const threads = drivers
    .map((d) => {
      const mine = msgs.filter((m) => m.driverId === d.id);
      return { driver: d, last: mine[0] ?? null, count: mine.length, pendingAck: mine.filter((m) => m.requiresAck && !m.acknowledgedAt).length };
    })
    .sort((a, b) => (b.last?.createdAt.getTime() ?? 0) - (a.last?.createdAt.getTime() ?? 0));
  return threads;
}

export async function getThread(driverId: string) {
  const [[driver], msgs] = await Promise.all([
    db.select().from(s.drivers).where(eq(s.drivers.id, driverId)),
    db.select().from(s.messages).where(eq(s.messages.driverId, driverId)).orderBy(s.messages.createdAt),
  ]);
  return driver ? { driver, messages: msgs } : null;
}

// ---------- driver app ----------

// The driver layout and each driver page both need this; cache() runs it
// once per request.
export const getDriverHome = cache((driverId: string) => loadDriverHome(driverId));

async function loadDriverHome(driverId: string, now = new Date()) {
  const [assignment] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.driverId, driverId), isNull(s.driverAssignments.endedAt)));
  const vehicleId = assignment?.vehicleId ?? null;
  const [vehicle] = vehicleId ? await db.select().from(s.vehicles).where(eq(s.vehicles.id, vehicleId)) : [];
  const dayStart = riyadhDayStart(now);
  const [trips, messages, docs] = await Promise.all([
    db
      .select()
      .from(s.trips)
      .where(and(eq(s.trips.driverId, driverId), gte(s.trips.windowEnd, dayStart)))
      .orderBy(s.trips.windowStart),
    db.select().from(s.messages).where(eq(s.messages.driverId, driverId)).orderBy(desc(s.messages.createdAt)).limit(50),
    db.select().from(s.documents).where(eq(s.documents.driverId, driverId)),
  ]);
  return {
    vehicle: vehicle ?? null,
    trips: trips.map((t) => ({ ...t, place: placeById(t.destinationId) })),
    messages,
    pendingCard: messages.filter((m) => m.requiresAck && !m.acknowledgedAt).at(-1) ?? null,
    documents: docs,
  };
}

export async function listDriversForLogin() {
  const rows = await db
    .select({ driver: s.drivers, vehicleId: s.driverAssignments.vehicleId })
    .from(s.drivers)
    .leftJoin(s.driverAssignments, and(eq(s.driverAssignments.driverId, s.drivers.id), isNull(s.driverAssignments.endedAt)));
  return rows;
}

// Open work for the badge next to each sidebar item.
export async function sidebarCounts() {
  const [incidents, trips, wo, compliance] = await Promise.all([
    db.select({ id: s.incidents.id }).from(s.incidents).where(inArray(s.incidents.status, ACTIVE_STATUSES)),
    db.select({ id: s.trips.id }).from(s.trips).where(and(eq(s.trips.needsReassignment, true), eq(s.trips.status, "planned"))),
    db.select({ id: s.workOrders.id }).from(s.workOrders).where(or(eq(s.workOrders.status, "open"), eq(s.workOrders.status, "assigned"))),
    complianceSnapshot(),
  ]);
  return { incidents: incidents.length, dispatch: trips.length, maintenance: wo.length, compliance: blockingCount(compliance) };
}

export async function tripsToday(now = new Date()) {
  const rows = await db
    .select({ trip: s.trips, vehicle: vehicleCols })
    .from(s.trips)
    .leftJoin(s.vehicles, eq(s.vehicles.id, s.trips.vehicleId))
    .where(gt(s.trips.windowEnd, riyadhDayStart(now)))
    .orderBy(s.trips.windowStart);
  const drivers = await db.select().from(s.drivers);
  return rows.map((r) => ({ ...r, place: placeById(r.trip.destinationId), driver: drivers.find((d) => d.id === r.trip.driverId) ?? null }));
}
