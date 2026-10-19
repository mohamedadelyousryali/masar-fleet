// Where a shipment stands, in the words the Shipments page uses
// (docs/ux/shipments.md). Pure: no database.

export type Bucket = "delivered" | "on_the_way" | "not_started" | "late" | "cancelled" | "failed";
// Why a shipment is waiting for a vehicle.
export type NeedsWhy = "new" | "vehicle_down" | "delivery_failed";

// The one status a row shows (docs/ux/shipments.md, "Status").
export type Status = "needs" | "vehicle_down" | "delivery_failed" | "assigned" | "confirmed" | "on_the_way" | "delivered" | "cancelled" | "late" | "failed";

type Row = {
  status: "planned" | "assigned" | "in_progress" | "delivered" | "failed" | "cancelled";
  vehicleId: string | null;
  windowEnd: Date;
  needsReassignment: boolean;
  failReason: string | null;
  confirmedAt?: Date | null;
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
  // One status per row. A shipment whose vehicle went down or whose delivery
  // failed keeps that (it says what to do); otherwise a closed window wins.
  const status: Status =
    t.status === "delivered"
      ? "delivered"
      : t.status === "cancelled"
        ? "cancelled"
        : t.status === "failed"
          ? "failed"
          : why === "vehicle_down" || why === "delivery_failed"
            ? why
            : late
              ? "late"
              : needsVehicle
                ? "needs"
                : t.status === "in_progress"
                  ? "on_the_way"
                  : t.confirmedAt
                    ? "confirmed"
                    : "assigned";
  return { bucket, late, needsVehicle, why, status };
}

export const STATUS_TONE: Record<Status, "success" | "info" | "warning" | "danger" | "neutral"> = {
  needs: "warning",
  vehicle_down: "danger",
  delivery_failed: "warning",
  assigned: "neutral",
  confirmed: "info",
  on_the_way: "info",
  delivered: "success",
  cancelled: "neutral",
  late: "danger",
  failed: "danger",
};

// The four stat tiles are the list's filters.
export const FILTERS = ["needs", "down", "late", "delivered", "all"] as const;
export type Filter = (typeof FILTERS)[number];

export function matchesFilter(state: ReturnType<typeof shipmentState>, f: Filter) {
  switch (f) {
    case "needs":
      return state.needsVehicle;
    case "down":
      return state.why === "vehicle_down";
    case "late":
      return state.late;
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
