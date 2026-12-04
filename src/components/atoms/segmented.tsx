import { cn } from "@/lib/utils";

// The one view switch (docs/design-system/03-components/atoms/segmented.md).
// Two or three ways to see the same thing: Map | List, Shipments | By vehicle.
// Classes rather than a component, so a segment can be a <button> (local
// state, aria-pressed) or a <Link> (the view lives in the URL, aria-current).

// The invisible ::before grows each segment's hit area to
// --control-touch-target (44 on touch screens) without moving anything.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";

/** The track: a sunken edge around the segments. The whole switch is the sm control height. */
export const segmentedClass = "inline-flex shrink-0 rounded-lg border border-default bg-surface p-0.5";

/** One segment. active = the view on screen now. */
export function segmentClass(active: boolean) {
  return cn(
    "relative flex h-6 items-center gap-1.5 rounded-md px-2.5 text-caption whitespace-nowrap outline-none transition-colors focus-visible:focus-ring [&_svg]:icon-size-sm",
    TOUCH,
    active ? "bg-neutral-subtle font-medium text-default" : "text-tertiary hover:text-default",
    "disabled:pointer-events-none disabled:text-disabled",
  );
}
