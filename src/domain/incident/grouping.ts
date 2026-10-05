// Alert → incident grouping (diagram D13). The product's core idea:
// related alerts about the same vehicle become ONE problem with one owner.
import type { AlertType, IncidentStatus } from "@/db/schema";
import { isActive } from "./lifecycle";

export const GROUPING_WINDOW_MS = 30 * 60_000;

// Alert types that usually share a root cause. Fuel use going up and an
// engine fault code on the same truck are very likely one problem.
const RELATED: AlertType[][] = [
  ["fuel_anomaly", "fault_code", "driver_issue"],
  // A silent tracker is also why WASL stops receiving data: one root cause.
  ["tracker_offline", "wasl_not_transmitting"],
  // A hard impact and an SOS from the same truck are the same emergency.
  ["sos", "hard_impact"],
];

export function areRelated(a: AlertType, b: AlertType) {
  return RELATED.some((group) => group.includes(a) && group.includes(b));
}

// Still opened as incidents when the vehicle is in the workshop: a silent
// tracker (the workshop can't fix what it doesn't know about) and emergencies.
export const WORKSHOP_EXCEPTIONS: AlertType[] = ["tracker_offline", "wasl_not_transmitting", "sos", "hard_impact"];

type OpenIncident = { id: string; vehicleId: string; primaryType: AlertType; status: IncidentStatus; openedAt: Date };

export type GroupingDecision =
  | { kind: "attach"; incidentId: string }
  | { kind: "new" }
  // The vehicle is in the workshop: the alert goes on its open work order.
  | { kind: "work_order"; workOrderId: string };

export function decideGrouping(
  alert: { vehicleId: string; type: AlertType; firedAt: Date },
  incidents: OpenIncident[],
  // The open work order of a vehicle that is in the workshop (null when it isn't).
  workshopOrderId: string | null
): GroupingDecision {
  const match = incidents.find(
    (i) =>
      i.vehicleId === alert.vehicleId &&
      isActive(i.status) &&
      areRelated(i.primaryType, alert.type) &&
      alert.firedAt.getTime() - i.openedAt.getTime() <= GROUPING_WINDOW_MS
  );
  if (match) return { kind: "attach", incidentId: match.id };
  // A vehicle already in the workshop will trip sensors; the mechanics need
  // to see it on the work order, but it isn't a new problem for the office.
  if (workshopOrderId && !WORKSHOP_EXCEPTIONS.includes(alert.type)) return { kind: "work_order", workOrderId: workshopOrderId };
  return { kind: "new" };
}
