// Work order lifecycle (diagram D9) and its effect on the vehicle (D6).
import type { QuoteApproval, VehicleStatus, WorkOrderStatus } from "@/db/schema";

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

// Stages on the Maintenance page (docs/ux/maintenance.md): what someone has
// to do next, not the raw status.
export const STAGES = ["needs_workshop", "waiting_checkin", "in_workshop", "to_approve", "history"] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(status: WorkOrderStatus): Stage {
  if (status === "open") return "needs_workshop";
  if (status === "assigned") return "waiting_checkin";
  if (status === "in_progress" || status === "waiting_parts") return "in_workshop";
  if (status === "completed") return "to_approve";
  return "history";
}

export type MoveCheck = { ok: true } | { ok: false; code: "not_allowed" | "cost_required" | "reason_required" | "approval_pending" };

// Rules on top of the lifecycle: closing needs the cost, cancelling a reason,
// and a repair can't be marked done while its quote waits for (or was refused by) Finance.
export function checkMove(
  from: WorkOrderStatus,
  to: WorkOrderStatus,
  input: { cost: number | null; reason?: string; approval?: QuoteApproval | null }
): MoveCheck {
  if (!canMoveWorkOrder(from, to)) return { ok: false, code: "not_allowed" };
  if (to === "completed" && (input.approval === "pending" || input.approval === "rejected")) return { ok: false, code: "approval_pending" };
  if (to === "closed" && (input.cost === null || !Number.isFinite(input.cost) || input.cost < 0)) return { ok: false, code: "cost_required" };
  if (to === "cancelled" && !input.reason?.trim()) return { ok: false, code: "reason_required" };
  return { ok: true };
}

// A quote at or above the limit (Settings → Alert rules) waits for Finance;
// under it, the workshop goes on.
export function approvalFor(total: number, limitSar: number): QuoteApproval | null {
  return total >= limitSar ? "pending" : null;
}

// The workshop said it'd be ready by now and the vehicle is still in.
export function isLate(etaAt: Date | null, status: WorkOrderStatus, now: Date) {
  return !!etaAt && ["assigned", "in_progress", "waiting_parts"].includes(status) && etaAt.getTime() < now.getTime();
}
