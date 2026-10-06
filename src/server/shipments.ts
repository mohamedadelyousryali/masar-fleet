import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import type { BlockReason } from "@/domain/compliance/block-rules";
import { dispatchBlockReasonsFor } from "@/db/queries/compliance";
import { importContext, plannedStopsFor } from "@/db/queries/shipments";
import { checkRows, type RowValues } from "@/domain/dispatch/import";
import { placeById } from "@/db/queries/ops";
import { DEPOTS, DESTINATIONS } from "@/simulator/places";
import { shipmentNo } from "@/domain/dispatch/shipment";
import { addEvent, newId } from "./incidents";
import { sendTemplate } from "./operations";

// Shipments (docs/ux/shipments.md): assign / change vehicle, create, edit,
// cancel (never delete), and a driver's failed delivery. Every change is
// written to the shipment's history.

type Actor = { userId?: string; driverId?: string };

async function currentDriverOf(vehicleId: string) {
  const [a] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.vehicleId, vehicleId), isNull(s.driverAssignments.endedAt)));
  return a?.driverId ?? null;
}

export async function logShipment(tripIds: string[], kind: string, data: Record<string, string | number | null>, actor: Actor = {}, at = new Date()) {
  if (!tripIds.length) return;
  await db.insert(s.shipmentEvents).values(
    tripIds.map((tripId) => ({ id: newId("se"), tripId, at, kind, data, userId: actor.userId ?? null, driverId: actor.driverId ?? null }))
  );
}

// A vehicle went down (workshop, block, incident cover): its stops not yet
// delivered go back to "Needs a vehicle", marked urgent.
export async function releaseStops(vehicleId: string, tripIds: string[], incidentId: string | null, reason: string, actor: Actor = {}, at = new Date()) {
  if (!tripIds.length) return;
  await db
    .update(s.trips)
    .set({ status: "planned", needsReassignment: true, previousVehicleId: vehicleId, vehicleId: null, driverId: null, plannedAt: null, pickupPlannedAt: null, confirmedAt: null, incidentId, startedAt: null })
    .where(and(inArray(s.trips.id, tripIds), inArray(s.trips.status, ["assigned", "in_progress"])));
  await logShipment(tripIds, "vehicle_down", { vehicleId, reason, incidentId }, actor, at);
}

const params = (t: s.Trip) => ({ trip: shipmentNo(t.number), customer_ar: t.customerAr, customer_en: t.customerEn });

// Expected refusals come back as values (Next.js error-handling guide), so
// the dispatcher sees the reason instead of a crash.
export type AssignResult =
  | { ok: true }
  | { ok: false; code: "blocked"; reasons: BlockReason[] }
  | { ok: false; code: "not_available" | "over_capacity" | "no_driver" | "not_open" };

// Assign, or change the vehicle of a shipment that hasn't left yet.
export async function assignShipment(tripId: string, vehicleId: string, actor: Actor): Promise<AssignResult> {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, tripId));
  const [vehicle] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, vehicleId));
  if (!trip || !vehicle) throw new Error("Shipment or vehicle not found");
  if (trip.status !== "planned" && trip.status !== "assigned") return { ok: false, code: "not_open" };
  // Block rules are checked here, on the server, from live data: not from
  // the vehicle's stored status and not only in the UI (P5 exit criterion).
  const blocked = await dispatchBlockReasonsFor(vehicleId);
  if (blocked.length) return { ok: false, code: "blocked", reasons: blocked };
  if (vehicle.status !== "active") return { ok: false, code: "not_available" };
  if (vehicle.capacityKg < trip.weightKg) return { ok: false, code: "over_capacity" };
  const driverId = await currentDriverOf(vehicleId);
  if (!driverId) return { ok: false, code: "no_driver" };
  // Its pickup and drop-off join the vehicle's route where they add the
  // least driving (the detour to the pickup included).
  const planned = await plannedStopsFor(tripId, vehicleId);
  const fromVehicle = trip.vehicleId;

  await db
    .update(s.trips)
    // The dispatcher who assigns it looks after it (Users → hand-over).
    .set({
      vehicleId,
      driverId,
      status: "assigned",
      needsReassignment: false,
      plannedAt: planned.dropAt,
      pickupPlannedAt: planned.pickupAt,
      // Assigned until the driver confirms the "new shipment" card.
      confirmedAt: null,
      ...(fromVehicle && fromVehicle !== vehicleId ? { previousVehicleId: fromVehicle } : {}),
      ...(actor.userId ? { ownerUserId: actor.userId } : {}),
    })
    .where(eq(s.trips.id, tripId));

  await sendTemplate(driverId, "trip_assigned", params(trip), { fromUserId: actor.userId, tripId, incidentId: trip.incidentId ?? undefined, requiresAck: true });
  // Whoever had it before is told it's gone: the driver whose vehicle went
  // down, or the one it was just moved away from.
  const before = fromVehicle ?? (trip.needsReassignment ? trip.previousVehicleId : null);
  if (before && before !== vehicleId) {
    const previousDriver = trip.driverId ?? (await currentDriverOf(before));
    if (previousDriver && previousDriver !== driverId) {
      await sendTemplate(previousDriver, "trip_removed", params(trip), { fromUserId: actor.userId, tripId, requiresAck: true });
    }
  }
  await logShipment([tripId], fromVehicle ? "vehicle_changed" : "assigned", { vehicleId, fromVehicleId: fromVehicle }, actor);
  if (trip.incidentId && trip.needsReassignment) {
    await addEvent(trip.incidentId, "action", { action: "trip_reassigned", tripNumber: trip.number, toVehicleId: vehicleId }, actor);
  }
  return { ok: true };
}

