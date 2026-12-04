import { cn } from "@/lib/utils";

// The one filter chip (docs/design-system/03-components/atoms/filter-chip.md).
// A pill that turns one filter on or off: Preventive maintenance, Live map.
// sm control height, a hairline edge, the brand tint when on. A chip whose
// filter lives in the URL is a <Link> with `chipClass`; one with local state
// is <FilterChip>, a toggle button (aria-pressed).

// The invisible ::before grows the hit area to --control-touch-target (44 on
// touch screens) without moving anything, like the button.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";

export const chipClass = (active: boolean) =>
  cn(
    "relative inline-flex h-(--control-height-sm) shrink-0 items-center gap-(--control-gap-sm) rounded-full border px-(--control-padding-x-sm) text-caption whitespace-nowrap transition-colors outline-none focus-visible:focus-ring [&_svg]:size-(--control-icon-size-sm)",
    TOUCH,
    active
      ? "border-brand bg-brand-subtle font-medium text-brand"
      : "border-default text-secondary hover:bg-surface-hover hover:text-default active:bg-surface-pressed",
    "disabled:pointer-events-none disabled:border-subtle disabled:bg-transparent disabled:text-disabled aria-disabled:pointer-events-none aria-disabled:text-disabled",
  );

export type FilterChipProps = React.ComponentProps<"button"> & {
  /** The filter is on. Sets aria-pressed. */
  active: boolean;
};

export function FilterChip({ active, className, ...props }: FilterChipProps) {
  return <button type="button" aria-pressed={active} className={cn(chipClass(active), className)} {...props} />;
}
