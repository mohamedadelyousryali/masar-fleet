import type { ComponentProps, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// The one badge (docs/design-system/03-components/atoms/badge.md).
// A short, read-only label that says what state something is in ("Active",
// "Overdue") or how many there are (a count). Never a button: a pill you
// can click or remove is a filter chip. Two modes:
// - label: children, with an optional leading status dot or icon.
// - count: a number, formatted in the page's digits (١٢ / 12), capped at
//   max ("99+"). Same tones and variants, a tighter, round shape.

export const BADGE_TONES = ["neutral", "brand", "info", "success", "warning", "danger"] as const;
export const BADGE_VARIANTS = ["subtle", "solid", "outline"] as const;
export const BADGE_SIZES = ["sm", "md"] as const;
export type BadgeTone = (typeof BADGE_TONES)[number];
export type BadgeVariant = (typeof BADGE_VARIANTS)[number];
export type BadgeSize = (typeof BADGE_SIZES)[number];

// subtle: the tone's tint with its text color (the default: tables, headers).
// solid: the tone's fill with its on-* text, for the one badge that must win
// (a count that needs action). outline: no fill, a border in the text color,
// for a quiet tag beside other badges. Every pair passes AA (4.5:1) in Light
// and Dark; npm run tokens:json measures them.
const VARIANT: Record<BadgeVariant, Record<BadgeTone, string>> = {
  subtle: {
    neutral: "bg-neutral-subtle text-neutral",
    brand: "bg-brand-subtle text-brand",
    info: "bg-info-subtle text-info",
    success: "bg-success-subtle text-success",
    warning: "bg-warning-subtle text-warning",
    danger: "bg-danger-subtle text-danger",
  },
  solid: {
    neutral: "bg-neutral-solid text-on-neutral",
    brand: "bg-brand-solid text-on-brand",
    info: "bg-info-solid text-on-info",
    success: "bg-success-solid text-on-success",
    warning: "bg-warning-solid text-on-warning",
    danger: "bg-danger-solid text-on-danger",
  },
  outline: {
    neutral: "border-current text-neutral",
    brand: "border-current text-brand",
    info: "border-current text-info",
    success: "border-current text-success",
    warning: "border-current text-warning",
    danger: "border-current text-danger",
  },
};

// Heights from the spacing scale: a badge sits inside a line of text or a
// table cell, so it doesn't grow with --control-height on touch screens.
const SIZE: Record<BadgeSize, string> = {
  sm: "h-4 gap-1 px-1.5 text-caption",
  md: "h-5 gap-1.5 px-2 text-label",
};
// A count is at least as wide as it is tall, so one digit is a circle.
const COUNT_SIZE: Record<BadgeSize, string> = {
  sm: "min-w-4 px-1",
  md: "min-w-5 px-1.5",
};

type Common = Omit<ComponentProps<"span">, "children"> & {
  /** What it means: the color family. */
  tone?: BadgeTone;
  /** How strong it looks. subtle for most badges, solid for the one that must win. */
  variant?: BadgeVariant;
  /** md in tables and headers; sm beside small text or on an icon. */
  size?: BadgeSize;
};

export type BadgeProps = Common &
  (
    | {
        /** The label. From the dictionary, never hard-coded. */
        children: ReactNode;
        /** A leading dot in the tone's color: a status. */
        dot?: boolean;
        /** The dot pulses: a live, updating value. Stops under reduced motion. */
        pulse?: boolean;
        /** A leading icon (lucide element), drawn at icon-size-xs. Use it or dot, not both. */
        leadingIcon?: ReactNode;
        count?: undefined;
      }
    | {
        /** A number instead of a label: unread, open items. */
        count: number;
        /** The page's language, for the digits (Arabic-Indic or Latin). */
        locale: Locale;
        /** Above this it shows "max+". Default 99. */
        max?: number;
        children?: undefined;
        dot?: undefined;
        pulse?: undefined;
        leadingIcon?: undefined;
      }
  );

function Badge({ tone = "neutral", variant = "subtle", size = "md", className, ...props }: BadgeProps) {
  const isCount = props.count !== undefined;
  const { count, locale, max, children, dot, pulse, leadingIcon, ...rest } = props as {
    count?: number;
    locale?: Locale;
    max?: number;
    children?: ReactNode;
    dot?: boolean;
    pulse?: boolean;
    leadingIcon?: ReactNode;
  } & ComponentProps<"span">;
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit shrink-0 items-center justify-center rounded-full border border-transparent leading-none whitespace-nowrap",
        VARIANT[variant][tone],
        SIZE[size],
        isCount && cn(COUNT_SIZE[size], "tabular-nums"),
        className
      )}
      {...rest}
    >
      {isCount ? (
        <CountText count={count!} locale={locale!} max={max ?? 99} />
      ) : (
        <>
          {dot && (
            <span
              aria-hidden
              className={cn("size-1.5 shrink-0 rounded-full bg-current", pulse && "animate-pulse motion-reduce:animate-none")}
            />
          )}
          {leadingIcon && (
            <span aria-hidden className="inline-flex shrink-0 [&>svg]:icon-size-xs">
              {leadingIcon}
            </span>
          )}
          {children}
        </>
      )}
    </span>
  );
}

// Numbers never mirror: "99+" reads the same way in Arabic and English. Past
// max the screen reader still hears the real number.
function CountText({ count, locale, max }: { count: number; locale: Locale; max: number }) {
  const over = count > max;
  return (
    <>
      <span dir="ltr" aria-hidden={over || undefined}>
        {over ? `${formatNumber(max, locale)}+` : formatNumber(count, locale)}
      </span>
      {over && <span className="sr-only">{formatNumber(count, locale)}</span>}
    </>
  );
}

export { Badge };
