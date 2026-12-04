import type { BadgeTone } from "@/components/atoms/badge";

// The badge tone of every status in the product, so a color always means the
// same thing: success = good to go · info = being handled · warning = act soon
// · danger = stopped · neutral = inactive. Domain data for the Badge atom
// (docs/design-system/03-components/atoms/badge.md), kept out of the atom.

export const vehicleStatusTone = {
  active: "success",
  in_maintenance: "info",
  blocked: "danger",
  out_of_service: "neutral",
  retired: "neutral",
} as const satisfies Record<string, BadgeTone>;

export const driverStatusTone = {
  on_duty: "success",
  off_duty: "neutral",
  on_leave: "info",
} as const satisfies Record<string, BadgeTone>;

export const expiryTone = {
  valid: "success",
  expiring: "warning",
  expired: "danger",
} as const satisfies Record<string, BadgeTone>;

export const severityTone = {
  critical: "danger",
  high: "danger",
  medium: "warning",
  low: "neutral",
} as const satisfies Record<string, BadgeTone>;

// Amber = waiting for an owner · red = nobody took it in time · blue = someone is on it · green = done.
export const incidentStatusTone = {
  open: "warning",
  assigned: "info",
  closed: "neutral",
} as const satisfies Record<string, BadgeTone>;

// An active incident that already climbed the escalation ladder shows red.
export const incidentTone = (i: { status: keyof typeof incidentStatusTone; escalationLevel: number }): BadgeTone =>
  i.status !== "closed" && i.escalationLevel > 0 ? "danger" : incidentStatusTone[i.status];

export const workOrderTone = {
  open: "warning",
  assigned: "info",
  in_progress: "info",
  repairing: "info",
  waiting_parts: "warning",
  completed: "success",
  closed: "neutral",
  cancelled: "neutral",
} as const satisfies Record<string, BadgeTone>;

export const tripTone = {
  planned: "warning",
  assigned: "neutral",
  in_progress: "info",
  delivered: "success",
  failed: "danger",
  cancelled: "neutral",
} as const satisfies Record<string, BadgeTone>;
