import { cn } from "@/lib/utils";

// The one filter chip (docs/design-system/03-components/atoms/filter-chip.md).
// A pill that turns one filter on or off: Preventive maintenance, Live map.
// sm control height, a hairline edge, the brand tint when on. A chip whose
// filter lives in the URL is a <Link> with `chipClass`; one with local state
// is <FilterChip>, a toggle button (aria-pressed).

// The invisible ::before grows the hit area to --control-touch-target (44 on
// touch screens) without moving anything, like the button.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";

// tone: what an on chip means. brand (the default) for a filter or a choice,
// danger for the choice that flags a problem (No, it can't go on).
export const CHIP_TONES = ["brand", "danger"] as const;
export type ChipTone = (typeof CHIP_TONES)[number];
const ON: Record<ChipTone, string> = {
  brand: "border-brand bg-brand-subtle font-medium text-brand",
  danger: "border-danger bg-danger-subtle font-medium text-danger",
};

// size: sm (the default) in toolbars and over a list; md in a form, where the
// chips are the answer to a question (the system, the symptom, yes or no).
export const CHIP_SIZES = ["sm", "md"] as const;
export type ChipSize = (typeof CHIP_SIZES)[number];
const SIZE: Record<ChipSize, string> = {
  sm: "h-(--control-height-sm) gap-(--control-gap-sm) px-(--control-padding-x-sm) text-caption [&_svg]:size-(--control-icon-size-sm)",
  md: "h-(--control-height) gap-(--control-gap) px-(--control-padding-x) text-body [&_svg]:size-(--control-icon-size)",
};

export const chipClass = (active: boolean, tone: ChipTone = "brand", size: ChipSize = "sm") =>
  cn(
    "relative inline-flex shrink-0 items-center rounded-full border whitespace-nowrap transition-colors outline-none focus-visible:focus-ring",
    SIZE[size],
    TOUCH,
    active
      ? ON[tone]
      : "border-default text-secondary hover:bg-surface-hover hover:text-default active:bg-surface-pressed",
    "disabled:pointer-events-none disabled:border-subtle disabled:bg-transparent disabled:text-disabled aria-disabled:pointer-events-none aria-disabled:text-disabled",
  );

export type FilterChipProps = React.ComponentProps<"button"> & {
  /** The filter is on. Sets aria-pressed. */
  active: boolean;
  /** What the chip means when on. */
  tone?: ChipTone;
  /** sm over a list, md in a form. */
  size?: ChipSize;
};

export function FilterChip({ active, tone = "brand", size = "sm", className, ...props }: FilterChipProps) {
  return <button type="button" aria-pressed={active} className={cn(chipClass(active, tone, size), className)} {...props} />;
}
