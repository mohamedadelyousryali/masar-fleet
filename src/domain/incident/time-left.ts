// How long the person holding an incident has left before its time limit
// runs out (docs/ux/incidents.md, "Time limits"). Shown on the incident page
// and in the list, in every active state. Pure.
import type { IncidentStatus, Severity } from "@/db/schema";
import { isOfficeHours, officeMinutesBetween } from "../time/office-hours";
import { RUNS_24_7, slaDueAt } from "./routing";

export type TimeLeft = {
  dueAt: Date;
  // Minutes until the limit (negative once it has passed). Low and medium
  // count office minutes only.
  minutes: number;
  breached: boolean;
  // Low / medium outside office hours: the clock waits for the morning.
  paused: boolean;
};

// The clock starts when the incident opens, and restarts when someone is
// assigned (assignedAt). Closed incidents have no time limit.
export function timeLeft(
  i: { status: IncidentStatus; severity: Severity; slaMinutes: number; openedAt: Date; assignedAt: Date | null },
  now: Date
): TimeLeft | null {
  if (i.status === "closed") return null;
  const start = i.status === "assigned" && i.assignedAt ? i.assignedAt : i.openedAt;
  const dueAt = slaDueAt(i.severity, start, i.slaMinutes);
  const officeOnly = !RUNS_24_7[i.severity];
  const breached = now.getTime() >= dueAt.getTime();
  const span = officeOnly
    ? breached
      ? officeMinutesBetween(dueAt, now)
      : officeMinutesBetween(now, dueAt)
    : Math.round(Math.abs(dueAt.getTime() - now.getTime()) / 60_000);
  return { dueAt, minutes: breached ? -span : span, breached, paused: officeOnly && !isOfficeHours(now) };
}
