import { cn } from "@/lib/utils";

// The one big tap target of the driver app
// (docs/design-system/03-components/molecules/choice-tile.md): an answer the
// driver taps with a thumb, often with gloves on. What's wrong (a grid of
// squares), take a photo, hold to record, yes or no, are you hurt.
//
// layout: stack = a square, the icon over the label (a grid of choices);
//         row   = a full-width bar, the icon beside the label.
// size:   sm (row only) a compact answer in a form · md · lg the main answer.
// tone:   what the tile means. neutral, success, danger; inverse for a tile on a
//         full-colour screen (the SOS check, a message the driver must read),
//         drawn in the screen's own text colour.
// fill:   the solid version (the one answer the screen expects).
// selected: the tone's tint, for a picked answer.

export const CHOICE_TILE_LAYOUTS = ["stack", "row"] as const;
export const CHOICE_TILE_SIZES = ["sm", "md", "lg"] as const;
export const CHOICE_TILE_TONES = ["neutral", "success", "danger", "inverse"] as const;
export type ChoiceTileLayout = (typeof CHOICE_TILE_LAYOUTS)[number];
export type ChoiceTileSize = (typeof CHOICE_TILE_SIZES)[number];
export type ChoiceTileTone = (typeof CHOICE_TILE_TONES)[number];

const LINE: Record<ChoiceTileTone, string> = {
  neutral: "border-default hover:border-brand",
  success: "border-success text-success",
  danger: "border-danger text-danger",
  inverse: "border-current/60",
};
const SOLID: Record<ChoiceTileTone, string> = {
  neutral: "border-transparent bg-brand-solid text-on-brand",
  success: "border-transparent bg-success-solid text-on-success",
  danger: "border-transparent bg-danger-solid text-on-danger",
  // The screen's text colour as the fill; the label takes the screen's colour,
  // which the screen sets as --tile-ink.
  inverse: "border-transparent bg-current *:text-(--tile-ink)",
};
const TINT: Record<ChoiceTileTone, string> = {
  neutral: "border-brand bg-brand-subtle",
  success: "bg-success-subtle",
  danger: "bg-danger-subtle",
  inverse: "bg-current/20",
};

const STACK: Record<ChoiceTileSize, string> = {
  sm: "gap-2 text-body font-medium [&_svg]:size-8",
  md: "gap-3 text-subtitle font-medium [&_svg]:size-12",
  lg: "gap-3 text-title [&_svg]:size-14",
};
const ROW: Record<ChoiceTileSize, string> = {
  sm: "min-h-11 gap-2 rounded-xl font-medium [&_svg]:size-5",
  md: "h-16 gap-3 text-subtitle [&_svg]:size-7",
  lg: "h-20 gap-3 text-heading [&_svg]:size-8",
};

export function choiceTileClass({
  layout = "row",
  size = "md",
  tone = "neutral",
  fill = false,
  selected = false,
  className,
}: {
  layout?: ChoiceTileLayout;
  size?: ChoiceTileSize;
  tone?: ChoiceTileTone;
  fill?: boolean;
  selected?: boolean;
  className?: string;
}) {
  return cn(
    "flex items-center justify-center rounded-2xl border-medium transition-colors outline-none select-none focus-visible:focus-ring [&_svg]:shrink-0",
    "disabled:pointer-events-none disabled:opacity-60",
    layout === "stack" ? cn("aspect-square flex-col", STACK[size]) : ROW[size],
    fill ? SOLID[tone] : LINE[tone],
    selected && !fill && TINT[tone],
    className,
  );
}

export type ChoiceTileProps = React.ComponentProps<"button"> & {
  layout?: ChoiceTileLayout;
  size?: ChoiceTileSize;
  tone?: ChoiceTileTone;
  fill?: boolean;
  selected?: boolean;
  /** A lucide icon element, drawn at the size's icon size. */
  icon?: React.ReactNode;
};

export function ChoiceTile({ layout, size, tone, fill, selected, icon, className, children, ...props }: ChoiceTileProps) {
  return (
    <button type="button" aria-pressed={selected} {...props} className={choiceTileClass({ layout, size, tone, fill, selected, className })}>
      {icon}
      <span>{children}</span>
    </button>
  );
}
