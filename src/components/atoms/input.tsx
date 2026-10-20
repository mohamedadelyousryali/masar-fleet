import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

// The one single-line text field (docs/design-system/03-components/atoms/input.md).
// A native <input> (through Base UI, so a Field molecule can wire it later)
// with the field look Textarea shares. The label, hint and error text belong
// to the Field molecule; this atom only draws the box and says aria-invalid.

export const INPUT_SIZES = ["sm", "md", "lg", "xl"] as const;
export type InputSize = (typeof INPUT_SIZES)[number];

/**
 * The field look without a size: border, fill, text, placeholder and the
 * states. Textarea and any control that must look like a field (a picker
 * button) use it; for a text input use <Input>.
 * - hover: one step stronger edge, only while editable and valid.
 * - focus: the focus ring plus the focus edge; invalid keeps its danger edge.
 * - readonly ([readonly], not :read-only, which also matches buttons): sunken fill.
 * - disabled: sunken fill, subtle edge, disabled text. No opacity: the ring stays sharp.
 */
export const inputFieldClass = cn(
  "w-full min-w-0 border border-default bg-surface text-default transition-colors outline-none",
  "placeholder:text-placeholder",
  "hover:border-strong",
  "focus-visible:border-focus focus-visible:focus-ring",
  "aria-invalid:border-danger",
  "[&[readonly]]:border-default [&[readonly]]:bg-sunken",
  "disabled:cursor-not-allowed disabled:border-subtle disabled:bg-sunken disabled:text-disabled disabled:placeholder:text-disabled"
);

// md reads the control tokens, so it is 32 · 40 · 44 (desktop · tablet ·
// mobile) without breakpoint classes. lg is md + --spacing-2 (auth forms);
// xl is the driver app's 56. sm sits with the 28px toolbar selects.
// leadFlip / trailFlip: an LTR value (dir="ltr") in an Arabic page. The icon
// sits at the page's start (right), but the input's own ps is on its left,
// so the icon's room moves to pe (and the other way for a trailing icon).
type SizeClasses = { field: string; ps: string; pe: string; leadFlip: string; trailFlip: string; slot: string };
const SIZE: Record<InputSize, SizeClasses> = {
  sm: {
    field: "h-7 rounded-lg px-2 text-caption",
    ps: "ps-[calc(var(--spacing-2)+var(--icon-size-sm)+var(--spacing-1))]",
    pe: "pe-[calc(var(--spacing-2)+var(--icon-size-sm)+var(--spacing-1))]",
    leadFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:ps-2 [&[dir=ltr]]:in-[[dir=rtl]]:pe-[calc(var(--spacing-2)+var(--icon-size-sm)+var(--spacing-1))]",
    trailFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:pe-2 [&[dir=ltr]]:in-[[dir=rtl]]:ps-[calc(var(--spacing-2)+var(--icon-size-sm)+var(--spacing-1))]",
    slot: "px-2 [&_svg]:icon-size-sm",
  },
  md: {
    field: "h-(--control-height) rounded-(--control-border-radius) px-(--control-padding-x) text-body",
    ps: "ps-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]",
    pe: "pe-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]",
    leadFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:ps-(--control-padding-x) [&[dir=ltr]]:in-[[dir=rtl]]:pe-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]",
    trailFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:pe-(--control-padding-x) [&[dir=ltr]]:in-[[dir=rtl]]:ps-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]",
    slot: "px-(--control-padding-x) [&_svg]:size-(--control-icon-size)",
  },
  lg: {
    field: "h-[calc(var(--control-height)+var(--spacing-2))] rounded-(--control-border-radius) px-3 text-body",
    ps: "ps-[calc(var(--spacing-3)+var(--control-icon-size)+var(--control-gap))]",
    pe: "pe-[calc(var(--spacing-3)+var(--control-icon-size)+var(--control-gap))]",
    leadFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:ps-3 [&[dir=ltr]]:in-[[dir=rtl]]:pe-[calc(var(--spacing-3)+var(--control-icon-size)+var(--control-gap))]",
    trailFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:pe-3 [&[dir=ltr]]:in-[[dir=rtl]]:ps-[calc(var(--spacing-3)+var(--control-icon-size)+var(--control-gap))]",
    slot: "px-3 [&_svg]:size-(--control-icon-size)",
  },
  xl: {
    field: "h-14 rounded-2xl px-4 text-body-large",
    ps: "ps-[calc(var(--spacing-4)+var(--icon-size-lg)+var(--spacing-2))]",
    pe: "pe-[calc(var(--spacing-4)+var(--icon-size-lg)+var(--spacing-2))]",
    leadFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:ps-4 [&[dir=ltr]]:in-[[dir=rtl]]:pe-[calc(var(--spacing-4)+var(--icon-size-lg)+var(--spacing-2))]",
    trailFlip: "[&[dir=ltr]]:in-[[dir=rtl]]:pe-4 [&[dir=ltr]]:in-[[dir=rtl]]:ps-[calc(var(--spacing-4)+var(--icon-size-lg)+var(--spacing-2))]",
    slot: "px-4 [&_svg]:icon-size-lg",
  },
};

