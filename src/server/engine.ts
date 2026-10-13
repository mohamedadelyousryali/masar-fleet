import "server-only";
import { and, eq, gt, gte, inArray, like, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listLiveVehicles } from "@/db/queries/fleet";
import { complianceSnapshot } from "@/db/queries/compliance";
import { availabilityFor } from "@/domain/compliance/block-rules";
import { buildDayPlan, dispatcherByBranch, queueEvents, riyadhDayKey, riyadhDayStart } from "@/domain/dispatch/day-plan";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { isOnTrip } from "@/domain/incident/silence";
import { addEvent, closeIncident, raiseAlert } from "./incidents";
import { releaseStops } from "./shipments";
import { runEscalation } from "./escalation";
import { expireSafetyChecks } from "./sos";
import { getThresholds } from "./settings";
import { notifyDocumentDue, notifyWorkOrder } from "./notifications";

// The rules engine (Features.md §9). It runs every minute from the
// background scheduler (src/instrumentation.ts → /api/engine), and also
// when an open page polls (/api/tick), at most every 20 seconds.
// Each step is idempotent, so running it twice is harmless.
const MIN_INTERVAL_MS = 20_000;
// Fuel limits come from Settings → Alert rules (server/settings.ts).

const SYSTEM = { userId: undefined, driverId: undefined };

async function getState<T>(key: string): Promise<T | null> {
  const [row] = await db.select().from(s.systemState).where(eq(s.systemState.key, key));
  return (row?.value as T) ?? null;
}
async function setState(key: string, value: unknown) {
  await db.insert(s.systemState).values({ key, value }).onConflictDoUpdate({ target: s.systemState.key, set: { value } });
}

export async function runEngine(now = new Date(), force = false) {
  const last = await getState<string>("engine_ran_at");
  if (!force && last && now.getTime() - new Date(last).getTime() < MIN_INTERVAL_MS) return;
  await setState("engine_ran_at", now.toISOString());

  await rollTripsIfNewDay(now);
  // "Are you OK?" with no answer in 60 s counts as "I need help" (Flow 5).
  await expireSafetyChecks(now);
  const [live, thresholds] = await Promise.all([listLiveVehicles(now.getTime()), getThresholds()]);
  await conditionRules(live, now);
  await syncCompliance(now);
  await fuelRules(now, { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM });
  await runEscalation(now);
  await serviceRules();
  await workOrderRules(now);
  await documentRules(now);
}

// The booked day passed and the vehicle never reached the workshop: tell
// the owner and Maintenance, once per order (docs/ux/maintenance-cycle-build.md).
export async function workOrderRules(now: Date) {
  const late = await db
    .select({ id: s.workOrders.id, scheduledAt: s.workOrders.scheduledAt })
    .from(s.workOrders)
    .where(and(eq(s.workOrders.status, "assigned"), lt(s.workOrders.scheduledAt, riyadhDayStart(now))));
  if (!late.length) return;
  const told = await db
    .select({ workOrderId: s.notifications.workOrderId })
    .from(s.notifications)
    .where(and(eq(s.notifications.kind, "wo_late"), inArray(s.notifications.workOrderId, late.map((w) => w.id))));
  const done = new Set(told.map((t) => t.workOrderId));
  for (const wo of late) {
    if (done.has(wo.id)) continue;
    await notifyWorkOrder(wo.id, "wo_late", { scheduledAt: wo.scheduledAt?.toISOString() ?? null }, { at: now });
  }
}

// A document expires within 30 days, then within 7: tell the office once
// for each, per expiry date (a renewal moves the date, so the next cycle
// notifies again). A document first seen at ≤ 7 days gets only the 7-day one.
export async function documentRules(now: Date) {
  const today = riyadhDayStart(now);
  const until = new Date(today.getTime() + 30 * 86_400_000);
  const due = await db
    .select({
      id: s.documents.id,
      type: s.documents.type,
      expiresAt: s.documents.expiresAt,
      vehicleBranch: s.vehicles.branchId,
      driverBranch: s.drivers.branchId,
    })
    .from(s.documents)
    .leftJoin(s.vehicles, eq(s.vehicles.id, s.documents.vehicleId))
    .leftJoin(s.drivers, eq(s.drivers.id, s.documents.driverId))
    .where(and(gte(s.documents.expiresAt, today), lte(s.documents.expiresAt, until)));
  if (!due.length) return;
  const told = await db
    .select({ documentId: s.notifications.documentId, kind: s.notifications.kind, data: s.notifications.data })
    .from(s.notifications)
    .where(and(inArray(s.notifications.kind, ["doc_due_30", "doc_due_7"]), inArray(s.notifications.documentId, due.map((d) => d.id))));
  for (const doc of due) {
    const branchId = doc.vehicleBranch ?? doc.driverBranch;
    if (!branchId) continue;
    const expiresAt = doc.expiresAt.toISOString().slice(0, 10);
    const sent = told.filter((t) => t.documentId === doc.id && (t.data as { expiresAt?: string } | null)?.expiresAt === expiresAt);
    const days = Math.round((doc.expiresAt.getTime() - today.getTime()) / 86_400_000);
    const kind = days <= 7 ? "doc_due_7" : "doc_due_30";
    if (sent.some((t) => t.kind === kind || t.kind === "doc_due_7")) continue;
    await notifyDocumentDue({ id: doc.id, type: doc.type, branchId }, kind, { expiresAt, days }, now);
  }
}

