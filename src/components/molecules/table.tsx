import * as React from "react";
import { cn } from "@/lib/utils";

// The one table (docs/design-system/03-components/molecules/table.md).
// A plain <table> that styles its own header and body cells, so a page keeps
// writing native <tr>, <th> and <td> and only says how dense the table is:
// - size: the row height. md for lists, sm for dense boards and panels,
//   xs for previews of imported files (caption text, tight cells).
// - inset: the cells' side padding. md (12) when many columns share the
//   width, lg (16) for roomy tables with few columns.
// - nowrap: body cells stay on one line (the table scrolls sideways instead).
// The cell rules sit in :where(), so a class on one cell (a wider empty
// row, text-end) still wins over them.
// No scrolling wrapper here: the page's box (tableBox, a Card) scrolls, so a
// sticky header sticks to that box.

export const TABLE_SIZES = ["xs", "sm", "md"] as const;
export const TABLE_INSETS = ["md", "lg"] as const;
export type TableSize = (typeof TABLE_SIZES)[number];
export type TableInset = (typeof TABLE_INSETS)[number];

// --table-px / --table-th-py / --table-td-py are local to the table (not
// design tokens): each picks a step of the spacing scale.
const SIZE: Record<TableSize, string> = {
  xs: "text-caption [--table-px:var(--spacing-1_5)] [--table-th-py:var(--spacing-1_5)] [--table-td-py:var(--spacing-1)] [:where(&)_th]:font-medium",
  sm: "text-body [--table-th-py:var(--spacing-2_5)] [--table-td-py:var(--spacing-2_5)] [:where(&)_th]:text-body-strong",
  md: "text-body [--table-th-py:var(--spacing-3)] [--table-td-py:var(--spacing-3)] [:where(&)_th]:text-body-strong",
};
const INSET: Record<TableInset, string> = {
  md: "[--table-px:var(--spacing-3)]",
  lg: "[--table-px:var(--spacing-4)]",
};

export type TableProps = React.ComponentProps<"table"> & {
  /** Row height: md for lists, sm for dense boards, xs for file previews. */
  size?: TableSize;
  /** Side padding of every cell: md 12 · lg 16. Ignored at xs. */
  inset?: TableInset;
  /** Body cells never wrap. */
  nowrap?: boolean;
};

function Table({ size = "md", inset = "md", nowrap, className, ...props }: TableProps) {
  return (
    <table
      data-slot="table"
      data-size={size}
      className={cn(
        "w-full",
        size !== "xs" && INSET[inset],
        SIZE[size],
        "[:where(&)_th]:px-(--table-px) [:where(&)_th]:py-(--table-th-py) [:where(&)_th]:text-start [:where(&)_th]:whitespace-nowrap",
        "[:where(&)_td]:px-(--table-px) [:where(&)_td]:py-(--table-td-py)",
        nowrap && "[:where(&)_td]:whitespace-nowrap",
        className
      )}
      {...props}
    />
  );
}

export const TABLE_HEADER_VARIANTS = ["tinted", "plain"] as const;
export type TableHeaderVariant = (typeof TABLE_HEADER_VARIANTS)[number];

/** The header row group. tinted (default) sits on the neutral fill; plain has no fill, for a table inside a card or a panel. */
function TableHeader({ variant = "tinted", className, ...props }: React.ComponentProps<"thead"> & { variant?: TableHeaderVariant }) {
  return (
    <thead
      data-slot="table-header"
      className={cn("text-tertiary", variant === "tinted" && "bg-neutral-subtle", className)}
      {...props}
    />
  );
}

/** The body: a hairline between rows. */
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("divide-y divide-subtle", className)} {...props} />;
}

/** A row the user opens: the pointer, the hover tint, and the tint while a link inside it has keyboard focus. Put the link in the first cell, stretched over the row. */
export const tableRowLinkClass =
  "relative cursor-pointer transition-colors hover:bg-neutral-subtle/50 has-[a:focus-visible]:bg-neutral-subtle/50";

export { Table, TableHeader, TableBody };
