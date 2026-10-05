// Incident lifecycle (docs/ux/incidents.md). The ONLY place that says which
// status can follow which: open (nobody on it) → assigned (one named person)
// → closed (with an outcome). Reassigning keeps it assigned. Closed is final:
// a problem that comes back opens a new incident. The UI reads this to decide
// which buttons to show; the server refuses anything not listed here.
import type { CloseKind, CloseReason, IncidentStatus } from "@/db/schema";

export const incidentTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  open: ["assigned", "closed"],
  assigned: ["assigned", "closed"],
  closed: [],
};

export function canTransition(from: IncidentStatus, to: IncidentStatus) {
  return incidentTransitions[from].includes(to);
}

// Still needs someone: shown in "Needs attention" and counted in the badge.
export const ACTIVE_STATUSES: IncidentStatus[] = ["open", "assigned"];

export function isActive(status: IncidentStatus) {
  return ACTIVE_STATUSES.includes(status);
}

// How an incident ends. Each kind says what it needs: "nothing needed" takes
// a reason from the fixed list, a quick fix takes a note.
export type CloseOutcome =
  | { kind: "no_action"; reason: CloseReason; note?: string }
  | { kind: "quick_fix"; note: string }
  | { kind: "hand_off"; note?: string }
  | { kind: "auto_cleared"; note: string };

export const CLOSE_REASONS: CloseReason[] = ["data_error", "already_fixed", "duplicate", "pressed_by_mistake"];

export function validOutcome(o: { kind: CloseKind; reason?: CloseReason | null; note?: string | null }) {
  if (o.kind === "no_action") return !!o.reason && CLOSE_REASONS.includes(o.reason);
  if (o.kind === "quick_fix" || o.kind === "auto_cleared") return !!o.note?.trim();
  return true;
}

// Where the current time limit starts: the latest assignment gives the new
// assignee a fresh limit (Flow 4); before anyone is on it, the first alert.
// Only for the time limit: the incident's age always counts from openedAt.
export function limitStartsAt(i: { openedAt: Date; assignedAt: Date | null }) {
  return i.assignedAt ?? i.openedAt;
}

// Mean time to resolve (the North Star metric): first alert → closed.
// Always from openedAt, never from assignedAt, so reassigning hides nothing.
export function minutesToResolve(openedAt: Date, closedAt: Date | null) {
  return closedAt ? Math.round((closedAt.getTime() - openedAt.getTime()) / 60_000) : null;
}