// A new day in Riyadh → a fresh dispatch plan, so the demo never goes stale.
async function rollTripsIfNewDay(now: Date) {
  const key = riyadhDayKey(now);
  if ((await getState<string>("trips_day")) === key) return;
  const [vehicles, assignments, users] = await Promise.all([
    db.select().from(s.vehicles),
    db.select().from(s.driverAssignments),
    db.select().from(s.users),
  ]);
  const owner = dispatcherByBranch(users);
  const driverOf = new Map(assignments.filter((a) => !a.endedAt).map((a) => [a.vehicleId, a.driverId]));
  const plan = buildDayPlan(
    vehicles.map((v) => ({
      id: v.id,
      branchId: v.branchId,
      capacityKg: v.capacityKg,
      driverId: driverOf.get(v.id) ?? null,
      runsTrips: v.status === "active",
    })),
    now
  );
  // Yesterday's plan becomes history (P6 reports read it): what was on the
  // road counts as delivered, what never left is cancelled. Unfinished
  // trips that reach into the new day are replaced by the new plan.
  const dayStart = riyadhDayStart(now);
  await db
    .update(s.trips)
    .set({ status: "delivered", deliveredAt: sql`${s.trips.windowEnd}`, podPhoto: true })
    .where(and(lt(s.trips.windowEnd, dayStart), inArray(s.trips.status, ["assigned", "in_progress"])));
  await db
    .update(s.trips)
    .set({ status: "cancelled", needsReassignment: false })
    .where(and(lt(s.trips.windowEnd, dayStart), eq(s.trips.status, "planned")));
  await db.delete(s.trips).where(gte(s.trips.windowEnd, dayStart));
  const owned = plan.map((t) => ({ ...t, ownerUserId: t.status === "delivered" ? null : (owner[t.branchId] ?? null) }));
  for (let i = 0; i < owned.length; i += 200) await db.insert(s.trips).values(owned.slice(i, i + 200));
  const created = queueEvents(owned, now);
  if (created.length) await db.insert(s.shipmentEvents).values(created);
  await setState("trips_day", key);
}

// Is each vehicle out on a trip (silence.ts)? A delivery in progress, or the
// tracker's last known position is on the day's route.
async function onTripCheck(live: Awaited<ReturnType<typeof listLiveVehicles>>) {
  const rows = await db.select({ vehicleId: s.trips.vehicleId }).from(s.trips).where(eq(s.trips.status, "in_progress"));
  const delivering = new Set(rows.map((r) => r.vehicleId));
  return (vehicleId: string) => isOnTrip(delivering.has(vehicleId), live.find((v) => v.id === vehicleId)?.live.phase);
}

// A condition that is true "right now": the tracker is silent for 15 min
// (simulator OFFLINE_AFTER_MS). It opens an incident when it starts (High on
// a trip, Low parked) and closes it with a system note when the signal is back.
async function conditionRules(live: Awaited<ReturnType<typeof listLiveVehicles>>, now: Date) {
  const active = await db
    .select()
    .from(s.incidents)
    .where(
      and(
        inArray(s.incidents.status, ACTIVE_STATUSES),
        inArray(s.incidents.primaryType, ["tracker_offline", "wasl_not_transmitting"]),
        eq(s.incidents.scripted, false)
      )
    );

  const onTrip = await onTripCheck(live);
  for (const v of live) {
    // A WASL incident already covers a silent tracker (same root cause, D13).
    const has = active.some((i) => i.vehicleId === v.id);
    if (v.live.movement === "offline" && !has) {
      await raiseAlert({
        type: "tracker_offline",
        vehicleId: v.id,
        at: now,
        data: { lastSeen: new Date(v.live.lastUpdate).toISOString() },
        context: { onTrip: onTrip(v.id) },
      });
    }
  }

  // Close when the tracker is back.
  for (const inc of active) {
    if (inc.primaryType === "wasl_not_transmitting") continue; // closed by syncCompliance
    const v = live.find((x) => x.id === inc.vehicleId);
    if (!v || v.live.movement === "offline") continue;
    await closeIncident(inc.id, { kind: "auto_cleared", note: "tracker_back" }, SYSTEM);
  }
}

