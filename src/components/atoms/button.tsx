import type { ReactNode } from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Spinner } from "@/components/atoms/spinner";
import { cn } from "@/lib/utils";

// The one button (docs/design-system/03-components/atoms/button.md).
// variant = how loud, tone = what it means. Not every pair exists: the
// matrix below lists the tones each variant has, the first is its default,
// so <Button variant="outline"> is outline/neutral and <Button> is solid/brand.

export const BUTTON_VARIANTS = ["solid", "subtle", "outline", "ghost", "link"] as const;
export const BUTTON_TONES = ["brand", "neutral", "danger", "success"] as const;
export const BUTTON_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export type ButtonTone = (typeof BUTTON_TONES)[number];
export type ButtonSize = (typeof BUTTON_SIZES)[number];

/** The tones each variant has. The first one is the variant's default tone. */
export const BUTTON_MATRIX = {
  solid: ["brand", "danger", "success"],
  subtle: ["neutral", "danger"],
  outline: ["neutral"],
  ghost: ["neutral"],
  link: ["brand"],
} as const satisfies Record<ButtonVariant, readonly ButtonTone[]>;

/** A variant and one of its tones (BUTTON_MATRIX). A tone the variant doesn't have falls back to its default. */
export type ButtonLook = { variant?: ButtonVariant; tone?: ButtonTone };

// Disabled draws with the disabled tokens, never with opacity (so the focus
// ring of a focusable disabled button stays full strength). A loading button
// is disabled too but keeps its colors: not-aria-busy.
const OFF = "data-disabled:not-aria-busy:text-disabled data-disabled:not-aria-busy:[&_svg]:icon-disabled";
const OFF_FILL = "data-disabled:not-aria-busy:bg-surface-hover";

// An open menu or popover keeps its trigger in the hover color (aria-expanded, data-popup-open).
const LOOK: Record<string, string> = {
  "solid/brand": `bg-brand-solid text-on-brand hover:bg-brand-solid-hover active:bg-brand-solid-hover aria-expanded:bg-brand-solid-hover data-popup-open:bg-brand-solid-hover ${OFF_FILL}`,
  "solid/danger": `bg-danger-solid text-on-danger hover:bg-danger-solid-hover active:bg-danger-solid-hover ${OFF_FILL}`,
  "solid/success": `bg-success-solid text-on-success hover:bg-success-solid-hover active:bg-success-solid-hover ${OFF_FILL}`,
  "subtle/neutral": `bg-surface-hover text-default hover:bg-surface-pressed active:bg-surface-pressed aria-expanded:bg-surface-pressed data-popup-open:bg-surface-pressed`,
  "subtle/danger": `bg-danger-subtle text-danger hover:bg-danger-subtle-hover active:bg-danger-subtle-hover ${OFF_FILL}`,
  "outline/neutral": `border-default bg-surface text-default hover:border-strong hover:bg-surface-hover active:bg-surface-pressed aria-expanded:bg-surface-hover data-popup-open:bg-surface-hover`,
  "ghost/neutral": `text-default hover:bg-surface-hover active:bg-surface-pressed aria-expanded:bg-surface-hover data-popup-open:bg-surface-hover`,
  "link/brand": "text-brand underline-offset-4 hover:underline active:underline",
};

// A size sets the height (or the square), padding, gap, radius, text style
// and the size of every icon inside (the spinner too). xs and sm are smaller
// than a finger, so an invisible ::before grows the hit area to
// --control-touch-target without moving anything.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";
const SIZE: Record<ButtonSize, { label: string; square: string; common: string }> = {
  xs: { label: "h-6 px-2", square: "size-6", common: `gap-1 rounded-md text-label [&_svg]:icon-size-xs ${TOUCH}` },
  sm: { label: "h-7 px-2.5", square: "size-7", common: `gap-1.5 rounded-lg text-label [&_svg]:icon-size-sm ${TOUCH}` },
  md: {
    label: "h-(--control-height) px-(--control-padding-x)",
    square: "size-(--control-height)",
    common: "gap-(--control-gap) rounded-(--control-border-radius) text-body-strong [&_svg]:size-(--control-icon-size)",
  },
  lg: {
    label: "h-(--control-height-lg) px-4",
    square: "size-(--control-height-lg)",
    common: "gap-(--control-gap) rounded-(--control-border-radius) text-body-strong [&_svg]:size-(--control-icon-size)",
  },
  xl: { label: "h-14 px-6", square: "size-14", common: "gap-2 rounded-2xl text-subtitle [&_svg]:icon-size-lg" },
};

const BASE =
  "group/button relative inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding whitespace-nowrap transition-[color,background-color,border-color] outline-none select-none focus-visible:focus-ring data-disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0";

type Classes = ButtonLook & { size?: ButtonSize; iconOnly?: boolean; className?: string };

/** The button's classes, for a <Link> that looks like a button. */
function buttonVariants({ variant = "solid", tone, size = "md", iconOnly = false, className }: Classes = {}) {
  const tones: readonly ButtonTone[] = BUTTON_MATRIX[variant];
  const t = tone && tones.includes(tone) ? tone : tones[0];
  const s = SIZE[size];
  return cn(BASE, LOOK[`${variant}/${t}`], OFF, s.common, iconOnly ? s.square : s.label, className);
}

type Common = Omit<ButtonPrimitive.Props, "className"> &
  ButtonLook & {
    /** Height and density. md follows --control-height; xl is the driver app's main action (56). */
    size?: ButtonSize;
    /** Busy: shows the Spinner, sets aria-busy, keeps the width and ignores clicks (it stays focusable). */
    loading?: boolean;
    className?: string;
  };

export type ButtonProps = Common &
  (
    | {
        iconOnly?: false;
        /** An icon before the label (the right side in Arabic). Directional icons flip themselves: rtl:-scale-x-100. */
        leadingIcon?: ReactNode;
        /** An icon after the label. */
        trailingIcon?: ReactNode;
      }
    | {
        /** Square, no visible label: children is the icon, aria-label says what it does. */
        iconOnly: true;
        "aria-label": string;
        leadingIcon?: never;
        trailingIcon?: never;
      }
  );

function Button({
  variant,
  tone,
  size = "md",
  iconOnly = false,
  loading = false,
  leadingIcon,
  trailingIcon,
  disabled,
  focusableWhenDisabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const spinner = <Spinner decorative />;
  // With a leading icon (or icon only) the spinner takes the icon's place.
  // Without one it sits over the label, which turns transparent: the width
  // stays and screen readers still read the label.
  const over = loading && !iconOnly && !leadingIcon;
  return (
    <ButtonPrimitive
      data-slot="button"
      disabled={disabled || loading}
      focusableWhenDisabled={loading || focusableWhenDisabled}
      className={buttonVariants({ variant, tone, size, iconOnly, className } as Classes)}
      {...props}
      aria-busy={loading || undefined}
    >
      {iconOnly ? (
        loading ? spinner : children
      ) : (
        <>
          {loading && leadingIcon ? spinner : leadingIcon}
          <span data-slot="button-label" className={cn(over && "opacity-0")}>
            {children}
          </span>
          {trailingIcon && <span className={cn("contents", over && "*:opacity-0")}>{trailingIcon}</span>}
          {over && <span className="absolute inset-0 grid place-items-center">{spinner}</span>}
        </>
      )}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
