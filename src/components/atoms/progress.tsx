import { cn } from "@/lib/utils";

// The one bar (docs/design-system/03-components/atoms/progress.md).
// A share of a whole, drawn as a pill: one part (fuel left, a share of the
// spend) or several parts side by side (vehicles by state, fuel vs
// maintenance). The parts' widths are their share of `max`.
// - track: the empty part shows on the neutral fill (one part, a score).
//   Off for a bar whose parts fill it (a split by state).
// - gap: a 2px gap between the parts, so two neighbours of close colours stay apart.
// A bar with a `label` is a progressbar for screen readers; without one it is
// decorative, and the number beside it says the same.

export const PROGRESS_SIZES = ["xs", "sm", "md", "lg"] as const;
export type ProgressSize = (typeof PROGRESS_SIZES)[number];

// Heights from the spacing scale: xs 6 (inline beside a number), sm 8 (a
// row in a card), md 10 and lg 12 (the headline bar of a card).
const SIZE: Record<ProgressSize, string> = { xs: "h-1.5", sm: "h-2", md: "h-2.5", lg: "h-3" };

export type ProgressPart = {
  /** The part's amount, in the same unit as max. */
  value: number;
  /** Its fill: a semantic bg class (bg-success-solid, bg-chart-1), plus rounded-full for a single part. */
  className: string;
};

export type ProgressProps = {
  /** One or more parts, start to end. */
  parts: ProgressPart[];
  /** The whole. Default 100. */
  max?: number;
  size?: ProgressSize;
  /** Show the empty part on the neutral fill. */
  track?: boolean;
  /** A 2px gap between the parts. */
  gap?: boolean;
  /** What it measures, read by screen readers ("Fuel 64%"). Leave out when the number is written beside it. */
  label?: string;
  className?: string;
};

export function Progress({ parts, max = 100, size = "sm", track = true, gap = false, label, className }: ProgressProps) {
  const now = parts.length === 1 ? parts[0].value : undefined;
  return (
    <div
      data-slot="progress"
      {...(label
        ? { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": now }
        : { "aria-hidden": true })}
      className={cn("flex overflow-hidden rounded-full", SIZE[size], track && "bg-neutral-subtle", gap && "gap-0.5", className)}
    >
      {max > 0 &&
        parts
          .filter((p) => p.value > 0)
          .map((p, i) => <span key={i} className={cn("h-full", p.className)} style={{ width: `${(p.value / max) * 100}%` }} />)}
    </div>
  );
}
