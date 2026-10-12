import "server-only";
import { cache } from "react";
import { and, desc, eq, gt, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES, minutesToResolve } from "@/domain/incident/lifecycle";
import { severityRank } from "@/domain/incident/routing";
import type { NextStepInput } from "@/domain/incident/next-step";
import { checkTransaction, FUEL_RULES, hasGps, metresBetween, suggestVerdict, type FuelFlag } from "@/domain/fuel/anomaly";
import { riyadhDayStart } from "@/domain/dispatch/day-plan";
import { driverTaskOf, type DriverTask } from "@/domain/maintenance/work-order";
import { DEPOTS, DESTINATIONS } from "@/simulator/places";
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
  fuelType: s.vehicles.fuelType,
  capacityKg: s.vehicles.capacityKg,
};

// Any place a shipment can start or end at: a depot or a destination.
export const placeById = (id: string) =>
  [...Object.values(DEPOTS), ...Object.values(DESTINATIONS).flat()].find((p) => p.id === id) ?? null;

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
    ? checkTransaction(tx, history, inc.vehicle, {
        consumptionTolerance: limits.fuelOverPct / 100,
        locationToleranceM: limits.fuelDistanceM,
      })
    : [];
  const hasFaultCode = inc.alerts.some((a) => a.type === "fault_code");
  const distanceM = tx && hasGps(tx) ? metresBetween(tx.stationLat, tx.stationLng, tx.vehicleLat!, tx.vehicleLng!) : null;
  const check = inc.investigation;
  const driverId = check?.driverId ?? tx?.driverId ?? null;
  const driver = inc.drivers.find((d) => d.id === driverId) ?? null;
  // The shipments the truck was carrying at the fill-up: started, not yet delivered.
  const onRoute = tx
    ? (await db.select().from(s.trips).where(eq(s.trips.vehicleId, inc.vehicle.id))).filter(
        (r) => r.startedAt && r.startedAt <= tx.at && (!r.deliveredAt || r.deliveredAt >= tx.at)
      )
    : [];
  const pastFraud = driverId ? (await fraudVerdicts(driverId)).filter((c) => c.id !== check?.id) : [];
  // L/100 km for each fill, from the odometer since the previous one.
  const recent = history
    .map((r, i) => {
      const km = i > 0 ? r.odometerKm - history[i - 1].odometerKm : 0;
      return { ...r, l100: km > 0 ? +((r.liters / km) * 100).toFixed(1) : null };
    })
    .slice(-8)
    .reverse();
  const byTemplate = (key: string) => inc.messages.filter((m) => m.templateKey === key).at(-1) ?? null;
  // Sent to Maintenance as a report; the work order once the supervisor opens one.
  const report = inc.issues.find((i) => i.source === "fuel") ?? null;
  const woId = report?.workOrderId ?? check?.workOrderId ?? null;
  const [workOrder] = woId ? await db.select().from(s.workOrders).where(eq(s.workOrders.id, woId)) : [];
  return {
    incident: inc,
    check,
    tx,
    driver,
    onRoute,
    pastFraud,
    question: byTemplate("fuel_question"),
    warning: byTemplate("fuel_behavior_warning"),
    report,
    workOrder: workOrder ?? null,
    recent,
    flags,
    distanceM,
    faultCodes: inc.alerts.filter((a) => a.type === "fault_code"),
    suggested: suggestVerdict(flags, hasFaultCode, false),
  };
}

// ---------- fuel ----------

// What the fill-ups import checks rows against (domain/fuel/import.ts).
// Stations: every place we've seen a fill-up at, by name.
export async function fuelImportContext(now: Date) {
  const [vehicles, stationRows, refs] = await Promise.all([
    db.select({ id: s.vehicles.id, plateLetters: s.vehicles.plateLetters, plateNumber: s.vehicles.plateNumber }).from(s.vehicles),
    db
      .selectDistinctOn([s.fuelTransactions.stationNameEn], {
        nameAr: s.fuelTransactions.stationNameAr,
        nameEn: s.fuelTransactions.stationNameEn,
        lat: s.fuelTransactions.stationLat,
        lng: s.fuelTransactions.stationLng,
      })
      .from(s.fuelTransactions),
    db.select({ ref: s.fuelTransactions.cardRef }).from(s.fuelTransactions).where(sql`${s.fuelTransactions.cardRef} is not null`),
  ]);
  return { now, vehicles, stations: stationRows, knownRefs: refs.map((r) => r.ref!) };
}

