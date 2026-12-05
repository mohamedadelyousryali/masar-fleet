import { cn } from "@/lib/utils";

// The one view switch (docs/design-system/03-components/atoms/segmented.md).
// Two or three ways to see the same thing: Map | List, Shipments | By vehicle.
// Classes rather than a component, so a segment can be a <button> (local
// state, aria-pressed) or a <Link> (the view lives in the URL, aria-current).

// The invisible ::before grows each segment's hit area to
// --control-touch-target (44 on touch screens) without moving anything.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";

// The thumb: one shape behind the active segment that slides to the next one
// (Map → List). Pure CSS: the active segment is an anchor (anchor-name), the
// track's ::before is drawn on it, and left/right are transitioned. Each track
// scopes the name (anchor-scope), so two switches on a page don't mix.
// With no segment active the thumb shrinks to nothing in the middle.
// Browsers without anchor positioning keep the plain tint on the active segment.
const THUMB = [
  "isolate [anchor-scope:--segment]",
  "supports-[anchor-name:--a]:before:absolute supports-[anchor-name:--a]:before:-z-10 supports-[anchor-name:--a]:before:rounded-md supports-[anchor-name:--a]:before:bg-neutral-subtle",
  "supports-[anchor-name:--a]:before:[top:anchor(--segment_top,50%)] supports-[anchor-name:--a]:before:[bottom:anchor(--segment_bottom,50%)]",
  "supports-[anchor-name:--a]:before:[left:anchor(--segment_left,50%)] supports-[anchor-name:--a]:before:[right:anchor(--segment_right,50%)]",
  "before:transition-[left,right] before:duration-300 before:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:before:transition-none",
].join(" ");

/** The track: a sunken edge around the segments. The whole switch is the sm control height. */
export const segmentedClass = cn("relative inline-flex shrink-0 rounded-lg border border-default bg-surface p-0.5", THUMB);

/** One segment. active = the view on screen now. */
export function segmentClass(active: boolean) {
  return cn(
    "relative flex h-6 items-center gap-1.5 rounded-md px-2.5 text-caption whitespace-nowrap outline-none transition-colors focus-visible:focus-ring [&_svg]:icon-size-sm",
    TOUCH,
    active
      ? "font-medium text-default [anchor-name:--segment] not-supports-[anchor-name:--a]:bg-neutral-subtle"
      : "text-tertiary hover:text-default",
    "disabled:pointer-events-none disabled:text-disabled",
  );
}