// ---------- create / edit / cancel ----------

export type ShipmentInput = {
  branchId: string;
  customer: string;
  customerRef: string;
  pickupId: string; // "" = branch depot
  destinationId: string;
  addressNote: string;
  windowStart: Date;
  windowEnd: Date;
  weightKg: number;
  cargo: string;
  recipientName: string;
  recipientPhone: string;
};
export type ShipmentError = "customer" | "place" | "window" | "weight" | "phone" | "duplicate_ref";
export type ShipmentResult = { ok: true; id: string } | { ok: false; code: ShipmentError } | { ok: false; code: "not_open" | "has_vehicle" };

const branchPlaces = (branchId: string) => [DEPOTS[branchId], ...(DESTINATIONS[branchId] ?? [])].filter(Boolean);

function check(input: Pick<ShipmentInput, "branchId" | "destinationId" | "pickupId" | "windowStart" | "windowEnd" | "weightKg" | "recipientPhone">): ShipmentError | null {
  const ids = branchPlaces(input.branchId).map((p) => p.id);
  if (!ids.includes(input.destinationId) || (input.pickupId && !ids.includes(input.pickupId)) || input.pickupId === input.destinationId) return "place";
  if (Number.isNaN(input.windowStart.getTime()) || Number.isNaN(input.windowEnd.getTime()) || input.windowEnd <= input.windowStart) return "window";
  if (!Number.isFinite(input.weightKg) || input.weightKg <= 0 || input.weightKg > 40_000) return "weight";
  if (input.recipientPhone && !/^(\+?966|0)?5\d{8}$/.test(input.recipientPhone.replace(/[\s-]/g, ""))) return "phone";
  return null;
}

// A customer ref names one order: no two open shipments share it.
async function refTaken(ref: string, exceptId?: string) {
  const r = ref.trim().toLowerCase();
  if (!r) return false;
  const rows = await db
    .select({ id: s.trips.id, ref: s.trips.customerRef, status: s.trips.status })
    .from(s.trips)
    .where(sql`lower(${s.trips.customerRef}) = ${r}`);
  return rows.some((x) => x.id !== exceptId && x.status !== "cancelled");
}

export async function createShipment(input: ShipmentInput, actor: Actor, source: "form" | "import" = "form"): Promise<ShipmentResult> {
  if (!input.customer.trim()) return { ok: false, code: "customer" };
  const err = check(input);
  if (err) return { ok: false, code: err };
  if (await refTaken(input.customerRef)) return { ok: false, code: "duplicate_ref" };
  const id = newId("t");
  // One name for the customer, shown in both languages as typed.
  await db.insert(s.trips).values({
    id,
    branchId: input.branchId,
    customerAr: input.customer.trim(),
    customerEn: input.customer.trim(),
    customerRef: input.customerRef.trim() || null,
    pickupId: input.pickupId || null,
    destinationId: input.destinationId,
    addressNote: input.addressNote.trim() || null,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    weightKg: Math.round(input.weightKg),
    cargo: input.cargo.trim() || null,
    recipientName: input.recipientName.trim() || null,
    recipientPhone: input.recipientPhone.trim() || null,
    status: "planned",
    ownerUserId: actor.userId ?? null,
  });
  await logShipment([id], source === "import" ? "imported" : "created", {}, actor);
  return { ok: true, id };
}

