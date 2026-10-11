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
      return f.repairing;
    case "waiting_parts":
      return f.waiting_parts;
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

export function WoProgress({ wo, limits, mt, locale, compact = false }: { wo: WorkOrder; limits: Limits; mt: MaintenanceDictionary; locale: Locale; compact?: boolean }) {
  const current = STEPS.indexOf((wo.status === "waiting_parts" ? "repairing" : wo.status) as (typeof STEPS)[number]);
  const cancelled = wo.status === "cancelled";
  const next = nextStepText(wo, limits, mt, locale);
  const waiting = wo.approval === "pending" || wo.approval === "rejected";
  return (
    <div className="space-y-3" data-testid="wo-progress">
      <ol className="flex items-center" aria-label={mt.flow.next}>
        {STEPS.map((st, idx) => {
          const done = !cancelled && idx < current;
          const now = !cancelled && idx === current;
          return (
            <li key={st} className={cn("flex min-w-0 items-center", idx > 0 && "flex-1")} aria-current={now ? "step" : undefined}>
              {idx > 0 && <span className={cn("mx-1 h-px min-w-2 flex-1", done || now ? "bg-primary" : "bg-border")} aria-hidden />}
              <span className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] tabular-nums",
                    done && "border-primary bg-primary text-primary-foreground",
                    now && "border-primary bg-primary/10 font-semibold text-primary ring-3 ring-primary/15",
                    !done && !now && "text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-3" /> : idx + 1}
                </span>
                {!compact && <span className={cn("text-[11px] whitespace-nowrap", now ? "font-medium text-foreground" : "text-muted-foreground")}>{mt.flow.steps[st]}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {next && (
        <p
          className={cn("rounded-lg px-3 py-2 text-sm", cancelled ? "bg-muted text-muted-foreground" : waiting ? "bg-warning/10" : "bg-primary/5")}
          data-testid="wo-next"
        >
          {!cancelled && <span className="me-1 font-medium">{mt.flow.next}:</span>}
          {next}
        </p>
      )}
    </div>
  );
}
