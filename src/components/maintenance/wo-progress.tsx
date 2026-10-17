// Where a work order is in its lifecycle and what has to happen next. Shared
// by the WO page and the board panel; read-only, the buttons live below it.
import { Check } from "lucide-react";
import type { getWorkOrder } from "@/db/queries/ops";
import type { WorkOrderStatus } from "@/db/schema";
import { quoteLevel } from "@/domain/maintenance/work-order";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { cn } from "@/lib/utils";

type WorkOrder = NonNullable<Awaited<ReturnType<typeof getWorkOrder>>>;
type Limits = { approvalSar: number; financeApprovalSar: number };

const STEPS = ["open", "assigned", "in_progress", "repairing", "completed", "closed"] as const satisfies WorkOrderStatus[];

export function nextStepText(wo: WorkOrder, limits: Limits, mt: MaintenanceDictionary, locale: Locale) {
  const f = mt.flow;
  const who = mt.phase2.levels[quoteLevel(wo, limits)];
  const quoted = wo.quotePartsSar !== null || wo.quoteLaborSar !== null;
  switch (wo.status) {
    case "open":
      return f.open;
    case "assigned":
      return wo.scheduledAt
        ? fill(f.booked, {
            day: wo.scheduledAt.toLocaleDateString(locale === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "short" }),
          })
        : f.assigned;
    case "in_progress":
      if (!quoted) return f.quote;
      if (wo.approval === "pending") return fill(f.pending, { who });
      if (wo.approval === "rejected") return mt.phase2.rejectedNext;
      return f.ready;
    case "repairing":
    case "waiting_parts":
      // The final bill went over the quote: it waits here for approval.
      if (wo.approval === "pending" && wo.costSar !== null) return fill(f.overrun, { who });
      if (wo.approval === "rejected") return mt.phase2.rejectedNext;
      return wo.status === "repairing" ? f.repairing : f.waiting_parts;
    case "completed":
      if (wo.approval === "pending") return fill(f.overrun, { who });
      if (wo.approval === "rejected") return mt.phase2.rejectedNext;
      return f.completed;
    case "cancelled":
      return f.cancelled;
    default:
      return null;
  }
}

// `hideNext`: the WO page says the next step in its action card instead.
export function WoProgress({ wo, limits, mt, locale, hideNext }: { wo: WorkOrder; limits: Limits; mt: MaintenanceDictionary; locale: Locale; hideNext?: boolean }) {
  const current = STEPS.indexOf((wo.status === "waiting_parts" ? "repairing" : wo.status) as (typeof STEPS)[number]);
  const cancelled = wo.status === "cancelled";
  const next = hideNext ? null : nextStepText(wo, limits, mt, locale);
  const waiting = wo.approval === "pending" || wo.approval === "rejected";
  return (
    <div className="flex flex-col gap-4" data-testid="wo-progress">
      {/* Same names as the board's columns; labels wrap in the narrow panel,
          and below that it scrolls rather than letting them collide. */}
      <div className="-m-1 overflow-x-auto p-1">
      <ol className="grid min-w-[26rem] grid-cols-6 gap-1" aria-label={mt.flow.next}>
        {STEPS.map((st, idx) => {
          const done = !cancelled && idx < current;
          const now = !cancelled && idx === current;
          return (
            <li
              key={st}
              className={cn(
                "relative flex min-w-0 flex-col items-center gap-1.5",
                idx > 0 && "before:absolute before:end-[calc(50%+0.875rem)] before:top-3 before:h-px before:w-[calc(100%-1.75rem+0.25rem)]",
                idx > 0 && (done || now ? "before:bg-brand-solid" : "before:bg-(--color-border-default)")
              )}
              aria-current={now ? "step" : undefined}
            >
              <span
                className={cn(
                  "relative flex size-6 shrink-0 items-center justify-center rounded-full border bg-surface text-caption tabular-nums",
                  done && "border-brand bg-brand-solid text-on-brand",
                  now && "border-brand bg-[color-mix(in_oklab,var(--color-bg-brand-solid)_10%,var(--color-bg-surface))] font-semibold text-brand ring-medium ring-brand/20",
                  !done && !now && "text-tertiary"
                )}
              >
                {done ? <Check className="icon-size-sm" /> : idx + 1}
              </span>
              <span className={cn("text-center text-body leading-tight text-balance [overflow-wrap:anywhere]", now ? "font-medium text-default" : "text-tertiary")}>{mt.flow.steps[st]}</span>
            </li>
          );
        })}
      </ol>
      </div>
      {next && (
        <p
          className={cn("rounded-lg px-3 py-2 text-body", cancelled ? "bg-neutral-subtle text-tertiary" : waiting ? "bg-warning-solid/10" : "bg-brand-solid/5")}
          data-testid="wo-next"
        >
          {!cancelled && <span className="me-1 font-medium">{mt.flow.next}:</span>}
          {next}
        </p>
      )}
    </div>
  );
}
