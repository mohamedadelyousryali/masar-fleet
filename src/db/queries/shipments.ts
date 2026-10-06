import "server-only";
import { and, desc, eq, gte, isNotNull, lt } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { pickupStopId, suggestFor, type Candidate } from "@/domain/dispatch/suggest";
import { riyadhDayStart } from "@/domain/dispatch/day-plan";
import { bestInsertion, DAY_END_H, peakLoad, timeRoute } from "@/domain/dispatch/route";
import { shipmentState, type NeedsWhy } from "@/domain/dispatch/shipment";
import { DEPOTS, DESTINATIONS } from "@/simulator/places";
import type { ImportContext } from "@/domain/dispatch/import";
import { listLiveVehicles } from "./fleet";
import { complianceSnapshot } from "./compliance";
import { placeById } from "./ops";

// Shipments (docs/ux/shipments.md): the customer's orders, and the routes
// (one vehicle + driver + day, an ordered list of stops) that carry them.
// The table is still called "trips"; every row is one shipment.

const DAY = 86_400_000;
const OPEN_STOP: s.Trip["status"][] = ["assigned", "in_progress"];
export const routeOrder = (a: s.Trip, b: s.Trip) =>
  (a.plannedAt ?? a.windowStart).getTime() - (b.plannedAt ?? b.windowStart).getTime();
const pointOf = (placeId: string) => {
  const p = placeById(placeId);
  return p ? { lat: p.lat, lng: p.lng } : null;
};
// Where a shipment is picked up: its own pickup, else the branch depot.
export const pickupOf = (t: { pickupId: string | null; branchId: string }) =>
  (t.pickupId ? placeById(t.pickupId) : null) ?? DEPOTS[t.branchId] ?? null;

// Every vehicle as a route that might take one more stop: where it is now,
// what it still has to deliver today (in route order) and whether it may
// take work at all. `skip` leaves one shipment out of the routes (when it
// is being moved or edited, it must not count against itself).
async function routeCandidates(now: Date, skip?: string) {
  const dayStart = riyadhDayStart(now);
  const [trips, live, drivers, compliance] = await Promise.all([
    db.select().from(s.trips).where(gte(s.trips.windowEnd, dayStart)),
    listLiveVehicles(now.getTime()),
    db.select().from(s.drivers),
    complianceSnapshot(now),
  ]);
  // Block rules (P5): the same reasons the server checks when assigning.
  const blocked = (vehicleId: string) => {
    const row = compliance.vehicles.find((r) => r.vehicle.id === vehicleId);
    return row ? row.reasons.length + row.driverReasons.length > 0 : false;
  };
  const wentDown = new Set(trips.filter((t) => t.needsReassignment && t.status === "planned").map((t) => t.previousVehicleId));
  const candidates: (Candidate & { vehicle: (typeof live)[number] })[] = live
    .filter((v) => v.driver)
    .map((v) => {
      const stops = trips.filter((t) => t.id !== skip && t.vehicleId === v.id && OPEN_STOP.includes(t.status)).sort(routeOrder);
      const driver = drivers.find((d) => d.id === v.driver!.id);
      return {
        vehicle: v,
        vehicleId: v.id,
        driverId: v.driver!.id,
        branchId: v.branchId,
        capacityKg: v.capacityKg,
        // A vehicle whose stops were just taken off it (it went down) isn't
        // offered either, even while its status still reads active.
        available: v.status === "active" && driver?.status !== "on_leave" && !wentDown.has(v.id),
        docsValid: !blocked(v.id),
        origin: { lat: v.live.lat, lng: v.live.lng },
        startAt: now,
        stops: routeStops(stops, now, dayStart),
        firstIsUnderway: stops[0]?.status === "in_progress",
      };
    });
  return { trips, candidates, dayEnd: new Date(dayStart.getTime() + DAY_END_H * 3_600_000) };
}
type Ctx = Awaited<ReturnType<typeof routeCandidates>>;

