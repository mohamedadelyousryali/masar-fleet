import { cn } from "@/lib/utils";

// The small two-or-three-way view switch (Map | List, Shipments | By vehicle).
// Classes rather than a component, so a segment can be a <button> or a <Link>.
export const segmentedClass =
  "inline-flex shrink-0 rounded-lg border border-border bg-card p-0.5 dark:bg-transparent";

export function segmentClass(active: boolean) {
  return cn(
    "flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-3.5",
    active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
  );
}
