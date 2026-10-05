// Escalation (docs/ux/incidents.md, Flow 3). Pure: the engine calls these
// every tick with the incident and who is on staff, and applies the result.
//
// The ladder: the holder (the assignee, or the team while nobody took it)
// → Ops Manager → Admin. One step per missed time limit; it stops as soon as
// someone acts. The Admin is the last step and is reminded every time limit
// until someone takes it. No Ops Manager in the company → straight to Admin.
// Critical and high opened after hours skip the team: the Ops Manager is the
// on-call person. Push and in-app only, never SMS.
import type { IncidentStatus, Role, Severity } from "@/db/schema";
import { isOfficeHours, officeMinutesBetween } from "../time/office-hours";
import { RUNS_24_7, SLA_MINUTES, slaDueAt } from "./routing";

// escalationLevel values: who has been told so far.
export const LEVEL = { holder: 0, opsManager: 1, admin: 2 } as const;
export type EscalationLevel = (typeof LEVEL)[keyof typeof LEVEL];

// The role notified at each step above the holder.
export const LEVEL_ROLE: Record<number, Role> = { [LEVEL.opsManager]: "ops_manager", [LEVEL.admin]: "admin" };

// Escalation alerts go by push and in-app. Never SMS (SMS is only the
// driver's offline SOS fallback).
export const ESCALATION_CHANNELS = ["push", "in_app"] as const;
export type Channel = (typeof ESCALATION_CHANNELS)[number];

// Who the company has right now, for this incident's branch.
export type Staff = { hasOpsManager: boolean };

export type EscalationState = {
  status: IncidentStatus;
  severity: Severity;
  slaMinutes: number;
  openedAt: Date;
  assignedAt: Date | null;
  // When the assignee first acted on the current assignment (null = not yet).
  actedAt: Date | null;
  escalationLevel: number;
  // When the current escalation step (or the last Admin reminder) started.
  escalatedAt: Date | null;
  // The team, and the assignee's role if someone is named.
  ownerRole: Role;
  assigneeRole: Role | null;
};

// The holder's role: the named assignee, otherwise the team.
const holderRole = (i: Pick<EscalationState, "ownerRole" | "assigneeRole" | "status">) =>
  i.status === "assigned" && i.assigneeRole ? i.assigneeRole : i.ownerRole;

// One step up from `level`. The Ops Manager step is skipped when nobody
// holds that role, or when the holder already is the Ops Manager (or the
// Admin): telling them again isn't a step up. The Admin is the top.
export function nextLevel(level: number, holder: Role, staff: Staff): EscalationLevel {
  if (level >= LEVEL.opsManager) return LEVEL.admin;
  if (!staff.hasOpsManager || holder === "ops_manager" || holder === "admin") return LEVEL.admin;
  return LEVEL.opsManager;
}

// Is someone expected to act, with a clock running? An open incident nobody
// took, or an assigned one whose assignee hasn't acted yet. Closed, or
// assigned and acted on: nobody is waiting, nothing escalates.
export function clockRunning(i: Pick<EscalationState, "status" | "actedAt">) {
  if (i.status === "open") return true;
  return i.status === "assigned" && !i.actedAt;
}

// When the current step started: the last escalation step, else when it was
// assigned, else when it opened. A severity upgrade keeps this start and
// only shortens slaMinutes.
export function stepStartedAt(i: Pick<EscalationState, "status" | "openedAt" | "assignedAt" | "escalatedAt">) {
  return i.escalatedAt ?? (i.status === "assigned" && i.assignedAt ? i.assignedAt : i.openedAt);
}

type Clock = Pick<EscalationState, "status" | "actedAt" | "severity" | "slaMinutes" | "openedAt" | "assignedAt" | "escalatedAt">;

// When the person holding it now runs out of time, or null if nobody is
// waiting. Low and medium count office hours only (slaDueAt). This is the
// one deadline the engine and the incident pages both read.
export function escalationDueAt(i: Clock): Date | null {
  if (!clockRunning(i)) return null;
  return slaDueAt(i.severity, stepStartedAt(i), i.slaMinutes);
}