// A vehicle's remaining shipments as stops: a pickup it still has to make
// (added after it left) and then each drop-off, in route order.
function routeStops(trips: s.Trip[], now: Date, dayStart: Date) {
  const dayEnd = new Date(dayStart.getTime() + DAY);
  const stops: Candidate["stops"] = [];
  const timed: { at: number; stop: Candidate["stops"][number] }[] = [];
  for (const t of trips) {
    const drop = pointOf(t.destinationId);
    if (!drop) continue;
    timed.push({
      at: (t.plannedAt ?? t.windowStart).getTime(),
      stop: { id: t.id, placeId: t.destinationId, ...drop, windowStart: t.windowStart, windowEnd: t.windowEnd, kind: "drop", kg: t.weightKg },
    });
    const pickup = pickupOf(t);
    if (t.status === "assigned" && t.pickupPlannedAt && pickup) {
      timed.push({
        at: t.pickupPlannedAt.getTime(),
        stop: { id: pickupStopId(t.id), placeId: pickup.id, lat: pickup.lat, lng: pickup.lng, windowStart: now, windowEnd: dayEnd, kind: "pickup", kg: t.weightKg },
      });
    }
  }
  for (const x of timed.sort((a, b) => a.at - b.at)) stops.push(x.stop);
  return stops;
}

function shipmentForSuggest(trip: s.Trip) {
  const point = pointOf(trip.destinationId);
  const pickup = pickupOf(trip);
  if (!point || !pickup) return null;
  return { ...trip, point, pickup: { placeId: pickup.id, lat: pickup.lat, lng: pickup.lng }, dropPlaceId: trip.destinationId };
}

function suggestionsFor(trip: s.Trip, ctx: Ctx) {
  const sh = shipmentForSuggest(trip);
  if (!sh) return [];
  return suggestFor(sh, ctx.candidates, ctx.dayEnd).map((sg) => ({
    ...sg,
    vehicle: ctx.candidates.find((c) => c.vehicleId === sg.vehicleId)!.vehicle,
  }));
}
// Manual pick: only vehicles that may take work (blocked ones never show).
function manualFor(trip: s.Trip, ctx: Ctx) {
  return ctx.candidates
    .filter((c) => c.available && c.docsValid && c.branchId === trip.branchId && c.vehicleId !== trip.previousVehicleId && c.vehicleId !== trip.vehicleId)
    .map((c) => ({ id: c.vehicleId, plateLetters: c.vehicle.plateLetters, plateNumber: c.vehicle.plateNumber, driver: c.vehicle.driver! }));
}

// Where a vehicle's route would take this shipment (its pickup, then its
// drop-off): the assign and edit actions use it to give both stops their
// place (planned times) in the route.
export async function plannedStopsFor(tripId: string, vehicleId: string, now = new Date()) {
  const ctx = await routeCandidates(now, tripId);
  const trip = ctx.trips.find((t) => t.id === tripId);
  const c = ctx.candidates.find((x) => x.vehicleId === vehicleId);
  const sh = trip && shipmentForSuggest(trip);
  if (!trip || !c || !sh) return { pickupAt: null, dropAt: null };
  const drop = { id: trip.id, ...sh.point, windowStart: trip.windowStart, windowEnd: trip.windowEnd, kg: trip.weightKg };
  const pickup = { id: pickupStopId(trip.id), lat: sh.pickup.lat, lng: sh.pickup.lng, windowStart: now, windowEnd: ctx.dayEnd, kg: trip.weightKg };
  const from = c.firstIsUnderway ? 1 : 0;
  // The dispatcher may overrule the suggestion; the stops then go where they
  // add the least driving even if the window or the load doesn't fit.
  const late = new Date(ctx.dayEnd.getTime() + DAY);
  const ins =
    bestInsertion(c.origin, c.startAt, c.stops, pickup, drop, c.capacityKg, ctx.dayEnd, from) ??
    bestInsertion(c.origin, c.startAt, c.stops, { ...pickup, windowEnd: late }, { ...drop, windowEnd: late }, Number.MAX_SAFE_INTEGER, late, from);
  return { pickupAt: ins?.pickupAt ?? null, dropAt: ins?.arrive ?? null };
}

// Each vehicle's stops for the day in route order: "stop X of Y" and ETAs.
function routesOf(trips: s.Trip[], ctx: Ctx | null) {
  const byVehicle = new Map<string, s.Trip[]>();
  for (const t of trips) {
    if (!t.vehicleId || t.status === "cancelled") continue;
    byVehicle.set(t.vehicleId, [...(byVehicle.get(t.vehicleId) ?? []), t]);
  }
  for (const list of byVehicle.values()) list.sort(routeOrder);
  const eta = new Map<string, Date>();
  for (const c of ctx?.candidates ?? []) for (const e of timeRoute(c.origin, c.startAt, c.stops).etas) eta.set(e.id, e.arrive);
  return { byVehicle, eta };
}

