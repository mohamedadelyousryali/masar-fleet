import type { ReactNode } from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Spinner } from "@/components/atoms/spinner";
import { cn } from "@/lib/utils";

// The one button (docs/design-system/03-components/atoms/button.md).
// One property, variant: how loud it is and what it means in one choice.

export const BUTTON_VARIANTS = ["primary", "secondary", "ghost", "danger", "info", "success", "warning", "link", "text", "inverse"] as const;
export const BUTTON_SIZES = ["xs", "sm", "md", "lg"] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export type ButtonSize = (typeof BUTTON_SIZES)[number];

// Disabled draws with the disabled tokens, never with opacity (so the focus
// ring of a focusable disabled button stays full strength). A loading button
// is disabled too but keeps its colors: not-aria-busy.
const OFF = "data-disabled:not-aria-busy:text-disabled data-disabled:not-aria-busy:[&_svg]:icon-disabled";
const OFF_FILL = "data-disabled:not-aria-busy:bg-surface-hover";

// An open menu or popover keeps its trigger in the hover color (aria-expanded, data-popup-open).
// A secondary button that is a toggle or one of a set (aria-pressed, aria-checked)
// shows the brand tint when on: the chart picker in the report builder.
const LOOK: Record<ButtonVariant, string> = {
  primary: `bg-brand-solid text-on-brand hover:bg-brand-solid-hover active:bg-brand-solid-hover aria-expanded:bg-brand-solid-hover data-popup-open:bg-brand-solid-hover ${OFF_FILL}`,
  secondary: `border-default bg-surface text-default hover:border-strong hover:bg-surface-hover active:bg-surface-pressed aria-expanded:bg-surface-hover data-popup-open:bg-surface-hover aria-pressed:border-brand aria-pressed:bg-brand-subtle aria-pressed:text-brand aria-checked:border-brand aria-checked:bg-brand-subtle aria-checked:text-brand`,
  ghost: `text-default hover:bg-surface-hover active:bg-surface-pressed aria-expanded:bg-surface-hover data-popup-open:bg-surface-hover`,
  danger: `bg-danger-solid text-on-danger hover:bg-danger-solid-hover active:bg-danger-solid-hover ${OFF_FILL}`,
  info: `bg-info-solid text-on-info hover:bg-info-solid-hover active:bg-info-solid-hover ${OFF_FILL}`,
  success: `bg-success-solid text-on-success hover:bg-success-solid-hover active:bg-success-solid-hover ${OFF_FILL}`,
  warning: `bg-warning-solid text-on-warning hover:bg-warning-solid-hover active:bg-warning-solid-hover ${OFF_FILL}`,
  // The two text variants have no box: they sit in a line of text and take its
  // size. link is an action in a sentence (brand); text is a quiet action
  // beside content (download the template, show the columns, edit a value).
  link: "text-brand underline-offset-(length:--spacing-1) hover:underline active:underline",
  text: "text-tertiary underline-offset-(length:--spacing-1) hover:text-default hover:underline active:underline",
  // On a full-colour screen (the SOS check, a message the driver must read):
  // an outline in the screen's own text colour.
  inverse: "border-current/50 hover:bg-current/10 active:bg-current/20",
};
const INLINE: ButtonVariant[] = ["link", "text"];
// No height or padding: the line's own size. The icon follows the text.
const BARE = "gap-(--control-gap-sm) rounded-xs [&_svg]:size-(--icon-size-md)";

// A size is a fixed height on every screen (xs 20 · sm 28 · md 36 · lg 44). Every
// value is a --control-* token (Figma: Responsive › control/*) or a text
// style; it sets every icon inside, the spinner too. sm and md are smaller than a finger, so an invisible ::before grows
// the hit area to --control-touch-target without moving anything.
const TOUCH = "before:absolute before:inset-[min(0px,calc((100%-var(--control-touch-target))/2))]";
const SIZE: Record<ButtonSize, { label: string; square: string; common: string }> = {
  // xs is icon only: the X that removes a file or a filter. Its hit area grows like sm's.
  xs: {
    label: "h-(--control-height-xs) px-(--control-padding-x-sm)",
    square: "size-(--control-height-xs)",
    common: `gap-(--control-gap-sm) rounded-(--control-border-radius-sm) text-caption [&_svg]:size-(--control-icon-size-xs) ${TOUCH}`,
  },
  sm: {
    label: "h-(--control-height-sm) px-(--control-padding-x-sm)",
    square: "size-(--control-height-sm)",
    common: `gap-(--control-gap-sm) rounded-(--control-border-radius-sm) text-label [&_svg]:size-(--control-icon-size-sm) ${TOUCH}`,
  },
  md: {
    label: "h-(--control-height) px-(--control-padding-x)",
    square: "size-(--control-height)",
    common: `gap-(--control-gap) rounded-(--control-border-radius) text-body-strong [&_svg]:size-(--control-icon-size) ${TOUCH}`,
  },
  lg: {
    label: "h-(--control-height-lg) px-(--control-padding-x-lg)",
    square: "size-(--control-height-lg)",
    common: "gap-(--control-gap-lg) rounded-(--control-border-radius-lg) text-body-large [&_svg]:size-(--control-icon-size-lg)",
  },
};

const BASE =
  "group/button relative inline-flex shrink-0 items-center justify-center border-(length:--border-width-thin) border-transparent bg-clip-padding whitespace-nowrap transition-[color,background-color,border-color] outline-none select-none focus-visible:focus-ring data-disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0";

type Classes = { variant?: ButtonVariant; size?: ButtonSize; iconOnly?: boolean; className?: string };

/** The button's classes, for a <Link> that looks like a button. */
function buttonVariants({ variant = "primary", size = "md", iconOnly = false, className }: Classes = {}) {
  const s = SIZE[size];
  if (INLINE.includes(variant)) return cn(BASE, LOOK[variant], OFF, BARE, className);
  return cn(BASE, LOOK[variant], OFF, s.common, iconOnly ? s.square : s.label, className);
}

type Common = Omit<ButtonPrimitive.Props, "className"> & {
    /** How loud it is and what it means. primary once per view; danger for delete and cancel. */
    variant?: ButtonVariant;
    /** Where it sits in the page: sm in rows, md everywhere else, lg for a phone screen's main action. Same height on every screen. */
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
      className={buttonVariants({ variant, size, iconOnly, className })}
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
