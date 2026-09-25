// Work order lifecycle (diagram D9) and its effect on the vehicle (D6).
import type { VehicleStatus, WorkOrderStatus } from "@/db/schema";

export const workOrderTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  open: ["assigned", "cancelled"],
  assigned: ["in_progress", "cancelled"],
  in_progress: ["waiting_parts", "completed"],
  waiting_parts: ["in_progress"],
  completed: ["closed", "in_progress"],
  closed: [],
  cancelled: [],
};

export function canMoveWorkOrder(from: WorkOrderStatus, to: WorkOrderStatus) {
  return workOrderTransitions[from].includes(to);
}

// The vehicle is off the road from check-in until the supervisor closes the
// order. That window is the downtime metric.
export function vehicleStatusFor(woStatus: WorkOrderStatus, current: VehicleStatus): VehicleStatus {
  if (["in_progress", "waiting_parts", "completed"].includes(woStatus)) return "in_maintenance";
  if (woStatus === "closed" && current === "in_maintenance") return "active";
  return current;
}

export function downtimeHours(startedAt: Date | null, closedAt: Date | null, now: Date) {
  if (!startedAt) return 0;
  return +(((closedAt ?? now).getTime() - startedAt.getTime()) / 3_600_000).toFixed(1);
}