// Fraud is recorded on the driver as these verdicts (docs/ux/fuel.md): the
// driver page and Reports count them.
export async function fraudVerdicts(driverId: string) {
  return db
    .select()
    .from(s.fuelInvestigations)
    .where(and(eq(s.fuelInvestigations.driverId, driverId), eq(s.fuelInvestigations.verdict, "fraud")));
}

// The Fuel page (docs/ux/fuel.md): one row per fill-up in the period, with
// the rules it broke and its check (if one was opened). Waiting checks stay
// on top whatever their age; then newest first.
export async function listFuel(days = 7, now = new Date()) {
  const since = new Date(now.getTime() - days * 86_400_000);
  const [tx, vehicles, drivers, alerts, checks, asked] = await Promise.all([
    db.select().from(s.fuelTransactions).where(gte(s.fuelTransactions.at, since)).orderBy(desc(s.fuelTransactions.at)),
    db.select(vehicleCols).from(s.vehicles),
    db.select({ id: s.drivers.id, nameAr: s.drivers.nameAr, nameEn: s.drivers.nameEn }).from(s.drivers),
    db
      .select({ incidentId: s.alerts.incidentId, data: s.alerts.data, status: s.incidents.status, closeReason: s.incidents.closeReason, closeKind: s.incidents.closeKind })
      .from(s.alerts)
      .leftJoin(s.incidents, eq(s.incidents.id, s.alerts.incidentId))
      .where(eq(s.alerts.type, "fuel_anomaly")),
    db
      .select({ check: s.fuelInvestigations, number: s.incidents.number, openedAt: s.incidents.openedAt })
      .from(s.fuelInvestigations)
      .innerJoin(s.incidents, eq(s.incidents.id, s.fuelInvestigations.incidentId)),
    // Messages about a fill carry its id (domain/fuel/ask.ts).
    db
      .select({ txId: sql<string>`${s.messages.params}->>'txId'`, fromDriver: s.messages.fromDriver, body: s.messages.body, createdAt: s.messages.createdAt })
      .from(s.messages)
      .where(sql`${s.messages.params}->>'txId' is not null`)
      .orderBy(s.messages.createdAt),
  ]);
  const vehicle = (id: string) => vehicles.find((v) => v.id === id)!;
  const driver = (id: string | null) => drivers.find((d) => d.id === id) ?? null;
  type AlertData = { transactionId?: string; flags?: FuelFlag[] };
  const alertByTx = new Map<string, { flags: FuelFlag[]; incidentId: string | null; closed: boolean; closeReason: s.CloseReason | null; closeKind: s.CloseKind | null }>();
  for (const a of alerts) {
    const d = (a.data ?? {}) as AlertData;
    if (!d.transactionId) continue;
    alertByTx.set(d.transactionId, {
      // Alerts raised before a rule was retired may still carry it.
      flags: (d.flags ?? []).filter((f) => FUEL_RULES.includes(f.kind)),
      incidentId: a.incidentId,
      closed: a.status === "closed",
      closeReason: a.closeReason,
      closeKind: a.closeKind,
    });
  }
  const lastByTx = new Map<string, (typeof asked)[number]>();
  const replyByTx = new Map<string, (typeof asked)[number]>();
  for (const m of asked) {
    lastByTx.set(m.txId, m);
    if (m.fromDriver) replyByTx.set(m.txId, m);
  }
  const checkByTx = new Map(
    checks.filter((c) => c.check.transactionId).map(({ check, number, openedAt }) => [check.transactionId!, { ...check, number, openedAt }])
  );
  // A waiting check older than the period still belongs on the page.
  const inPeriod = new Set(tx.map((t) => t.id));
  const olderWaiting = checks.filter((c) => !c.check.verdict && c.check.transactionId && !inPeriod.has(c.check.transactionId)).map((c) => c.check.transactionId!);
  const extra = olderWaiting.length ? await db.select().from(s.fuelTransactions).where(inArray(s.fuelTransactions.id, olderWaiting)) : [];

  const rows = [...tx, ...extra]
    .map((t) => {
      const check = checkByTx.get(t.id) ?? null;
      const alert = alertByTx.get(t.id);
      const flags = alert?.flags ?? [];
      // Needs attention until someone deals with it: "Not a problem", a work
      // order, or the incident closed from anywhere else.
      const attention = flags.length > 0 && !alert?.closed;
      return {
        ...t,
        vehicle: vehicle(t.vehicleId),
        driver: driver(check?.driverId ?? t.driverId),
        flags,
        incidentId: alert?.incidentId ?? null,
        attention,
        closeReason: alert?.closed ? alert.closeReason : null,
        closeKind: alert?.closed ? alert.closeKind : null,
        // The office asked and the driver hasn't answered since.
        waiting: attention && lastByTx.get(t.id)?.fromDriver === false,
        reply: replyByTx.get(t.id)?.body ?? null,
        gps: hasGps(t),
        check,
        // False for an older check pulled in above; the cards count only the period.
        inPeriod: inPeriod.has(t.id),
      };
    })
    .sort((a, b) => {
      const wa = !!a.check && !a.check.verdict;
      const wb = !!b.check && !b.check.verdict;
      if (wa !== wb) return Number(wb) - Number(wa);
      return wa ? a.check!.openedAt.getTime() - b.check!.openedAt.getTime() : b.at.getTime() - a.at.getTime();
    });

  return { rows, since };
}

