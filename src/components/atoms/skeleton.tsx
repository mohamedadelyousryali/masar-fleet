import { cn } from "@/lib/utils";

// The one loading placeholder (docs/design-system/03-components/atoms/skeleton.md).
// It draws the shape of what is coming, so nothing jumps when it arrives.
// Always decorative: it is aria-hidden and says nothing. The region that is
// loading says it (aria-busy="true", and a status label when the page has
// none): page-skeleton, a loading.tsx, or the component that owns the area.

export const SKELETON_SHAPES = ["text", "rect", "circle", "control"] as const;
export const SKELETON_TEXT_STYLES = [
  "display",
  "heading",
  "title",
  "subtitle",
  "body-large",
  "body",
  "body-strong",
  "label",
  "caption",
] as const;
export const SKELETON_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
export const SKELETON_RADII = ["none", "xs", "md", "lg", "xl", "2xl", "full"] as const;
export const SKELETON_WIDTHS = ["full", "3/4", "2/3", "1/2", "1/3", "1/4"] as const;
export type SkeletonShape = (typeof SKELETON_SHAPES)[number];
export type SkeletonTextStyle = (typeof SKELETON_TEXT_STYLES)[number];
export type SkeletonSize = (typeof SKELETON_SIZES)[number];
export type SkeletonRadius = (typeof SKELETON_RADII)[number];
export type SkeletonWidth = (typeof SKELETON_WIDTHS)[number];

// The fill and the pulse. The pulse is decorative, so reduced motion stops
// it (a still placeholder still says "coming"); a spinner slows down instead.
// bg-sunken: a visible step below the surface and the page in Light and in
// Dark (bg-neutral-subtle is too close to white in Light, to the surface in Dark).
const FILL = "bg-sunken animate-pulse motion-reduce:animate-none";

// The line box (1lh) of the text style, so a placeholder line is exactly as
// tall as the real line; the bar inside is the font size (1em), centered.
const TEXT_STYLE: Record<SkeletonTextStyle, string> = {
  display: "text-display",
  heading: "text-heading",
  title: "text-title",
  subtitle: "text-subtitle",
  "body-large": "text-body-large",
  body: "text-body",
  "body-strong": "text-body-strong",
  label: "text-label",
  caption: "text-caption",
};

// A control's height (00-rules/components.md › 2): md follows
// --control-height, so it grows on tablet and mobile like the real control.
const CONTROL: Record<SkeletonSize, string> = {
  xs: "h-6 rounded-md",
  sm: "h-7 rounded-md",
  md: "h-(--control-height) rounded-(--control-border-radius)",
  lg: "h-[calc(var(--control-height)+var(--spacing-2))] rounded-(--control-border-radius)",
  xl: "h-14 rounded-(--control-border-radius)",
};

const RADIUS: Record<SkeletonRadius, string> = {
  none: "rounded-none",
  xs: "rounded-xs",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

const WIDTH: Record<SkeletonWidth, string> = {
  full: "w-full",
  "3/4": "w-3/4",
  "2/3": "w-2/3",
  "1/2": "w-1/2",
  "1/3": "w-1/3",
  "1/4": "w-1/4",
};

export type SkeletonProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** text = lines of a text style · rect = a block (card, chart, map) · circle = an avatar or icon · control = a button, input or chip. */
  shape?: SkeletonShape;
  /** shape="text": the text style it stands in for; sets the line height. */
  textStyle?: SkeletonTextStyle;
  /** shape="text": how many lines. The last of several is shorter. */
  lines?: number;
  /** shape="control": the control's size, from the control tokens. */
  size?: SkeletonSize;
  /** shape="rect": corner radius from the --border-radius-* scale. */
  radius?: SkeletonRadius;
  /** A share of the parent's width. A fixed width goes in className (w-48). */
  width?: SkeletonWidth;
};

function Skeleton({
  shape = "rect",
  textStyle = "body",
  lines = 1,
  size = "md",
  radius = "md",
  width,
  className,
  ...props
}: SkeletonProps) {
  if (shape === "text") {
    const count = Math.max(1, Math.floor(lines));
    return (
      <span
        aria-hidden
        data-slot="skeleton"
        data-shape="text"
        className={cn("flex flex-col", TEXT_STYLE[textStyle], width ? WIDTH[width] : "w-full", className)}
        {...props}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={cn("flex h-lh items-center", count > 1 && i === count - 1 && "w-3/5")}>
            <span className={cn("h-[1em] w-full rounded-xs", FILL)} />
          </span>
        ))}
      </span>
    );
  }
  return (
    <span
      aria-hidden
      data-slot="skeleton"
      data-shape={shape}
      className={cn(
        "block shrink-0",
        FILL,
        shape === "rect" && RADIUS[radius],
        shape === "circle" && "size-8 rounded-full",
        shape === "control" && CONTROL[size],
        width && WIDTH[width],
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
