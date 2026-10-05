// How long the person holding an incident has left before it climbs the
// escalation ladder (docs/ux/incidents.md, "Time limits" and Flow 3). Shown
// on the incident page and in the list. Read from the same clock the engine
// escalates on (escalation.ts escalationDueAt), so the page never disagrees
// with what the engine does. Pure.
import { isOfficeHours, officeMinutesBetween } from "../time/office-hours";
import { escalationDueAt, type EscalationState } from "./escalation";
import { RUNS_24_7 } from "./routing";

export type TimeLeft = {
  dueAt: Date;
  // Minutes until the limit (negative once it has passed). Low and medium
  // count office minutes only.
  minutes: number;
  breached: boolean;
  // Low / medium outside office hours: the clock waits for the morning.
  paused: boolean;
};

type Clock = Pick<EscalationState, "status" | "actedAt" | "severity" | "slaMinutes" | "openedAt" | "assignedAt" | "escalatedAt">;

// The clock runs from when the incident opened, was assigned, or climbed a
// step. Null when nobody is waiting: closed, or the assignee already acted.
export function timeLeft(i: Clock, now: Date): TimeLeft | null {
  const dueAt = escalationDueAt(i);
  if (!dueAt) return null;
  const officeOnly = !RUNS_24_7[i.severity];
  const breached = now.getTime() >= dueAt.getTime();
  const span = officeOnly
    ? breached
      ? officeMinutesBetween(dueAt, now)
      : officeMinutesBetween(now, dueAt)
    : Math.round(Math.abs(dueAt.getTime() - now.getTime()) / 60_000);
  return { dueAt, minutes: breached ? -span : span, breached, paused: officeOnly && !breached && !isOfficeHours(now) };
}