// One day of shipments with everything the list shows. Suggestions and live
// ETAs only exist for today.
export async function listShipments(dayKey: string | null, now = new Date()) {
  const today = riyadhDayStart(now);
  const dayStart = dayKey ? new Date(`${dayKey}T00:00:00+03:00`) : today;
  const isToday = dayStart.getTime() === today.getTime();
  const ctx = isToday ? await routeCandidates(now) : null;
  const [trips, vehicles, drivers] = await Promise.all([
    ctx
      ? Promise.resolve(ctx.trips.filter((t) => t.windowStart.getTime() < dayStart.getTime() + DAY))
      : db
          .select()
          .from(s.trips)
          .where(and(gte(s.trips.windowEnd, dayStart), lt(s.trips.windowStart, new Date(dayStart.getTime() + DAY)))),
    db.select().from(s.vehicles),
    db.select().from(s.drivers),
  ]);
  const routes = routesOf(trips, ctx);
  const rows = trips.map((t) => {
    const route = t.vehicleId ? (routes.byVehicle.get(t.vehicleId) ?? []) : [];
    const st = shipmentState(t, now.getTime());
    const needs = st.needsVehicle;
    return {
      ...t,
      state: st,
      place: placeById(t.destinationId),
      pickup: pickupOf(t),
      vehicle: vehicles.find((v) => v.id === t.vehicleId) ?? null,
      driver: drivers.find((d) => d.id === t.driverId) ?? null,
      previousVehicle: vehicles.find((v) => v.id === t.previousVehicleId) ?? null,
      stop: route.length ? { index: route.findIndex((x) => x.id === t.id) + 1, count: route.length } : null,
      eta: routes.eta.get(t.id) ?? null,
      suggestions: needs && ctx ? suggestionsFor(t, ctx) : [],
    };
  });

  const counted = rows.filter((r) => r.status !== "cancelled");
  const progress = {
    total: counted.length,
    delivered: counted.filter((r) => r.state.bucket === "delivered").length,
    onTheWay: counted.filter((r) => r.state.bucket === "on_the_way").length,
    notStarted: counted.filter((r) => r.state.bucket === "not_started").length,
    late: counted.filter((r) => r.state.bucket === "late").length,
  };
  const needsRows = rows.filter((r) => r.state.needsVehicle);
  // Free = may take work and its route leaves at least an hour before the day ends.
  const free = (ctx?.candidates ?? [])
    .filter((c) => c.available && c.docsValid)
    .map((c) => ({ c, finish: timeRoute(c.origin, c.startAt, c.stops).finish }))
    .filter(({ finish }) => ctx!.dayEnd.getTime() - finish.getTime() >= 60 * 60_000)
    .map(({ c, finish }) => ({ ...c.vehicle, stopsLeft: c.stops.length, spareKg: c.capacityKg - peakLoad(c.stops), freeFrom: finish }));

  return {
    isToday,
    dayStart,
    rows,
    progress,
    needs: {
      total: needsRows.length,
      noVehicle: needsRows.filter((r) => r.state.why !== "vehicle_down").length,
      vehicleDown: needsRows.filter((r) => r.state.why === "vehicle_down").length,
    },
    free,
    vehicles: vehicles.filter((v) => v.status !== "retired"),
    routes: routes.byVehicle,
  };
}
export type ShipmentRow = Awaited<ReturnType<typeof listShipments>>["rows"][number];
export type { NeedsWhy };