// Import (Flow 6): the rows are checked again here with fresh data (the
// browser's check is only a preview); the valid ones are created.
// Every row sent is checked; the valid ones are created and the rest are
// kept, server-side, for the person who imported them ("N rows from the last
// import weren't imported") until they fix and import them or delete them.
export type ImportRow = { rowNumber: number; values: RowValues };
export async function importShipments(rows: ImportRow[], fileName: string, userId: string, now = new Date()) {
  const actor = { userId };
  const checked = checkRows(rows.map((r) => r.values), await importContext(now));
  const ids: string[] = [];
  const failed: ImportRow[] = [];
  for (const [i, row] of checked.entries()) {
    const res = row.parsed ? await createShipment(row.parsed, actor, "import") : null;
    if (res?.ok) ids.push(res.id);
    else failed.push(rows[i]);
  }
  await db.delete(s.importPending).where(eq(s.importPending.userId, userId));
  if (failed.length) {
    await db.insert(s.importPending).values(
      failed.map((r) => ({ id: newId("ip"), userId, createdAt: now, fileName, rowNumber: r.rowNumber, values: r.values }))
    );
  }
  return { imported: ids.length, failed: failed.length };
}

export async function deletePendingImport(userId: string) {
  await db.delete(s.importPending).where(eq(s.importPending.userId, userId));
}

// Inline edit in the list: only a shipment without a vehicle (one with a
// driver is changed on its page, so the driver gets a change card).
// One field at a time (the cell being edited); the others keep their values.
export type QuickEdit = Partial<{ from: string; to: string; weightKg: number; customerRef: string }>;
export async function quickEditShipment(id: string, patch: QuickEdit, actor: Actor): Promise<ShipmentResult> {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, id));
  if (!trip) throw new Error("Shipment not found");
  const hhmm = (d: Date) => new Date(d.getTime() + 3 * 3_600_000).toISOString().slice(11, 16);
  const input = {
    from: patch.from ?? hhmm(trip.windowStart),
    to: patch.to ?? hhmm(trip.windowEnd),
    weightKg: patch.weightKg ?? trip.weightKg,
    customerRef: patch.customerRef ?? trip.customerRef ?? "",
  };
  if (trip.vehicleId || trip.status !== "planned") return { ok: false, code: "has_vehicle" };
  const day = new Date(trip.windowStart.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
  const windowStart = new Date(`${day}T${input.from}:00+03:00`);
  const windowEnd = new Date(`${day}T${input.to}:00+03:00`);
  if (Number.isNaN(windowStart.getTime()) || Number.isNaN(windowEnd.getTime()) || windowEnd <= windowStart || windowEnd <= new Date()) return { ok: false, code: "window" };
  if (!Number.isFinite(input.weightKg) || input.weightKg <= 0 || input.weightKg > 40_000) return { ok: false, code: "weight" };
  const customerRef = input.customerRef.trim() || null;
  if (customerRef && (await refTaken(customerRef, id))) return { ok: false, code: "duplicate_ref" };
  const fields = [
    ...(windowStart.getTime() !== trip.windowStart.getTime() || windowEnd.getTime() !== trip.windowEnd.getTime() ? ["time"] : []),
    ...(Math.round(input.weightKg) !== trip.weightKg ? ["cargo"] : []),
    ...(customerRef !== trip.customerRef ? ["ref"] : []),
  ];
  if (!fields.length) return { ok: true, id };
  await db.update(s.trips).set({ windowStart, windowEnd, weightKg: Math.round(input.weightKg), customerRef }).where(eq(s.trips.id, id));
  await logShipment([id], "edited", { fields: fields.join(",") }, actor);
  return { ok: true, id };
}

export type ShipmentEdit = Pick<ShipmentInput, "destinationId" | "addressNote" | "windowStart" | "windowEnd" | "weightKg" | "cargo" | "recipientName" | "recipientPhone">;

