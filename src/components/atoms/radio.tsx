"use client";

import { createContext, useContext, useId, type ReactNode } from "react";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { cn } from "@/lib/utils";

// Pick one from a short list (docs/design-system/03-components/atoms/radio.md).
// RadioGroup owns the value, the name and the keyboard; Radio is one choice.
// Base UI does the radio-group pattern: one tab stop, arrows move and select,
// Space selects, and Left/Right follow the reading direction from the app's
// DirectionProvider, so in Arabic Left moves to the next choice.
// The mark (circle, border, dot) is the same as Checkbox and Switch:
// --control-icon-size, border-control, brand-solid when selected.

export const RADIO_SIZES = ["sm", "md", "lg"] as const;
export const RADIO_VARIANTS = ["ghost", "outline"] as const;
export const RADIO_ORIENTATIONS = ["vertical", "horizontal"] as const;
export type RadioSize = (typeof RADIO_SIZES)[number];
export type RadioVariant = (typeof RADIO_VARIANTS)[number];
export type RadioOrientation = (typeof RADIO_ORIENTATIONS)[number];

// Each size reads the control tokens of the same size (mark 14 · 16 · 20, the
// same on every screen), like Checkbox. The label grows with the mark.
const MARK: Record<RadioSize, string> = {
  sm: "size-(--control-icon-size-sm)",
  md: "size-(--control-icon-size)",
  lg: "size-(--control-icon-size-lg)",
};
const TEXT: Record<RadioSize, string> = { sm: "text-caption", md: "text-body", lg: "text-body-large" };
const GAP: Record<RadioSize, string> = { sm: "gap-(--control-gap-sm)", md: "gap-(--control-gap)", lg: "gap-(--control-gap-lg)" };

// ghost: the mark and its label, nothing around them. outline: a framed row
// that fills with brand-subtle when chosen (a choice with a description).
const ROW: Record<RadioVariant, string> = {
  ghost: "py-1",
  outline:
    "rounded-(--control-border-radius) border-(length:--border-width-thin) border-default px-(--control-padding-x) py-2 has-data-checked:border-brand has-data-checked:bg-brand-subtle",
};

type GroupCtx = { size: RadioSize; variant: RadioVariant; disabled: boolean; invalid: boolean };
const RadioGroupContext = createContext<GroupCtx>({ size: "md", variant: "ghost", disabled: false, invalid: false });

type RadioGroupProps<Value> = Omit<RadioGroupPrimitive.Props<Value>, "className" | "render"> & {
  /** vertical (the default) stacks the choices; horizontal puts them on one line and wraps. */
  orientation?: RadioOrientation;
  /** The group fails validation: every mark gets --color-border-danger and the group aria-invalid. Point aria-describedby at the error text. */
  invalid?: boolean;
  /** Visible group label, linked with aria-labelledby. Without it, pass aria-labelledby or aria-label. */
  legend?: ReactNode;
  /** Size of every Radio inside (a Radio can still set its own). */
  size?: RadioSize;
  /** Look of every Radio inside (a Radio can still set its own). */
  variant?: RadioVariant;
  className?: string;
};

function RadioGroup<Value>({
  orientation = "vertical",
  invalid = false,
  legend,
  size = "md",
  variant = "ghost",
  disabled = false,
  className,
  children,
  ...props
}: RadioGroupProps<Value>) {
  const legendId = useId();
  const group = (
    <RadioGroupContext.Provider value={{ size, variant, disabled, invalid }}>
      <RadioGroupPrimitive<Value>
        data-slot="radio-group"
        aria-labelledby={legend ? legendId : undefined}
        aria-invalid={invalid || undefined}
        aria-orientation={orientation}
        disabled={disabled}
        className={cn(
          "flex",
          orientation === "vertical" ? "flex-col" : "flex-row flex-wrap gap-x-4",
          variant === "outline" && "gap-1.5",
          className,
        )}
        {...props}
      >
        {children}
      </RadioGroupPrimitive>
    </RadioGroupContext.Provider>
  );
  if (!legend) return group;
  return (
    <div className="flex flex-col gap-1.5">
      <span id={legendId} className={cn("text-body-strong", disabled && "text-disabled")}>
        {legend}
      </span>
      {group}
    </div>
  );
}

type RadioProps<Value> = {
  /** What the group's value becomes when this one is chosen. */
  value: Value;
  /** The visible text. From the dictionary, never hard-coded. */
  label: ReactNode;
  /** A second line under the label: what this choice means or does. */
  description?: ReactNode;
  size?: RadioSize;
  variant?: RadioVariant;
  disabled?: boolean;
  className?: string;
  /** Tests find the choice by this. */
  "data-testid"?: string;
};

function Radio<Value>({ value, label, description, size, variant, disabled, className, "data-testid": testId }: RadioProps<Value>) {
  const group = useContext(RadioGroupContext);
  const s = size ?? group.size;
  const v = variant ?? group.variant;
  const off = disabled || group.disabled;
  const labelId = useId();
  const descriptionId = useId();
  return (
    // The whole row is the hit area, at least --control-touch-target tall.
    <label
      data-slot="radio"
      className={cn(
        "group/radio flex min-h-(--control-touch-target) items-center text-default select-none",
        off ? "cursor-not-allowed text-disabled" : "cursor-pointer",
        ROW[v],
        v === "outline" && !off && "transition-colors hover:not-has-data-checked:bg-surface-hover",
        // A disabled choice keeps the plain frame even when it is the chosen one.
        v === "outline" && off && "has-data-checked:border-default has-data-checked:bg-transparent",
        className,
      )}
    >
      <span className={cn("flex items-start", GAP[s], TEXT[s])}>
        {/* One line tall, so the mark sits on the label's first line. */}
        <span className="flex h-lh shrink-0 items-center">
          <RadioPrimitive.Root<Value>
            value={value}
            disabled={disabled}
            aria-labelledby={labelId}
            aria-describedby={description ? descriptionId : undefined}
            data-testid={testId}
            data-slot="radio-mark"
            className={(state) =>
              cn(
                "flex shrink-0 items-center justify-center rounded-full border-(length:--border-width-thin) outline-none transition-colors focus-visible:focus-ring",
                MARK[s],
                state.disabled
                  ? "border-subtle bg-sunken"
                  : state.checked
                    ? cn("bg-brand-solid group-hover/radio:bg-brand-solid-hover", group.invalid ? "border-danger" : "border-brand")
                    : cn("bg-surface group-hover/radio:bg-surface-hover", group.invalid ? "border-danger" : "border-control"),
              )
            }
          >
            <RadioPrimitive.Indicator
              className={cn("size-2/5 rounded-full", off ? "bg-(--color-icon-disabled)" : "bg-surface")}
            />
          </RadioPrimitive.Root>
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span id={labelId} className={cn(description && "text-body-strong")}>
            {label}
          </span>
          {description && (
            <span id={descriptionId} className={cn("text-caption", off ? "text-disabled" : "text-tertiary")}>
              {description}
            </span>
          )}
        </span>
      </span>
    </label>
  );
}

export { RadioGroup, Radio };
export type { RadioGroupProps, RadioProps };
