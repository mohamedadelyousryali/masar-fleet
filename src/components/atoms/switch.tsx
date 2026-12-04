"use client";

import { useId, type ReactNode } from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

// The one on/off switch (docs/design-system/03-components/atoms/switch.md).
// A switch acts at once: flipping it changes the setting, no Save button.
// When the choice is only applied on submit, use a checkbox.
// Built on Base UI's Switch: role="switch", aria-checked, Space to flip, a
// hidden <input> so it also posts with a form (name).
// The whole row is a <label>, so a click on the text flips it too, and the
// row is at least --control-touch-target tall (44 on touch screens).

export const SWITCH_SIZES = ["sm", "md", "lg"] as const;
export const SWITCH_CONTROL_POSITIONS = ["leading", "trailing"] as const;
export type SwitchSize = (typeof SWITCH_SIZES)[number];
export type SwitchControlPosition = (typeof SWITCH_CONTROL_POSITIONS)[number];

// One number per size, --switch-thumb: the thumb's diameter. The track is
// the thumb plus a 2px rim (spacing-0_5) on each side, two thumbs wide, so
// the thumb travels exactly one thumb. Each size reads the control tokens of
// the same size, like Checkbox and Radio: thumb 14 · 16 · 20, the same on
// every screen.
const SIZE: Record<SwitchSize, { thumb: string; text: string; gap: string }> = {
  sm: { thumb: "[--switch-thumb:var(--control-icon-size-sm)]", text: "text-caption", gap: "gap-(--control-gap-sm)" },
  md: { thumb: "[--switch-thumb:var(--control-icon-size)]", text: "text-body", gap: "gap-(--control-gap)" },
  lg: { thumb: "[--switch-thumb:var(--control-icon-size-lg)]", text: "text-body-large", gap: "gap-(--control-gap-lg)" },
};

export type SwitchProps = {
  /** On or off, when the parent owns the value. Pair with onCheckedChange. */
  checked?: boolean;
  /** On or off at first, when the switch owns the value. */
  defaultChecked?: boolean;
  /** Called with the new value as soon as the user flips it. */
  onCheckedChange?: (checked: boolean) => void;
  /** Thumb 14 · 16 · 20 (--control-icon-size-*); the track is two thumbs wide. */
  size?: SwitchSize;
  /** The visible text. From the dictionary, never hard-coded. Without it, pass aria-label. */
  label?: ReactNode;
  /** A line under the label that says what "on" does. Read as the switch's description. */
  description?: ReactNode;
  /** A number after the label, e.g. how many rows turning it on adds. Numbers never mirror. */
  count?: ReactNode;
  /** leading: the switch before the text (toolbars, forms). trailing: after it, at the row's end (settings lists). */
  controlPosition?: SwitchControlPosition;
  disabled?: boolean;
  /** Posts "on" under this name with a form. */
  name?: string;
  id?: string;
  "aria-label"?: string;
  "data-testid"?: string;
  /** Goes on the row (the label element) when there is text, else on the track: layout only. */
  className?: string;
};

function Switch({
  size = "md",
  label,
  description,
  count,
  controlPosition = "leading",
  disabled,
  className,
  "aria-label": ariaLabel,
  "data-testid": testId,
  onCheckedChange,
  ...props
}: SwitchProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const s = SIZE[size];
  const hasText = label != null || description != null;

  const control = (
    <SwitchPrimitive.Root
      {...props}
      disabled={disabled}
      aria-label={ariaLabel}
      // The name is the label alone (with the count); the description is read after it.
      aria-labelledby={label != null && !ariaLabel ? labelId : undefined}
      aria-describedby={description != null ? descriptionId : undefined}
      data-testid={testId}
      onCheckedChange={onCheckedChange ? (checked) => onCheckedChange(checked) : undefined}
      data-slot="switch"
      className={cn(
        // Track. Off: bg-neutral-solid (4.6:1 Light, 6.2:1 Dark on a surface),
        // on: bg-brand-solid. Hovering or pressing anywhere on the row (group)
        // darkens it one step. Disabled: bg-sunken, no hover.
        "inline-flex h-[calc(var(--switch-thumb)+var(--spacing-1))] w-[calc(var(--switch-thumb)*2+var(--spacing-1))] shrink-0 items-center rounded-full p-0.5 outline-none",
        "transition-colors focus-visible:focus-ring motion-reduce:transition-none",
        disabled
          ? "bg-sunken"
          : [
              "bg-neutral-solid hover:bg-neutral-solid-hover active:bg-neutral-solid-hover group-hover/switch:bg-neutral-solid-hover group-active/switch:bg-neutral-solid-hover",
              "data-checked:bg-brand-solid data-checked:hover:bg-brand-solid-hover data-checked:active:bg-brand-solid-hover data-checked:group-hover/switch:bg-brand-solid-hover data-checked:group-active/switch:bg-brand-solid-hover",
            ],
        s.thumb,
        // With a description the text starts at the top: line the track up with the label's first line.
        description != null && "mt-0.5",
        // Without text there is no row, so className goes on the track.
        !hasText && className
      )}
    >
      {/* Thumb. It moves with margin-inline-start, a logical property: toward
          the end side when on, so right in English and left in Arabic with no
          rtl: class. The slide is decorative: it stops under reduced motion. */}
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-(--switch-thumb) rounded-full",
          "transition-[margin-inline-start] duration-200 ease-out data-checked:ms-(--switch-thumb) motion-reduce:transition-none",
          // Disabled: a muted thumb on the sunken track, no lift.
          disabled ? "bg-(--color-icon-disabled)" : "bg-surface shadow-control"
        )}
      />
    </SwitchPrimitive.Root>
  );

  if (!hasText) return control;

  return (
    <label
      data-slot="switch-row"
      className={cn(
        "group/switch inline-flex min-h-(--control-touch-target) cursor-pointer select-none text-default",
        s.gap,
        description != null ? "items-start py-1" : "items-center",
        controlPosition === "trailing" && "flex-row-reverse justify-between text-start",
        disabled && "cursor-not-allowed text-disabled",
        s.text,
        className
      )}
    >
      {control}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span id={labelId} className="inline-flex items-center gap-1.5">
          {label}
          {count != null && (
            <span
              className={cn(
                "rounded-full bg-neutral-subtle px-1.5 py-0.5 text-label tabular-nums",
                // On: the brand pair (text-brand on bg-brand-subtle passes 4.5:1).
                disabled
                  ? "text-disabled"
                  : "text-tertiary group-has-[[data-checked]]/switch:bg-brand-subtle group-has-[[data-checked]]/switch:text-brand"
              )}
            >
              {count}
            </span>
          )}
        </span>
        {description != null && (
          <span id={descriptionId} className={cn("text-caption", disabled ? "text-disabled" : "text-tertiary")}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export { Switch };
