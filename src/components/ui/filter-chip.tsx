import { cn } from "@/lib/utils";

// The one look for filter chips (Preventive maintenance, Live map):
// 28px pill, hairline border, brand tint when on. A link-based chip
// (the filter lives in the URL) uses `chipClass`; a button-based one
// (local state) uses <FilterChip>.
export const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
    active
      ? "border-primary/40 bg-primary/10 font-medium text-primary"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );

export function FilterChip({
  active,
  className,
  ...props
}: React.ComponentProps<"button"> & { active: boolean }) {
  return <button type="button" aria-pressed={active} className={cn(chipClass(active), className)} {...props} />;
}
