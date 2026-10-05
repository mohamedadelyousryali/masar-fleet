// Who owns an incident, how urgent it is, and how fast someone must pick it up.
// Routing by type means the right person is notified, instead of everyone
// getting everything (the "alert fatigue" problem we're solving).
// This is the rules table in docs/ux/incidents.md, fixed in the product.
import type { AlertType, IssueCategory, Role, Severity } from "@/db/schema";
import { addOfficeMinutes } from "../time/office-hours";
import { isCriticalFaultCode } from "./fault-codes";
import { EMERGENCY_TAKE_MINUTES, isEmergency } from "./sos";

// Each type's base severity and team. routeAlert() refines it with what is
// known when the alert fires (critical fault code, on a trip, report category).
export const ALERT_DEFAULTS: Record<AlertType, { severity: Severity; owner: Role }> = {
  // Fill-up bigger than the tank, station far from the truck, or recent use
  // well over the truck's normal. There's no fuel controller any more: the
  // Ops Manager gives the verdict.
  fuel_anomaly: { severity: "low", owner: "ops_manager" },
  // Engine fault code; critical codes are High (fault-codes.ts).
  fault_code: { severity: "medium", owner: "maintenance" },
  // Tracker / WASL silent for 15 min: one rule (silence.ts). Low when
  // parked, High when the vehicle is out on a trip. Clears itself.
  tracker_offline: { severity: "low", owner: "ops_manager" },
  wasl_not_transmitting: { severity: "low", owner: "ops_manager" },
  // Driver report: the team depends on the category (DRIVER_REPORT_ROUTES).
  driver_issue: { severity: "medium", owner: "maintenance" },
  // Emergencies: critical, in the Ops Manager's queue; the Dispatcher is
  // notified together with them (ALSO_NOTIFY, sos.ts EMERGENCY_ROLES).
  sos: { severity: "critical", owner: "ops_manager" },
  hard_impact: { severity: "critical", owner: "ops_manager" },
};

// Teams told at the same moment as the owning team (SOS: Ops + Dispatcher).
export const ALSO_NOTIFY: Partial<Record<AlertType, Role[]>> = {
  sos: ["dispatcher"],
  hard_impact: ["dispatcher"],
};

// Who a late incident goes to next: the assignee, then the Ops Manager, then
// the Admin (docs/ux/incidents.md, Flow 3). With no Ops Manager, the Admin.
export const ESCALATION_LADDER = ["assignee", "ops_manager", "admin"] as const;

// Driver report → team, by the category the driver picked in the app.
// Vehicle faults go to Maintenance, delivery problems to the Dispatcher,
// police / medical to the Ops Manager as High. "Accident" counts as a
// police matter until the SOS flow takes it over; "Other" goes to the Ops
// Manager, who sees everything and can pass it on.
export const DRIVER_REPORT_ROUTES: Record<IssueCategory, { severity: Severity; owner: Role }> = {
  tire: { severity: "medium", owner: "maintenance" },
  engine: { severity: "medium", owner: "maintenance" },
  brakes: { severity: "medium", owner: "maintenance" },
  fuel_system: { severity: "medium", owner: "maintenance" },
  delivery: { severity: "medium", owner: "dispatcher" },
  police: { severity: "high", owner: "ops_manager" },
  medical: { severity: "high", owner: "ops_manager" },
  accident: { severity: "high", owner: "ops_manager" },
  other: { severity: "medium", owner: "ops_manager" },
};

// A report about the truck itself: it is also a maintenance issue.
export const isVehicleFault = (c: IssueCategory) => DRIVER_REPORT_ROUTES[c].owner === "maintenance";

// What is known about an alert when it fires.
export type AlertContext = {
  faultCode?: string; // fault_code
  onTrip?: boolean; // tracker_offline / wasl_not_transmitting (silence.ts isOnTrip)
  category?: IssueCategory; // driver_issue
};

export type AlertRoute = { severity: Severity; owner: Role; alsoNotify: Role[] };

// The one place that turns "this fired" into severity + team.
export function routeAlert(type: AlertType, ctx: AlertContext = {}): AlertRoute {
  const alsoNotify = ALSO_NOTIFY[type] ?? [];
  const base: AlertRoute = { ...ALERT_DEFAULTS[type], alsoNotify };
  switch (type) {
    case "fault_code":
      return ctx.faultCode && isCriticalFaultCode(ctx.faultCode) ? { ...base, severity: "high" } : base;
    case "tracker_offline":
    case "wasl_not_transmitting":
      return { ...base, severity: ctx.onTrip ? "high" : "low" };
    case "driver_issue":
      return ctx.category ? { ...DRIVER_REPORT_ROUTES[ctx.category], alsoNotify } : base;
    default:
      return base;
  }
}

// Minutes to acknowledge before the incident escalates (D7).
export const SLA_MINUTES: Record<Severity, number> = {
  critical: 5,
  high: 15,
  medium: 30,
  low: 60,
};

// The time limit an incident of this type starts with. Emergencies (SOS, hard
// impact) must be taken within 2 minutes, faster than any other critical.
export function slaMinutesFor(type: AlertType, severity: Severity) {
  return isEmergency(type) ? Math.min(EMERGENCY_TAKE_MINUTES, SLA_MINUTES[severity]) : SLA_MINUTES[severity];
}

// Critical and high run 24/7; low and medium count office hours only
// (domain/time/office-hours.ts), so after hours they wait for the morning.
export const RUNS_24_7: Record<Severity, boolean> = { critical: true, high: true, medium: false, low: false };

// When the time limit runs out, counted from `start` (opened or assigned).
export function slaDueAt(severity: Severity, start: Date, minutes = SLA_MINUTES[severity]) {
  return RUNS_24_7[severity] ? new Date(start.getTime() + minutes * 60_000) : addOfficeMinutes(start, minutes);
}

// The escalation ladder (assignee → Ops Manager → Admin) is in escalation.ts.

const RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
export const maxSeverity = (a: Severity, b: Severity) => (RANK[a] >= RANK[b] ? a : b);
export const severityRank = (s: Severity) => RANK[s];