// Values that are read left to right in every language. They get dir="ltr"
// on their own; text, codes and plates pass dir="ltr" themselves.
const LTR_TYPES = new Set(["email", "tel", "url", "number"]);

// An LTR value inside an Arabic form: the characters run left to right, but
// the text sits at the form's start edge (right), under its Arabic label.
const LTR_IN_RTL = "[&[dir=ltr]]:in-[[dir=rtl]]:text-end";

export type InputProps = Omit<React.ComponentProps<"input">, "size"> & {
  /** Height and density. md follows --control-height (32 · 40 · 44); lg = md + 8 (auth forms); xl = 56 (driver app). */
  size?: InputSize;
  /** Icon at the start edge (right in Arabic). Decorative: lucide icons are aria-hidden. */
  leadingIcon?: React.ReactNode;
  /** Icon, or one icon button (show password, clear), at the end edge. A button needs its own aria-label. */
  trailingIcon?: React.ReactNode;
  /** Sets aria-invalid. The error text itself goes in the Field molecule, linked with aria-describedby. */
  invalid?: boolean;
};

function Input({ className, size = "md", leadingIcon, trailingIcon, invalid, type, dir, "aria-invalid": ariaInvalid, ...props }: InputProps) {
  const s = SIZE[size];
  const field = (
    <InputPrimitive
      type={type}
      dir={dir ?? (type && LTR_TYPES.has(type) ? "ltr" : undefined)}
      data-slot="input"
      data-size={size}
      aria-invalid={invalid || ariaInvalid || undefined}
      className={cn(
        inputFieldClass,
        s.field,
        LTR_IN_RTL,
        leadingIcon != null && s.ps,
        trailingIcon != null && s.pe,
        leadingIcon != null && trailingIcon == null && s.leadFlip,
        trailingIcon != null && leadingIcon == null && s.trailFlip,
        leadingIcon == null && trailingIcon == null && className
      )}
      {...props}
    />
  );
  if (leadingIcon == null && trailingIcon == null) return field;

  // With icons, className goes on the wrapper so width and layout classes
  // (w-28, flex-1) size the whole field. Slots never take the pointer except
  // a button inside them, so a click on an icon still focuses the input.
  const slot = cn(
    "pointer-events-none absolute inset-y-0 flex items-center icon-tertiary [&_button]:pointer-events-auto",
    props.disabled && "icon-disabled",
    s.slot
  );
  return (
    <span data-slot="input-group" className={cn("relative flex w-full min-w-0", className)}>
      {leadingIcon != null && <span className={cn(slot, "start-0")}>{leadingIcon}</span>}
      {field}
      {trailingIcon != null && <span className={cn(slot, "end-0")}>{trailingIcon}</span>}
    </span>
  );
}

export { Input };
