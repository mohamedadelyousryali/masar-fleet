"use client";

import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// The shared look for every toolbar control: white, a thin gray border, 32px.
export const control =
  "h-7 rounded-lg border border-default bg-surface text-xs transition-[color,background-color,border-color,box-shadow] outline-none hover:border-strong focus-visible:border-focus focus-visible:ring-3 focus-visible:ring-focus/40 disabled:pointer-events-none disabled:opacity-50 dark:bg-transparent";

// The same select sized to sit with a form's 36px inputs.
export const fieldSelect = "h-9 w-full justify-between text-sm";

// A select that opens the app's own menu instead of the browser's list:
//   [Status: All ⌄]  →  rounded popover, the chosen item ticked.
// `label` prefixes the value ("Status: Open"); `active` marks a filter that
// narrows the data (brand border).
export function SelectMenu({
  value,
  options,
  onChange,
  label,
  ariaLabel,
  active,
  disabled,
  className,
  testId,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  label?: string;
  ariaLabel?: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  testId?: string;
}) {
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        data-testid={testId}
        className={cn(
          control,
          "group inline-flex shrink-0 items-center gap-1.5 ps-2.5 pe-2 text-default hover:bg-surface-hover data-popup-open:border-strong data-popup-open:bg-surface-hover dark:hover:bg-surface-hover/60",
          active && "border-brand text-brand hover:border-brand data-popup-open:border-brand",
          className,
        )}
      >
        {label && (
          <span className={cn("text-tertiary", active && "text-brand/80")}>{label}:</span>
        )}
        <span className="truncate">{current}</span>
        <ChevronDown className="size-3 shrink-0 text-icon-tertiary transition-transform group-data-popup-open:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto min-w-(--anchor-width) rounded-xl p-1.5 shadow-lg">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(String(v))}>
          {options.map((o) => (
            <DropdownMenuRadioItem
              key={o.value}
              value={o.value}
              closeOnClick
              className="rounded-md py-1.5 text-sm data-checked:font-medium"
            >
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
