import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

// The one event history (docs/design-system/03-components/molecules/timeline.md).
// What happened, oldest first, on a line at the start edge with a dot per
// event: a shipment's stops, an incident's escalations. The dot's tone says
// what kind of event it is; the text and the time say the rest.

export const TIMELINE_TONES = ["brand", "success", "warning", "danger", "neutral"] as const;
export type TimelineTone = (typeof TIMELINE_TONES)[number];

const DOT: Record<TimelineTone, string> = {
  brand: "bg-brand-solid",
  success: "bg-success-solid",
  warning: "bg-warning-solid",
  danger: "bg-danger-solid",
  neutral: "bg-(--color-text-tertiary)",
};

/** The list: a line along the start edge. */
export function Timeline({ className, ...props }: ComponentProps<"ol">) {
  return <ol data-slot="timeline" className={cn("relative border-s ps-5", className)} {...props} />;
}

/** One event: its dot on the line, then whatever the event says (text, then a <time>). */
export function TimelineItem({ tone = "brand", className, children }: { tone?: TimelineTone; className?: string; children: ReactNode }) {
  return (
    <li className={cn("mb-3 last:mb-0", className)}>
      <span aria-hidden className={cn("absolute -start-1.5 mt-1.5 size-3 rounded-full border-medium border-(--color-bg-surface)", DOT[tone])} />
      {children}
    </li>
  );
}
