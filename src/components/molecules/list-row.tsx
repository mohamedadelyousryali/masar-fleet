import { cn } from "@/lib/utils";

// The one tappable row inside a list (docs/design-system/03-components/molecules/list-row.md):
// a notification in the bell, a vehicle in a picker. The whole row is the
// target; it fills the list's width and starts its text at the start edge.
//
// selected: the row that is picked now (a light brand tint).
// unread:   a row that hasn't been seen (the brand tint, stronger).

export function listRowClass({ selected = false, unread = false, className }: { selected?: boolean; unread?: boolean; className?: string } = {}) {
  return cn(
    "flex w-full items-center gap-3 px-3 py-2 text-start text-body transition-colors outline-none hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:focus-ring-inset",
    "disabled:pointer-events-none disabled:text-disabled",
    selected && "bg-brand-subtle",
    unread && "bg-brand-subtle",
    className,
  );
}

export type ListRowProps = React.ComponentProps<"button"> & {
  selected?: boolean;
  unread?: boolean;
};

export function ListRow({ selected, unread, className, ...props }: ListRowProps) {
  return <button type="button" {...props} className={listRowClass({ selected, unread, className })} />;
}