export async function editShipment(id: string, input: ShipmentEdit, actor: Actor): Promise<ShipmentResult> {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, id));
  if (!trip) throw new Error("Shipment not found");
  if (trip.status !== "planned" && trip.status !== "assigned") return { ok: false, code: "not_open" };
  const err = check({ ...input, branchId: trip.branchId, pickupId: trip.pickupId ?? "" });
  if (err) return { ok: false, code: err };
  const next = {
    destinationId: input.destinationId,
    addressNote: input.addressNote.trim() || null,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    weightKg: Math.round(input.weightKg),
    cargo: input.cargo.trim() || null,
    recipientName: input.recipientName.trim() || null,
    recipientPhone: input.recipientPhone.trim() || null,
  };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => {
    const a = trip[k];
    const b = next[k];
    return a instanceof Date && b instanceof Date ? a.getTime() !== b.getTime() : a !== b;
  });
  if (!changed.length) return { ok: true, id };
  await db.update(s.trips).set(next).where(eq(s.trips.id, id));
  // A new time or address moves the stop within its route.
  if (trip.vehicleId) {
    const planned = await plannedStopsFor(id, trip.vehicleId);
    await db.update(s.trips).set({ plannedAt: planned.dropAt, pickupPlannedAt: planned.pickupAt }).where(eq(s.trips.id, id));
  }
  // Group the fields the way the office edits them: time, address, cargo, contact.
  const groups = [
    ...new Set(
      changed.map((k) =>
        k === "windowStart" || k === "windowEnd" ? "time" : k === "destinationId" || k === "addressNote" ? "address" : k === "recipientName" || k === "recipientPhone" ? "contact" : "cargo"
      )
    ),
  ];
  await logShipment([id], "edited", { fields: groups.join(",") }, actor);
  // The driver gets a change card (full screen until confirmed).
  if (trip.driverId) {
    const place = placeById(next.destinationId);
    await sendTemplate(
      trip.driverId,
      "shipment_changed",
      { ...params(trip), place_ar: place?.nameAr ?? "", place_en: place?.nameEn ?? "" },
      { fromUserId: actor.userId, tripId: id, requiresAck: true }
    );
  }
  return { ok: true, id };
}

export type CancelResult = { ok: true } | { ok: false; code: "reason" | "not_open" };

export async function cancelShipment(id: string, reason: string, actor: Actor): Promise<CancelResult> {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, id));
  if (!trip) throw new Error("Shipment not found");
  if (!reason.trim()) return { ok: false, code: "reason" };
  if (trip.status === "delivered" || trip.status === "cancelled") return { ok: false, code: "not_open" };
  await db
    .update(s.trips)
    .set({ status: "cancelled", cancelReason: reason.trim(), needsReassignment: false, vehicleId: null, driverId: null, plannedAt: null })
    .where(eq(s.trips.id, id));
  await logShipment([id], "cancelled", { reason: reason.trim(), vehicleId: trip.vehicleId }, actor);
  if (trip.driverId) await sendTemplate(trip.driverId, "shipment_cancelled", params(trip), { fromUserId: actor.userId, tripId: id, requiresAck: true });
  return { ok: true };
}

// ---------- driver app ----------

export const FAIL_REASONS = ["customer_closed", "refused", "wrong_address", "no_access"] as const;
export type FailReason = (typeof FAIL_REASONS)[number];

export async function setShipmentProgress(tripId: string, driverId: string, to: "in_progress" | "delivered") {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, tripId));
  if (!trip || trip.driverId !== driverId) throw new Error("Not your shipment");
  const now = new Date();
  if (to === "in_progress" && trip.status === "assigned") {
    await db.update(s.trips).set({ status: "in_progress", startedAt: now }).where(eq(s.trips.id, tripId));
    await logShipment([tripId], "started", {}, { driverId }, now);
  }
  if (to === "delivered" && trip.status === "in_progress") {
    await db.update(s.trips).set({ status: "delivered", deliveredAt: now, podPhoto: true }).where(eq(s.trips.id, tripId));
    await logShipment([tripId], "delivered", {}, { driverId }, now);
  }
}

// The driver couldn't deliver: the shipment goes back to "Needs a vehicle"
// with the driver's reason, and the office decides (another try, or cancel).
export async function failDelivery(tripId: string, driverId: string, reason: FailReason) {
  const [trip] = await db.select().from(s.trips).where(eq(s.trips.id, tripId));
  if (!trip || trip.driverId !== driverId) throw new Error("Not your shipment");
  if (trip.status !== "in_progress" && trip.status !== "assigned") return;
  await db
    .update(s.trips)
    .set({ status: "planned", failReason: reason, previousVehicleId: trip.vehicleId, vehicleId: null, driverId: null, plannedAt: null, pickupPlannedAt: null, confirmedAt: null, startedAt: null, needsReassignment: false })
    .where(eq(s.trips.id, tripId));
  await logShipment([tripId], "delivery_failed", { reason, vehicleId: trip.vehicleId }, { driverId });
}
