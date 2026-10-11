import { cn } from "@/lib/utils";

// Semantic tones, backed by status tokens in globals.css. Every status in
// the product maps to one of these five, so color always means the same thing:
// ok = good to go · info = being handled · warn = act soon · danger = stopped · neutral = inactive
export type Tone = "ok" | "info" | "warn" | "danger" | "neutral";

const TONE: Record<Tone, string> = {
  ok: "bg-success-subtle text-success-subtle-foreground",
  info: "bg-info-subtle text-info-subtle-foreground",
  warn: "bg-warning-subtle text-warning-subtle-foreground",
  danger: "bg-danger-subtle text-danger-subtle-foreground",
  neutral: "bg-muted text-muted-foreground",
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE[tone],
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

export const vehicleStatusTone = {
  active: "ok",
  in_maintenance: "info",
  blocked: "danger",
  out_of_service: "neutral",
  retired: "neutral",
} as const satisfies Record<string, Tone>;

export const driverStatusTone = {
  on_duty: "ok",
  off_duty: "neutral",
  on_leave: "info",
} as const satisfies Record<string, Tone>;

export const expiryTone = {
  valid: "ok",
  expiring: "warn",
  expired: "danger",
} as const satisfies Record<string, Tone>;

export const severityTone = {
  critical: "danger",
  high: "danger",
  medium: "warn",
  low: "neutral",
} as const satisfies Record<string, Tone>;

// Amber = waiting for an owner · red = nobody took it in time · blue = someone is on it · green = done.
export const incidentStatusTone = {
  open: "warn",
  assigned: "info",
  closed: "neutral",
} as const satisfies Record<string, Tone>;

// An active incident that already climbed the escalation ladder shows red.
export const incidentTone = (i: { status: keyof typeof incidentStatusTone; escalationLevel: number }): Tone =>
  i.status !== "closed" && i.escalationLevel > 0 ? "danger" : incidentStatusTone[i.status];

export const workOrderTone = {
  open: "warn",
  assigned: "info",
  in_progress: "info",
  repairing: "info",
  waiting_parts: "warn",
  completed: "ok",
  closed: "neutral",
  cancelled: "neutral",
} as const satisfies Record<string, Tone>;

export const tripTone = {
  planned: "warn",
  assigned: "neutral",
  in_progress: "info",
  delivered: "ok",
  failed: "danger",
  cancelled: "neutral",
} as const satisfies Record<string, Tone>;