export type FuelRow = Awaited<ReturnType<typeof listFuel>>["rows"][number];

// The Fuel side panel: what the table row doesn't already carry. The
// conversation about the fill, the notes on it, the driver's language, and
// the vehicle's fills before the period (its usual cost per km).
export async function fuelFillExtras(row: FuelRow, periodStart: Date) {
  const usualSince = new Date(periodStart.getTime() - 90 * 86_400_000);
  const [driver, messages, notes, before] = await Promise.all([
    row.driver ? db.select({ language: s.drivers.language }).from(s.drivers).where(eq(s.drivers.id, row.driver.id)).then((r) => r[0] ?? null) : null,
    db
      .select()
      .from(s.messages)
      .where(sql`${s.messages.params}->>'txId' = ${row.id}`)
      .orderBy(s.messages.createdAt),
    row.incidentId
      ? db
          .select({ id: s.incidentEvents.id, at: s.incidentEvents.at, data: s.incidentEvents.data, nameAr: s.users.nameAr, nameEn: s.users.nameEn })
          .from(s.incidentEvents)
          .leftJoin(s.users, eq(s.users.id, s.incidentEvents.actorUserId))
          .where(and(eq(s.incidentEvents.incidentId, row.incidentId), eq(s.incidentEvents.kind, "note")))
          .orderBy(s.incidentEvents.at)
      : [],
    db
      .select({ odometerKm: s.fuelTransactions.odometerKm, amountSar: s.fuelTransactions.amountSar })
      .from(s.fuelTransactions)
      .where(and(eq(s.fuelTransactions.vehicleId, row.vehicleId), gte(s.fuelTransactions.at, usualSince), lt(s.fuelTransactions.at, periodStart))),
  ]);
  return {
    language: driver?.language ?? null,
    messages,
    notes: notes.map((n) => ({ id: n.id, at: n.at, note: String((n.data as { note?: string }).note ?? ""), nameAr: n.nameAr, nameEn: n.nameEn })),
    before,
  };
}

// ---------- maintenance ----------

