// Who owns an incident, how urgent it is, and how fast someone must pick it up.
// Routing by type means the right person is notified, instead of everyone
// getting everything (the "alert fatigue" problem we're solving).
import type { AlertType, Role, Severity } from "@/db/schema";
import { addOfficeMinutes } from "../time/office-hours";

export const ALERT_DEFAULTS: Record<AlertType, { severity: Severity; owner: Role }> = {
  // There's no fuel controller any more: the Ops Manager gives the fuel verdict.
  fuel_anomaly: { severity: "high", owner: "ops_manager" },
  fault_code: { severity: "medium", owner: "maintenance" },
  tracker_offline: { severity: "medium", owner: "ops_manager" },
  // WASL silence stops a vehicle from working: high, owned by the ops manager.
  wasl_not_transmitting: { severity: "high", owner: "ops_manager" },
  driver_issue: { severity: "medium", owner: "maintenance" },
  // Emergencies: critical, to the Ops Manager (the Dispatcher is told too,
  // in the SOS flow).
  sos: { severity: "critical", owner: "ops_manager" },
  hard_impact: { severity: "critical", owner: "ops_manager" },
};

// Told at the same time as the owning team (SOS: Ops Manager + Dispatcher).
export const ALSO_NOTIFY: Partial<Record<AlertType, Role[]>> = {
  sos: ["dispatcher"],
  hard_impact: ["dispatcher"],
};

// Who a late incident goes to next: the assignee, then the Ops Manager, then
// the Admin (docs/ux/incidents.md, Flow 3). With no Ops Manager, the Admin.
export const ESCALATION_LADDER = ["assignee", "ops_manager", "admin"] as const;

// Minutes to acknowledge before the incident escalates (D7).
export const SLA_MINUTES: Record<Severity, number> = {
  critical: 5,
  high: 15,
  medium: 30,
  low: 60,
};

// Critical and high run 24/7; low and medium count office hours only
// (domain/time/office-hours.ts), so after hours they wait for the morning.
export const RUNS_24_7: Record<Severity, boolean> = { critical: true, high: true, medium: false, low: false };

// When the time limit runs out, counted from `start` (opened or assigned).
export function slaDueAt(severity: Severity, start: Date, minutes = SLA_MINUTES[severity]) {
  return RUNS_24_7[severity] ? new Date(start.getTime() + minutes * 60_000) : addOfficeMinutes(start, minutes);
}

// Escalation goes one step up the chain: the team → Ops Manager → Admin.
export const ESCALATE_TO: Partial<Record<Role, Role>> = {
  dispatcher: "ops_manager",
  maintenance: "ops_manager",
  ops_manager: "admin",
};

const RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
export const maxSeverity = (a: Severity, b: Severity) => (RANK[a] >= RANK[b] ? a : b);
export const severityRank = (s: Severity) => RANK[s];
