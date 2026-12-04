import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// The one stepper (docs/design-system/03-components/molecules/stepper.md).
// A fixed path of steps in a row: done steps get a check, the current one is
// ringed, the rest wait in grey; a line joins each step to the one before.
// Read-only: it shows where something is, the actions live elsewhere.
// cancelled: the path stopped, so no step is done or current.

export function Stepper({
  steps,
  current,
  cancelled,
  label,
  className,
}: {
  /** The step names, from the dictionary, in order. */
  steps: string[];
  /** The index of the step now. */
  current: number;
  /** The path stopped: every step stays grey. */
  cancelled?: boolean;
  /** What the steps are, read by screen readers. */
  label: string;
  /** The list's minimum width before it scrolls sideways (min-w-[26rem]). */
  className?: string;
}) {
  return (
    // Labels wrap in a narrow panel; below the list's minimum width it scrolls rather than letting them collide.
    <div className="-m-1 overflow-x-auto p-1">
      <ol className={cn("grid gap-1", className)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={label}>
        {steps.map((name, idx) => {
          const done = !cancelled && idx < current;
          const now = !cancelled && idx === current;
          return (
            <li
              key={name}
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
              <span className={cn("text-center text-body leading-tight text-balance [overflow-wrap:anywhere]", now ? "font-medium text-default" : "text-tertiary")}>{name}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
