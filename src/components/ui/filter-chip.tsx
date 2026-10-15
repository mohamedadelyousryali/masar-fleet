import { cn } from "@/lib/utils";

// The one look for filter chips (Preventive maintenance, Live map):
// 28px pill, hairline border, brand tint when on. A link-based chip
// (the filter lives in the URL) uses `chipClass`; a button-based one
// (local state) uses <FilterChip>.
export const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-focus/40",
    active
      ? "border-brand/40 bg-brand-solid/10 font-medium text-brand"
      : "text-tertiary hover:bg-neutral-subtle hover:text-default",
  );

export function FilterChip({
  active,
  className,
  ...props
}: React.ComponentProps<"button"> & { active: boolean }) {
  return <button type="button" aria-pressed={active} className={cn(chipClass(active), className)} {...props} />;
}