// One shipment with its route, suggestions, driver reports and history.
export async function getShipment(id: string, now = new Date()) {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, id));
  if (!trip) return null;
  const today = riyadhDayStart(now);
  const isToday = trip.windowEnd >= today && trip.windowStart.getTime() < today.getTime() + DAY;
  const ctx = isToday ? await routeCandidates(now) : null;
  const [vehicles, drivers, users, events, messages, incident] = await Promise.all([
    db.select().from(s.vehicles),
    db.select().from(s.drivers),
    db.select({ id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users),
    db.select().from(s.shipmentEvents).where(eq(s.shipmentEvents.tripId, id)).orderBy(s.shipmentEvents.at),
    db.select().from(s.messages).where(eq(s.messages.tripId, id)).orderBy(desc(s.messages.createdAt)),
    trip.incidentId
      ? db.select({ id: s.incidents.id, number: s.incidents.number }).from(s.incidents).where(eq(s.incidents.id, trip.incidentId))
      : Promise.resolve([]),
  ]);
  const routeTrips = trip.vehicleId
    ? (ctx?.trips ?? (await db.select().from(s.trips).where(eq(s.trips.vehicleId, trip.vehicleId)))).filter(
        (t) => t.vehicleId === trip.vehicleId && t.windowEnd >= riyadhDayStart(trip.windowStart) && t.windowStart.getTime() < riyadhDayStart(trip.windowStart).getTime() + DAY
      )
    : [];
  const routes = routesOf(routeTrips, ctx);
  const route = trip.vehicleId ? (routes.byVehicle.get(trip.vehicleId) ?? []) : [];
  const st = shipmentState(trip, now.getTime());
  return {
    ...trip,
    state: st,
    isToday,
    place: placeById(trip.destinationId),
    pickup: pickupOf(trip),
    vehicle: vehicles.find((v) => v.id === trip.vehicleId) ?? null,
    driver: drivers.find((d) => d.id === trip.driverId) ?? null,
    previousVehicle: vehicles.find((v) => v.id === trip.previousVehicleId) ?? null,
    stop: route.length ? { index: route.findIndex((x) => x.id === trip.id) + 1, count: route.length } : null,
    eta: routes.eta.get(trip.id) ?? null,
    suggestions: ctx && (st.needsVehicle || trip.status === "assigned") ? suggestionsFor(trip, ctx).filter((sg) => sg.vehicleId !== trip.vehicleId) : [],
    manual: ctx && (st.needsVehicle || trip.status === "assigned") ? manualFor(trip, ctx) : [],
    events: events.map((e) => ({
      ...e,
      user: users.find((u) => u.id === e.userId) ?? null,
      byDriver: drivers.find((d) => d.id === e.driverId) ?? null,
    })),
    driverReports: messages.filter((m) => m.fromDriver),
    plates: Object.fromEntries(vehicles.map((v) => [v.id, `${v.plateNumber} ${v.plateLetters}`])) as Record<string, string>,
    incident: incident[0] ?? null,
  };
}
export type ShipmentDetail = NonNullable<Awaited<ReturnType<typeof getShipment>>>;

// What an import is checked against: branches, their places, and the
// customer refs already used by shipments that aren't cancelled.
export async function importContext(now = new Date()): Promise<ImportContext> {
  const [branches, refs] = await Promise.all([
    db.select({ id: s.branches.id, nameAr: s.branches.nameAr, nameEn: s.branches.nameEn }).from(s.branches),
    db.select({ ref: s.trips.customerRef, status: s.trips.status }).from(s.trips).where(isNotNull(s.trips.customerRef)),
  ]);
  const places = Object.entries(DEPOTS).flatMap(([branchId, depot]) => [
    { id: depot.id, branchId, nameAr: depot.nameAr, nameEn: depot.nameEn, depot: true },
    ...(DESTINATIONS[branchId] ?? []).map((p) => ({ id: p.id, branchId, nameAr: p.nameAr, nameEn: p.nameEn, depot: false })),
  ]);
  return { now, branches, places, existingRefs: refs.filter((r) => r.status !== "cancelled").map((r) => r.ref!) };
}

// Rows of this person's last import that weren't imported yet.
export async function pendingImport(userId: string) {
  return db.select().from(s.importPending).where(eq(s.importPending.userId, userId)).orderBy(s.importPending.rowNumber);
}

// A vehicle's route for today: its stops in order, with what's done.
export async function vehicleRouteToday(vehicleId: string, now = new Date()) {
  const rows = await db
    .select()
    .from(s.trips)
    .where(and(eq(s.trips.vehicleId, vehicleId), gte(s.trips.windowEnd, riyadhDayStart(now))));
  const stops = rows.filter((t) => t.status !== "cancelled").sort(routeOrder);
  const next = stops.find((t) => t.status === "assigned");
  return stops.map((t) => ({
    ...t,
    place: placeById(t.destinationId),
    pickup: pickupOf(t),
    stage: (t.status === "delivered"
      ? "delivered"
      : t.status === "in_progress"
        ? "on_the_way"
        : t.id === next?.id
          ? "next"
          : t.status === "failed"
            ? "failed"
            : "later") as "delivered" | "on_the_way" | "next" | "later" | "failed",
  }));
}