// Check every fill-up that arrived since the last run (D11).
async function fuelRules(now: Date, limits: { consumptionTolerance: number; locationToleranceM: number }) {
  const since = new Date((await getState<string>("fuel_checked_until")) ?? now.toISOString());
  const fresh = await db
    .select()
    .from(s.fuelTransactions)
    .where(and(gt(s.fuelTransactions.at, since), lte(s.fuelTransactions.at, now)));
  for (const tx of fresh) {
    const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, tx.vehicleId));
    const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, tx.vehicleId));
    const flags = checkTransaction(tx, history, vehicle, limits);
    if (flags.length) {
      await raiseAlert({ type: "fuel_anomaly", vehicleId: tx.vehicleId, at: now, data: { transactionId: tx.id, flags } });
    }
  }
  await setState("fuel_checked_until", now.toISOString());
}

// Escalation (Flow 3) runs every tick: server/escalation.ts applies the
// ladder from domain/incident/escalation.ts.

// ---------- compliance (P5, Features.md §8, D6) ----------
// Expired critical documents and long WASL silence are conditions: they
// block the vehicle from new trips while they last and lift when they clear
// (e.g. the document was renewed). WASL silence opens an incident after
// 15 min and blocks after 2 h (domain/incident/silence.ts); the incident
// closes itself when data flows again.
// Exported so a renewal can apply its effect immediately.
export async function syncCompliance(now = new Date()) {
  const snap = await complianceSnapshot(now);
  const activeIds = snap.vehicles.flatMap((r) => r.incidents.map((i) => i.id));
  const activeAlerts = activeIds.length
    ? await db.select({ type: s.alerts.type, vehicleId: s.alerts.vehicleId }).from(s.alerts).where(inArray(s.alerts.incidentId, activeIds))
    : [];
  // Only looked up when a WASL alert is about to fire.
  let onTrip: Awaited<ReturnType<typeof onTripCheck>> | null = null;

  for (const r of snap.vehicles) {
    const v = r.vehicle;
    const covered = (t: s.AlertType) =>
      r.incidents.some((i) => i.primaryType === t) || activeAlerts.some((a) => a.vehicleId === v.id && a.type === t);
    // Every vehicle that can still drive, including one in the workshop
    // (silence is a workshop exception). A written-off one isn't news.
    const watched = v.status !== "out_of_service" && v.status !== "retired";
    let incidentId: string | null = r.incidents[0]?.id ?? null;

    // Expired documents still block the vehicle (below) but don't open an
    // incident: Compliance handles them (docs/ux/incidents.md).
    const silent = r.wasl.status === "not_transmitting";
    if (watched && silent && !covered("wasl_not_transmitting")) {
      onTrip ??= await onTripCheck(await listLiveVehicles(now.getTime()));
      const raised = await raiseAlert({
        type: "wasl_not_transmitting",
        vehicleId: v.id,
        at: now,
        data: { silentMinutes: r.wasl.silentMinutes },
        context: { onTrip: onTrip(v.id) },
      });
      incidentId = raised.incidentId ?? incidentId;
    }

    // Availability follows the rules: active ⇄ blocked.
    const next = availabilityFor(v.status, r.reasons);
    if (next !== v.status) {
      await db.update(s.vehicles).set({ status: next }).where(eq(s.vehicles.id, v.id));
      if (next === "blocked") {
        // A blocked vehicle can't take new trips: the ones not started yet go
        // back to dispatch, like a breakdown (D10). A trip already on the
        // road (in_progress) is never stopped: it finishes.
        const affected = await db
          .select({ id: s.trips.id })
          .from(s.trips)
          .where(and(eq(s.trips.vehicleId, v.id), eq(s.trips.status, "assigned"), gt(s.trips.windowEnd, now)));
        await releaseStops(v.id, affected.map((t) => t.id), incidentId, "blocked", {}, now);
        if (incidentId) await addEvent(incidentId, "action", { action: "vehicle_blocked", tripsReleased: affected.length }, {}, now);
      }
    }

    // Close with a system note when WASL receives data again. ("Tracker
    // offline", with any WASL alert in it, clears in conditionRules.)
    for (const inc of r.incidents) {
      if (inc.scripted || inc.primaryType !== "wasl_not_transmitting" || silent) continue;
      await closeIncident(inc.id, { kind: "auto_cleared", note: "wasl_back" }, SYSTEM);
    }
  }
}

// Overdue services used to be raised as maintenance reports; they now live
// only in the Preventive tab. Close any left over from before.
async function serviceRules() {
  await db.update(s.issues).set({ status: "resolved" }).where(and(like(s.issues.id, "iss-pm-%"), eq(s.issues.status, "open")));
}
