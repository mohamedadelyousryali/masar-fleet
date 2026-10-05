// Where a shipment stands, in the words the Shipments page uses
// (docs/ux/shipments.md). Pure: no database.

export type Bucket = "delivered" | "on_the_way" | "not_started" | "late" | "cancelled" | "failed";
// Why a shipment is waiting for a vehicle.
export type NeedsWhy = "new" | "vehicle_down" | "delivery_failed";

type Row = {
  status: "planned" | "assigned" | "in_progress" | "delivered" | "failed" | "cancelled";
  vehicleId: string | null;
  windowEnd: Date;
  needsReassignment: boolean;
  failReason: string | null;
};

export function shipmentState(t: Row, now: number) {
  const open = t.status === "planned" || t.status === "assigned" || t.status === "in_progress";
  const late = open && t.windowEnd.getTime() < now;
  const bucket: Bucket =
    t.status === "delivered"
      ? "delivered"
      : t.status === "cancelled"
        ? "cancelled"
        : t.status === "failed"
          ? "failed"
          : late
            ? "late"
            : t.status === "in_progress"
              ? "on_the_way"
              : "not_started";
  const needsVehicle = t.status === "planned" && !t.vehicleId;
  const why: NeedsWhy | null = !needsVehicle ? null : t.needsReassignment ? "vehicle_down" : t.failReason ? "delivery_failed" : "new";
  return { bucket, late, needsVehicle, why };
}

// The list's quick filters (chips and progress-bar segments).
export const FILTERS = ["needs", "late", "on_the_way", "not_started", "delivered", "all"] as const;
export type Filter = (typeof FILTERS)[number];

export function matchesFilter(state: ReturnType<typeof shipmentState>, f: Filter, why?: string) {
  switch (f) {
    case "needs":
      return state.needsVehicle && (!why || state.why === why);
    case "late":
      return state.late;
    case "on_the_way":
      return state.bucket === "on_the_way";
    case "not_started":
      return state.bucket === "not_started";
    case "delivered":
      return state.bucket === "delivered";
    default:
      return true;
  }
}

// Urgent (its vehicle went down) first, then failed deliveries, then by
// when the customer expects it.
const URGENCY: Record<NeedsWhy, number> = { vehicle_down: 0, delivery_failed: 1, new: 2 };
export function needsOrder(a: { state: { why: NeedsWhy | null }; windowEnd: Date }, b: { state: { why: NeedsWhy | null }; windowEnd: Date }) {
  return URGENCY[a.state.why ?? "new"] - URGENCY[b.state.why ?? "new"] || a.windowEnd.getTime() - b.windowEnd.getTime();
}

export const shipmentNo = (n: number) => `SH-${n}`;
