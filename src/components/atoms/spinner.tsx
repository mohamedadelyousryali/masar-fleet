import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// The one loading spinner (docs/design-system/03-components/atoms/spinner.md).
// Indeterminate: it says "busy", never "how far". Two modes:
// - label: it is the only sign of loading, so it announces itself
//   (role="status" + the label as visually hidden text).
// - decorative: the parent already says it (a busy button, a "Sending…"
//   line), so the icon is hidden from screen readers.

export const SPINNER_SIZES = ["sm", "md", "lg", "xl"] as const;
export const SPINNER_TONES = ["current", "brand", "neutral"] as const;
export type SpinnerSize = (typeof SPINNER_SIZES)[number];
export type SpinnerTone = (typeof SPINNER_TONES)[number];

// md follows the control's icon (16 desktop, 20 tablet and mobile), so a
// spinner that replaces a button's icon is always the icon's size.
const SIZE: Record<SpinnerSize, string> = {
  sm: "icon-size-sm",
  md: "size-(--control-icon-size)",
  lg: "icon-size-lg",
  xl: "icon-size-xl",
};

// current: the parent's text color, so it reads on any fill (text-on-brand
// in a solid button). brand and neutral: a spinner on its own on a surface.
const TONE: Record<SpinnerTone, string | undefined> = {
  current: undefined,
  brand: "icon-brand",
  neutral: "icon-neutral",
};

type Common = {
  /** Icon size. md follows --control-icon-size. */
  size?: SpinnerSize;
  /** current = the parent's text color; brand and neutral = on a surface. */
  tone?: SpinnerTone;
  className?: string;
};

export type SpinnerProps = Common &
  (
    | {
        /** What is loading, read by screen readers ("Loading drivers"). From the dictionary, never hard-coded. */
        label: string;
        decorative?: false;
      }
    | {
        label?: undefined;
        /** The parent already says it is busy (aria-busy, visible "Sending…" text): hide the spinner from screen readers. */
        decorative: true;
      }
  );

function Spinner({ size = "md", tone = "current", className, ...props }: SpinnerProps) {
  // Rotation has no direction to flip. Under reduced motion it turns slowly
  // instead of stopping: the motion itself says "still working".
  const icon = (
    <LoaderCircle
      aria-hidden
      data-slot="spinner"
      className={cn("shrink-0 animate-spin motion-reduce:animate-[spin_3s_linear_infinite]", SIZE[size], TONE[tone], className)}
    />
  );
  if (props.decorative) return icon;
  return (
    <span role="status" className="inline-flex shrink-0">
      {icon}
      <span className="sr-only">{props.label}</span>
    </span>
  );
}

export { Spinner };