export async function listMaintenance() {
  const [workOrders, issues, vehicles, workshops, drivers, users] = await Promise.all([
    db.select().from(s.workOrders).orderBy(desc(s.workOrders.createdAt)),
    db.select().from(s.issues).orderBy(desc(s.issues.createdAt)),
    db.select(vehicleCols).from(s.vehicles),
    db.select().from(s.workshops),
    db.select({ id: s.drivers.id, nameAr: s.drivers.nameAr, nameEn: s.drivers.nameEn }).from(s.drivers),
    db.select({ id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users),
  ]);
  const vehicle = (id: string) => vehicles.find((v) => v.id === id)!;
  const finished = (st: s.WorkOrderStatus) => st === "closed" || st === "cancelled";
  // The newest unfinished work order per vehicle: a new report joins it
  // instead of opening a second one (docs/ux/maintenance.md, Flow 1).
  const openByVehicle = new Map<string, { id: string; number: number }>();
  for (const w of workOrders) if (!finished(w.status) && !openByVehicle.has(w.vehicleId)) openByVehicle.set(w.vehicleId, { id: w.id, number: w.number });
  return {
    workOrders: workOrders.map((w) => ({
      ...w,
      vehicle: vehicle(w.vehicleId),
      workshop: workshops.find((x) => x.id === w.workshopId) ?? null,
      owner: users.find((u) => u.id === w.ownerUserId) ?? null,
    })),
    issues: issues.map((i) => ({
      ...i,
      vehicle: vehicle(i.vehicleId),
      reporter: drivers.find((d) => d.id === i.reportedByDriverId) ?? null,
      openWorkOrder: openByVehicle.get(i.vehicleId) ?? null,
    })),
    inWorkshop: vehicles.filter((v) => v.status === "in_maintenance"),
    workshops,
  };
}

// Why and when each cancelled work order was cancelled: the reason is only
// kept in the audit log ("wo.moved" to cancelled), newest entry wins.
export async function cancelNotes(ids: string[]) {
  if (ids.length === 0) return new Map<string, { at: Date; reason: string | null }>();
  const rows = await db
    .select({ targetId: s.auditLog.targetId, at: s.auditLog.at, data: s.auditLog.data })
    .from(s.auditLog)
    .where(and(eq(s.auditLog.action, "wo.moved"), inArray(s.auditLog.targetId, ids), sql`${s.auditLog.data}->>'to' = 'cancelled'`))
    .orderBy(desc(s.auditLog.at));
  const out = new Map<string, { at: Date; reason: string | null }>();
  for (const r of rows) {
    if (r.targetId && !out.has(r.targetId)) out.set(r.targetId, { at: r.at, reason: typeof r.data.reason === "string" ? r.data.reason : null });
  }
  return out;
}

export type WorkOrderHistoryItem = {
  at: Date;
  kind: "created" | "moved" | "issue_added" | "quote" | "approval" | "eta" | "overrun";
  approval?: s.QuoteApproval | null;
  resolution?: s.WoResolution;
  eta?: string | null;
  to?: s.WorkOrderStatus;
  from?: s.WorkOrderStatus;
  cost?: number;
  reason?: string;
  workshopId?: string | null;
  actor: { nameAr: string; nameEn: string } | null;
};

// The work order's History: logged steps, or for older orders without them,
// the dates the row itself keeps.
async function workOrderHistory(wo: s.WorkOrder): Promise<WorkOrderHistoryItem[]> {
  const rows = await db
    .select({ at: s.auditLog.at, action: s.auditLog.action, data: s.auditLog.data, nameAr: s.users.nameAr, nameEn: s.users.nameEn })
    .from(s.auditLog)
    .leftJoin(s.users, eq(s.users.id, s.auditLog.actorUserId))
    .where(eq(s.auditLog.targetId, wo.id))
    .orderBy(s.auditLog.at);
  const actor = (r: { nameAr: string | null; nameEn: string | null }) => (r.nameAr && r.nameEn ? { nameAr: r.nameAr, nameEn: r.nameEn } : null);
  if (rows.length) {
    return rows.map((r) => {
      const d = r.data as Record<string, never>;
      if (r.action === "wo.created") return { at: r.at, kind: "created", actor: actor(r) };
      if (r.action === "wo.issue_added") return { at: r.at, kind: "issue_added", actor: actor(r) };
      if (r.action === "wo.quote") return { at: r.at, kind: "quote", cost: d.cost, approval: d.approval, actor: actor(r) };
      if (r.action === "wo.approval") return { at: r.at, kind: "approval", approval: d.approval, reason: d.reason, actor: actor(r) };
      if (r.action === "wo.eta") return { at: r.at, kind: "eta", eta: d.eta, actor: actor(r) };
      if (r.action === "wo.overrun") return { at: r.at, kind: "overrun", cost: d.cost, actor: actor(r) };
      return { at: r.at, kind: "moved", from: d.from, to: d.to, cost: d.cost, reason: d.reason, resolution: d.resolution, workshopId: d.workshopId, actor: actor(r) };
    });
  }
  const out: WorkOrderHistoryItem[] = [{ at: wo.createdAt, kind: "created", actor: null }];
  if (wo.startedAt) out.push({ at: wo.startedAt, kind: "moved", to: "in_progress", actor: null });
  if (wo.completedAt) out.push({ at: wo.completedAt, kind: "moved", to: "completed", cost: wo.costSar ?? undefined, actor: null });
  if (wo.closedAt) out.push({ at: wo.closedAt, kind: "moved", to: "closed", actor: null });
  return out;
}

export async function getWorkOrder(id: string) {
  const [wo] = await db.select().from(s.workOrders).where(eq(s.workOrders.id, id));
  if (!wo) return null;
  const [[vehicle], workshops, issues, alerts, [incident], history, [owner], files] = await Promise.all([
    db.select({ ...vehicleCols, odometerKm: s.vehicles.odometerKm }).from(s.vehicles).where(eq(s.vehicles.id, wo.vehicleId)),
    db.select().from(s.workshops),
    db.select().from(s.issues).where(eq(s.issues.workOrderId, id)),
    // Alerts that fired while the vehicle was in the workshop land here
    // instead of opening incidents (domain/incident/grouping.ts).
    db.select().from(s.alerts).where(eq(s.alerts.workOrderId, id)).orderBy(desc(s.alerts.firedAt)),
    // "Opened from incident INC-…": the other half of the hand-off link.
    wo.incidentId
      ? db.select({ id: s.incidents.id, number: s.incidents.number }).from(s.incidents).where(eq(s.incidents.id, wo.incidentId))
      : Promise.resolve([]),
    workOrderHistory(wo),
    wo.ownerUserId
      ? db.select({ nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users).where(eq(s.users.id, wo.ownerUserId))
      : Promise.resolve([]),
    // The file bytes stay in the table; /api/wo-files/<id> serves them.
    db
      .select({ id: s.workOrderFiles.id, name: s.workOrderFiles.name, type: s.workOrderFiles.type, size: s.workOrderFiles.size, createdAt: s.workOrderFiles.createdAt })
      .from(s.workOrderFiles)
      .where(eq(s.workOrderFiles.workOrderId, id))
      .orderBy(s.workOrderFiles.createdAt),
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
    history,
    owner: owner ?? null,
    files,
    releasedTrips: { total: released.length, waiting: released.filter((t) => t.needsReassignment).length },
  };
}

export async function listWorkshops(branchId?: string) {
  const rows = await db.select().from(s.workshops);
  return branchId ? rows.filter((w) => w.branchId === branchId) : rows;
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
// The driver home's Maintenance task card (docs/ux/maintenance-cycle-build.md,
// Driver): the workshop to take the vehicle to, or to collect it from.
export type DriverMaintenanceTask = {
  woId: string;
  number: number;
  kind: DriverTask;
  workshop: { nameAr: string; nameEn: string; phone: string | null; whatsapp: string | null; address: string | null; lat: number | null; lng: number | null } | null;
  scheduledAt: Date | null;
  titleAr: string;
  titleEn: string;
  // The pickup odometer can't be lower than this.
  vehicleOdometerKm: number;
};

export const getDriverHome = cache((driverId: string) => loadDriverHome(driverId));

async function loadDriverHome(driverId: string, now = new Date()) {
  const [assignment] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.driverId, driverId), isNull(s.driverAssignments.endedAt)));
  const vehicleId = assignment?.vehicleId ?? null;
  const [vehicle] = vehicleId ? await db.select().from(s.vehicles).where(eq(s.vehicles.id, vehicleId)) : [];
  const dayStart = riyadhDayStart(now);
  const [trips, messages, docs, [task]] = await Promise.all([
    db
      .select()
      .from(s.trips)
      .where(and(eq(s.trips.driverId, driverId), gte(s.trips.windowEnd, dayStart)))
      .orderBy(sql`coalesce(${s.trips.plannedAt}, ${s.trips.windowStart})`),
    db.select().from(s.messages).where(eq(s.messages.driverId, driverId)).orderBy(desc(s.messages.createdAt)).limit(50),
    db.select().from(s.documents).where(eq(s.documents.driverId, driverId)),
    // The vehicle's order waiting on the driver: drop it off or collect it.
    vehicleId
      ? db
          .select({ wo: s.workOrders, workshop: s.workshops })
          .from(s.workOrders)
          .leftJoin(s.workshops, eq(s.workshops.id, s.workOrders.workshopId))
          .where(and(eq(s.workOrders.vehicleId, vehicleId), inArray(s.workOrders.status, ["assigned", "completed"])))
          .orderBy(desc(s.workOrders.createdAt))
          .limit(1)
      : [],
  ]);
  const kind = task ? driverTaskOf(task.wo.status) : null;
  const maintenanceTask: DriverMaintenanceTask | null =
    task && kind
      ? {
          woId: task.wo.id,
          number: task.wo.number,
          kind,
          workshop: task.workshop
            ? {
                nameAr: task.workshop.nameAr,
                nameEn: task.workshop.nameEn,
                phone: task.workshop.phone,
                whatsapp: task.workshop.whatsapp,
                address: task.workshop.address,
                lat: task.workshop.lat,
                lng: task.workshop.lng,
              }
            : null,
          scheduledAt: task.wo.scheduledAt,
          titleAr: task.wo.titleAr,
          titleEn: task.wo.titleEn,
          vehicleOdometerKm: vehicle?.odometerKm ?? 0,
        }
      : null;
  return {
    maintenanceTask,
    vehicle: vehicle ?? null,
    // Cancelled or failed shipments left this driver's route.
    trips: trips
      .filter((t) => t.status !== "cancelled" && t.driverId === driverId)
      .map((t) => ({ ...t, place: placeById(t.destinationId), pickup: t.pickupId ? placeById(t.pickupId) : null })),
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
  const [incidents, trips, wo, compliance, fuel] = await Promise.all([
    db.select({ id: s.incidents.id }).from(s.incidents).where(inArray(s.incidents.status, ACTIVE_STATUSES)),
    // Shipments today that need a vehicle (Shipments → "Needs a vehicle").
    db.select({ id: s.trips.id }).from(s.trips).where(and(eq(s.trips.status, "planned"), gte(s.trips.windowEnd, riyadhDayStart(new Date())))),
    db.select({ id: s.workOrders.id }).from(s.workOrders).where(or(eq(s.workOrders.status, "open"), eq(s.workOrders.status, "assigned"))),
    complianceSnapshot(),
    // Fuel checks waiting for a verdict.
    db.select({ id: s.fuelInvestigations.id }).from(s.fuelInvestigations).where(isNull(s.fuelInvestigations.verdict)),
  ]);
  return { incidents: incidents.length, shipments: trips.length, maintenance: wo.length, compliance: blockingCount(compliance), fuel: fuel.length };
}
