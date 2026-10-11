// Work order lifecycle (diagram D9) and its effect on the vehicle (D6).
import type { QuoteApproval, Role, VehicleStatus, WorkOrderStatus } from "@/db/schema";
import { standardPrice } from "./preventive";

// open → sent to workshop (assigned) → checked in, diagnosis + quote
// (in_progress) → repairing ⇄ waiting parts → done (completed) → closed.
// Cancel (with a reason) at any step before done. Before repair starts the
// order can be sent to another workshop (assigned again), e.g. after a
// refused quote.
export const workOrderTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  open: ["assigned", "cancelled"],
  assigned: ["assigned", "in_progress", "cancelled"],
  in_progress: ["assigned", "repairing", "cancelled"],
  repairing: ["waiting_parts", "completed", "cancelled"],
  waiting_parts: ["repairing", "cancelled"],
  completed: ["closed", "repairing"],
  closed: [],
  cancelled: [],
};

const OFF_ROAD: WorkOrderStatus[] = ["in_progress", "repairing", "waiting_parts", "completed"];
export const isOffRoad = (s: WorkOrderStatus) => OFF_ROAD.includes(s);

export function canMoveWorkOrder(from: WorkOrderStatus, to: WorkOrderStatus) {
  return workOrderTransitions[from].includes(to);
}

// The vehicle is off the road from check-in until the supervisor closes the
// order. That window is the downtime metric.
export function vehicleStatusFor(woStatus: WorkOrderStatus, current: VehicleStatus): VehicleStatus {
  if (isOffRoad(woStatus)) return "in_maintenance";
  if (woStatus === "closed" && current === "in_maintenance") return "active";
  return current;
}

export function downtimeHours(startedAt: Date | null, closedAt: Date | null, now: Date) {
  if (!startedAt) return 0;
  return +(((closedAt ?? now).getTime() - startedAt.getTime()) / 3_600_000).toFixed(1);
}

// Stages on the Maintenance page (docs/ux/maintenance.md): what someone has
// to do next, not the raw status.
export const STAGES = ["needs_workshop", "waiting_checkin", "diagnosis", "repairing", "to_close", "history"] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(status: WorkOrderStatus): Stage {
  if (status === "open") return "needs_workshop";
  if (status === "assigned") return "waiting_checkin";
  if (status === "in_progress") return "diagnosis";
  if (status === "repairing" || status === "waiting_parts") return "repairing";
  if (status === "completed") return "to_close";
  return "history";
}

export type MoveCode = "not_allowed" | "cost_required" | "reason_required" | "approval_pending" | "quote_required" | "overrun";
export type MoveCheck = { ok: true } | { ok: false; code: MoveCode };

// Rules on top of the lifecycle: the repair starts only on a quote that
// needs no approval or got it; closing needs the cost; cancelling a reason.
export function checkMove(
  from: WorkOrderStatus,
  to: WorkOrderStatus,
  input: { cost: number | null; reason?: string; approval?: QuoteApproval | null; quoted?: boolean }
): MoveCheck {
  if (!canMoveWorkOrder(from, to)) return { ok: false, code: "not_allowed" };
  if (to === "repairing" && from === "in_progress") {
    if (!input.quoted) return { ok: false, code: "quote_required" };
    if (input.approval === "pending" || input.approval === "rejected") return { ok: false, code: "approval_pending" };
  }
  // Pending, or refused after the final cost went over the quote.
  if (to === "closed" && (input.approval === "pending" || input.approval === "rejected")) return { ok: false, code: "approval_pending" };
  if (to === "closed" && (input.cost === null || !Number.isFinite(input.cost) || input.cost < 0)) return { ok: false, code: "cost_required" };
  if (to === "cancelled" && !input.reason?.trim()) return { ok: false, code: "reason_required" };
  return { ok: true };
}

// Who has to approve a quote. A repair under approvalSar, or a preventive
// order at or under its standard price, goes straight on (null).
export type ApprovalLevel = "ops" | "finance";
export function approvalLevel(
  total: number,
  limits: { approvalSar: number; financeApprovalSar: number },
  standardSar?: number | null
): ApprovalLevel | null {
  if (standardSar ? total <= standardSar : total < limits.approvalSar) return null;
  return total >= limits.financeApprovalSar ? "finance" : "ops";
}

export function approvalFor(
  total: number,
  limits: { approvalSar: number; financeApprovalSar: number },
  standardSar?: number | null
): QuoteApproval | null {
  return approvalLevel(total, limits, standardSar) ? "pending" : null;
}

// The level a work order's current quote needs (ops when it's under the
// limits but still waiting, e.g. after an overrun).
export function quoteLevel(
  wo: { kind: string | null; serviceKeys: string[] | null; quotePartsSar: number | null; quoteLaborSar: number | null },
  limits: { approvalSar: number; financeApprovalSar: number }
): ApprovalLevel {
  const total = (wo.quotePartsSar ?? 0) + (wo.quoteLaborSar ?? 0);
  return approvalLevel(total, limits, wo.kind === "preventive" ? standardPrice(wo.serviceKeys) : null) ?? "ops";
}

// Ops-level quotes: the Ops manager; Finance-level: Finance. Admin both.
export function canApproveLevel(role: Role, level: ApprovalLevel | null) {
  if (!level) return false;
  if (role === "admin") return true;
  return level === "ops" ? role === "ops_manager" : role === "finance";
}

// The final cost went past the approved quote by more than the margin:
// it goes back for approval before the order can close.
export function isOverrun(cost: number, quote: number | null, overrunPct: number) {
  return quote !== null && quote > 0 && cost > quote * (1 + overrunPct / 100);
}

// The workshop said it'd be ready by now and the vehicle is still in.
export function isLate(etaAt: Date | null, status: WorkOrderStatus, now: Date) {
  return !!etaAt && ["assigned", "in_progress", "repairing", "waiting_parts"].includes(status) && etaAt.getTime() < now.getTime();
}
