import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/utils";

// The one multi-line text field (docs/design-system/03-components/atoms/textarea.md).
// Same look as input: control radius and side padding, surface fill, thin
// border, the focus ring, a danger border when invalid. A native <textarea>
// underneath, so every native prop (value, onChange, required, maxLength,
// autoFocus, onPaste…) passes through.

export const TEXTAREA_SIZES = ["md", "lg"] as const;
export type TextareaSize = (typeof TEXTAREA_SIZES)[number];

// md: office forms, text-body like every form field. lg: the driver app,
// text-body-large (16px, so iOS doesn't zoom on focus) with more room.
// --textarea-py feeds the min/max height sums below, so a row count always
// means the same height. py-2 puts the first line where input's text sits on
// touch screens.
const SIZE: Record<TextareaSize, string> = {
  md: "[--textarea-py:var(--spacing-2)] px-(--control-padding-x) text-body",
  lg: "[--textarea-py:var(--spacing-2_5)] px-3 text-body-large",
};

export type TextareaProps = Omit<ComponentProps<"textarea">, "size"> & {
  /** md = office forms; lg = the driver app (larger text, more room). */
  size?: TextareaSize;
  /** Lines it shows when empty. */
  rows?: number;
  /** Grow with the text from `rows` up to this many lines, then scroll. Leave out for a fixed height the user can drag taller. */
  maxRows?: number;
  /** Draws the error state and sets aria-invalid. Pair it with aria-describedby to the error text. */
  invalid?: boolean;
};

function Textarea({ size = "md", rows = 3, maxRows, invalid, className, style, "aria-invalid": ariaInvalid, ...props }: TextareaProps) {
  const grows = maxRows !== undefined && maxRows > rows;
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      style={{ "--textarea-rows": rows, ...(grows && { "--textarea-max-rows": maxRows }), ...style } as CSSProperties}
      className={cn(
        "block w-full min-w-0 rounded-(--control-border-radius) border border-control bg-surface py-(--textarea-py) text-start text-default",
        // Free text mixes Arabic and English: each paragraph takes the
        // direction of its first letter, an empty field keeps the page's.
        "[unicode-bidi:plaintext]",
        "transition-colors motion-reduce:transition-none placeholder:text-placeholder",
        // rows lines + the padding + the border: the height for `rows`, also
        // when field-sizing ignores the rows attribute.
        "min-h-[calc(var(--textarea-rows)*1lh+2*var(--textarea-py)+2*var(--border-width-thin))]",
        grows
          ? "resize-none field-sizing-content max-h-[calc(var(--textarea-max-rows)*1lh+2*var(--textarea-py)+2*var(--border-width-thin))]"
          : "resize-y pointer-coarse:resize-none",
        "read-write:hover:border-control-hover focus-visible:border-focus focus-visible:focus-ring",
        "aria-invalid:border-danger aria-invalid:read-write:hover:border-danger aria-invalid:focus-visible:border-danger",
        "read-only:bg-sunken",
        "disabled:cursor-not-allowed disabled:border-subtle disabled:bg-sunken disabled:text-disabled disabled:placeholder:text-disabled",
        SIZE[size],
        className
      )}
      {...props}
      aria-invalid={invalid || ariaInvalid || undefined}
    />
  );
}

export { Textarea };
