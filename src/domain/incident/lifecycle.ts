// Incident lifecycle (diagram D7). The ONLY place that says which status
// can follow which. The UI reads it to decide which buttons to show; the
// server refuses any transition not listed here.
import type { IncidentStatus } from "@/db/schema";

export const incidentTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  open: ["acknowledged", "escalated", "dismissed"],
  escalated: ["acknowledged", "dismissed"],
  acknowledged: ["in_progress", "resolved", "dismissed"],
  in_progress: ["resolved"],
  resolved: ["closed", "in_progress"], // "problem came back" reopens it
  closed: [],
  dismissed: [],
};

export function canTransition(from: IncidentStatus, to: IncidentStatus) {
  return incidentTransitions[from].includes(to);
}

// Still needs someone: shown in "Needs attention" and counted in the badge.
export const ACTIVE_STATUSES: IncidentStatus[] = ["open", "escalated", "acknowledged", "in_progress"];

export function isActive(status: IncidentStatus) {
  return ACTIVE_STATUSES.includes(status);
}

// Mean time to resolve (the North Star metric): detection → resolved.
export function minutesToResolve(openedAt: Date, resolvedAt: Date | null) {
  return resolvedAt ? Math.round((resolvedAt.getTime() - openedAt.getTime()) / 60_000) : null;
}
