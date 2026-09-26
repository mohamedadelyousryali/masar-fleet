import { Skeleton } from "@/components/ui/skeleton";

// Loading state for data-heavy office pages: the page's shape, not a spinner,
// so nothing jumps when the numbers arrive.
export function PageSkeleton({ kpis = 6, panels = 3 }: { kpis?: number; panels?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 mb-6 h-4 w-80 max-w-full" />
      {kpis > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: kpis }, (_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      )}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {Array.from({ length: panels }, (_, i) => (
          <Skeleton key={i} className={i === 0 ? "h-72 rounded-xl xl:col-span-2" : "h-72 rounded-xl"} />
        ))}
      </div>
    </div>
  );
}
