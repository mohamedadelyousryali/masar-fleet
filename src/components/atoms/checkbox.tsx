"use client";

import { useId, type ReactNode } from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

// The one checkbox (docs/design-system/03-components/atoms/checkbox.md).
// Base UI draws a <span role="checkbox"> plus a hidden <input>, so it submits
// with a <form>, toggles on Space and is labelled by the <label> around it.
// Three values: false · true · "indeterminate" (some of a group are on).
// With a label, the whole row (box + text) is the hit area and is at least
// --control-touch-target tall; without one, the caller gives aria-label and
// the box grows its hit area to the touch target on its own.

export const CHECKBOX_SIZES = ["sm", "md", "lg"] as const;
export const CHECKBOX_VALUES = [false, true, "indeterminate"] as const;
export type CheckboxSize = (typeof CHECKBOX_SIZES)[number];
export type CheckboxChecked = (typeof CHECKBOX_VALUES)[number];

// Each size reads the control tokens of the same size (box 14 · 16 · 20, the
// same on every screen), so the box lines up with the icons of the inputs and
// buttons beside it. The label grows with the box.
const SIZE: Record<CheckboxSize, string> = {
  sm: "size-(--control-icon-size-sm)",
  md: "size-(--control-icon-size)",
  lg: "size-(--control-icon-size-lg)",
};
const TEXT: Record<CheckboxSize, string> = { sm: "text-caption", md: "text-body", lg: "text-body-large" };
const GAP: Record<CheckboxSize, string> = { sm: "gap-(--control-gap-sm)", md: "gap-(--control-gap)", lg: "gap-(--control-gap-lg)" };

// The box. Unchecked: surface + thin strong edge, the edge turns brand under
// the pointer (on the box or anywhere on its row). Checked and indeterminate:
// brand solid fill, the mark in on-brand. Invalid: danger edge. Disabled:
// sunken fill, subtle edge, disabled mark; no opacity, so the ring stays.
const BOX = cn(
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xs border-(length:--border-width-thin) bg-surface border-control text-on-brand outline-none transition-colors",
  "hover:border-brand group-hover/checkbox:border-brand",
  "data-checked:border-brand data-checked:bg-brand-solid data-indeterminate:border-brand data-indeterminate:bg-brand-solid",
  "data-checked:hover:bg-brand-solid-hover data-indeterminate:hover:bg-brand-solid-hover data-checked:group-hover/checkbox:bg-brand-solid-hover data-indeterminate:group-hover/checkbox:bg-brand-solid-hover",
  "aria-invalid:border-danger aria-invalid:hover:border-danger aria-invalid:group-hover/checkbox:border-danger",
  "focus-visible:focus-ring",
  "data-disabled:cursor-not-allowed data-disabled:border-subtle data-disabled:bg-sunken data-disabled:icon-disabled",
  "data-disabled:hover:border-subtle data-disabled:group-hover/checkbox:border-subtle data-disabled:hover:bg-sunken data-disabled:group-hover/checkbox:bg-sunken",
  // Checked and indeterminate stay sunken when disabled, whatever the rule order.
  "data-disabled:data-checked:border-subtle data-disabled:data-checked:bg-sunken data-disabled:data-indeterminate:border-subtle data-disabled:data-indeterminate:bg-sunken"
);

// A box on its own: an invisible square, the touch target wide, centered on
// the box, catches the taps around it without moving the layout.
const HIT = "after:absolute after:inset-[calc((100%-var(--control-touch-target))/2)]";

type RootProps = Omit<
  CheckboxPrimitive.Root.Props,
  "checked" | "defaultChecked" | "indeterminate" | "onCheckedChange" | "className" | "children" | "render"
>;

export type CheckboxProps = RootProps & {
  /** Controlled value: false · true · "indeterminate". Leave out for an uncontrolled checkbox. */
  checked?: CheckboxChecked;
  /** Uncontrolled starting value. */
  defaultChecked?: boolean;
  /** Called with the new value when the user ticks or unticks it. From "indeterminate" a click gives true. */
  onCheckedChange?: (checked: boolean) => void;
  /** Box and label size: sm 14 · md 16 · lg 20, from --control-icon-size-*. */
  size?: CheckboxSize;
  /** The visible label. Without it, give aria-label. From the dictionary, never hard-coded. */
  label?: ReactNode;
  /** A helper line under the label, read as the checkbox's description. */
  description?: ReactNode;
  /** Draws the danger edge and sets aria-invalid. Say what's wrong in text next to it. */
  invalid?: boolean;
  /** Goes on the row (the label) when there is one, else on the box. */
  className?: string;
};

function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  size = "md",
  label,
  description,
  invalid,
  disabled,
  className,
  "aria-describedby": describedBy,
  ...props
}: CheckboxProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const hasLabel = label != null && label !== false;
  const indeterminate = checked === "indeterminate";

  const box = (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={checked === undefined ? undefined : checked === true}
      defaultChecked={defaultChecked}
      indeterminate={indeterminate}
      onCheckedChange={onCheckedChange ? (next) => onCheckedChange(next) : undefined}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-labelledby={hasLabel ? labelId : undefined}
      aria-describedby={cn(description != null && descriptionId, describedBy) || undefined}
      className={cn(BOX, SIZE[size], !hasLabel && HIT, !hasLabel && className)}
      {...props}
    >
      {/* The check and the dash point nowhere: they never mirror in RTL. */}
      <CheckboxPrimitive.Indicator className="flex size-full items-center justify-center">
        {indeterminate ? <Minus aria-hidden strokeWidth={3} className="size-full" /> : <Check aria-hidden strokeWidth={3} className="size-full" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );

  if (!hasLabel) return box;

  // The row: centered in a touch-target-tall line; the box sits in a
  // one-line-tall slot (h-lh) so it lines up with the first line of the label.
  return (
    <label
      data-slot="checkbox-row"
      className={cn(
        "group/checkbox inline-flex min-h-(--control-touch-target) cursor-pointer items-center text-default",
        TEXT[size],
        disabled && "cursor-not-allowed text-disabled",
        className
      )}
    >
      <span className={cn("flex items-start", GAP[size])}>
        <span className="flex h-lh shrink-0 items-center">{box}</span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span id={labelId}>{label}</span>
          {description != null && (
            <span id={descriptionId} className={cn("text-caption", disabled ? "text-disabled" : "text-tertiary")}>
              {description}
            </span>
          )}
        </span>
      </span>
    </label>
  );
}

export { Checkbox };
