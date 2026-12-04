import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

// The one list of facts (docs/design-system/03-components/molecules/description-list.md).
// Label on the start side, value on the end side, a hairline between rows:
// a vehicle's details, a shipment's customer and window, a document's number
// and expiry. A <dl> of <div> rows, so screen readers pair each label with
// its value.

/** The list: a hairline between its rows. */
export function DescriptionList({ className, ...props }: ComponentProps<"dl">) {
  return <dl data-slot="description-list" className={cn("divide-y", className)} {...props} />;
}

export type DescriptionRowProps = {
  /** The fact's name, from the dictionary. */
  label: ReactNode;
  /** A leading icon before the label (lucide component), for a short list in a panel. */
  icon?: React.ComponentType<{ className?: string }>;
  /** The value. */
  children: ReactNode;
  /** Layout tweaks on the row (items-center, py-2.5). */
  className?: string;
  /** Classes on the value (font-mono for a code, truncate for a long name). */
  valueClassName?: string;
  /** dir="ltr" on the value for codes, plates and numbers that never mirror. */
  valueDir?: "ltr";
};

/** One fact. With an icon the row is a 44px touch-height row; without, a compact one. */
export function DescriptionRow({ label, icon: Icon, children, className, valueClassName, valueDir }: DescriptionRowProps) {
  return (
    <div className={cn(Icon ? "flex min-h-11 items-center justify-between gap-3 py-2.5" : "flex justify-between gap-4 py-2", className)}>
      <dt className={cn("text-tertiary", Icon && "flex shrink-0 items-center gap-2")}>
        {Icon && <Icon className="icon-size-md" />}
        {label}
      </dt>
      <dd dir={valueDir} className={cn("text-end", valueClassName)}>
        {children}
      </dd>
    </div>
  );
}