// Time left on the current step, for the pages: office minutes for low and
// medium (so a Thursday-evening incident doesn't show "3,000 min"), real
// minutes for critical and high. Negative once passed; null if nobody is waiting.
export function minutesLeft(i: Clock, now: Date) {
  const due = escalationDueAt(i);
  if (!due) return null;
  const officeOnly = !RUNS_24_7[i.severity];
  const ms = due.getTime() - now.getTime();
  // Passed → at least -1; running → round up, so "0 min left" never shows.
  const minutes = ms <= 0 ? Math.min(-1, Math.floor(ms / 60_000)) : officeOnly ? Math.max(1, officeMinutesBetween(now, due)) : Math.ceil(ms / 60_000);
  // Low/medium outside office hours: the clock is paused until the morning.
  return { minutes, dueAt: due, paused: officeOnly && due > now && !isOfficeHours(now) };
}

export type EscalationDecision =
  | { kind: "wait"; dueAt: Date | null }
  | {
      kind: "escalate";
      // Steps climbed now, in order (usually one; more if ticks were missed).
      climbed: EscalationLevel[];
      // An Admin reminder is owed now (missed reminders aren't replayed).
      remind: boolean;
      level: EscalationLevel;
      // The start of the new step: the moment the last missed limit ran out.
      escalatedAt: Date;
    };

// What the engine should do with this incident at `now`. Each missed limit
// is one step up; the next limit counts from the moment the previous one ran
// out, so a late tick doesn't give anyone extra time. Once at the Admin,
// every further missed limit is one reminder, but a backlog of missed
// reminders (the server was down) is sent as one.
export function decideEscalation(i: EscalationState, now: Date, staff: Staff): EscalationDecision {
  const dueAt = escalationDueAt(i);
  if (!dueAt || dueAt > now) return { kind: "wait", dueAt };
  const holder = holderRole(i);
  let level = Math.min(i.escalationLevel, LEVEL.admin) as EscalationLevel;
  let start = stepStartedAt(i);
  const climbed: EscalationLevel[] = [];
  let remind = false;
  for (let guard = 0; guard < 10_000; guard++) {
    const due = slaDueAt(i.severity, start, i.slaMinutes);
    if (due > now) break;
    start = due;
    if (level < LEVEL.admin) {
      level = nextLevel(level, holder, staff);
      climbed.push(level);
    } else {
      remind = true;
    }
  }
  // Just told the Admin: no reminder on top in the same tick.
  return { kind: "escalate", climbed, remind: remind && !climbed.length, level, escalatedAt: start };
}

// Where a new incident starts on the ladder. During office hours, or for low
// and medium, with its team (level 0). Critical and high opened after hours
// go straight to the Ops Manager, or the Admin if there is none. When the
// team already is the Ops Manager, they are that on-call person: level 0.
export function initialLevel(severity: Severity, ownerRole: Role, at: Date, staff: Staff): EscalationLevel {
  if (!RUNS_24_7[severity] || isOfficeHours(at)) return LEVEL.holder;
  if (ownerRole === "ops_manager" && staff.hasOpsManager) return LEVEL.holder;
  if (ownerRole === "admin") return LEVEL.holder;
  return staff.hasOpsManager ? LEVEL.opsManager : LEVEL.admin;
}

// A related alert joined with a higher severity: the incident keeps its
// start and takes the shorter time limit. If it now runs 24/7 and it's after
// hours, it also moves straight to the on-call Ops Manager (never down).
export function onSeverityUpgrade(
  i: Pick<EscalationState, "slaMinutes" | "escalationLevel" | "ownerRole" | "status">,
  severity: Severity,
  at: Date,
  staff: Staff
) {
  const slaMinutes = Math.min(i.slaMinutes, SLA_MINUTES[severity]);
  const start = i.status === "open" ? initialLevel(severity, i.ownerRole, at, staff) : LEVEL.holder;
  return { severity, slaMinutes, escalationLevel: Math.max(i.escalationLevel, start) as EscalationLevel };
}

// Which role a team's incident goes to first when nobody acts (Settings shows it).
export const firstEscalation = (team: Role, staff: Staff = { hasOpsManager: true }) =>
  LEVEL_ROLE[nextLevel(LEVEL.holder, team, staff)];
