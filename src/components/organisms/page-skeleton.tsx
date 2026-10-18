import { Skeleton } from "@/components/atoms/skeleton";

// Loading state for data-heavy office pages: the page's shape, not a spinner,
// so nothing jumps when the numbers arrive.
export function PageSkeleton({ kpis = 6, panels = 3 }: { kpis?: number; panels?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 mb-6 h-4 w-80 max-w-full" />
      {kpis > 0 && (
        <div className="grid grid-cols-2 gap-3 tablet:grid-cols-3 desktop:grid-cols-6">
          {Array.from({ length: kpis }, (_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      )}
      <div className="mt-6 grid gap-6 desktop:grid-cols-3">
        {Array.from({ length: panels }, (_, i) => (
          <Skeleton key={i} className={i === 0 ? "h-72 rounded-xl desktop:col-span-2" : "h-72 rounded-xl"} />
        ))}
      </div>
    </div>
  );
}

// A list page: title, a toolbar, then table rows.
export function ListSkeleton({ rows = 8, toolbar = true }: { rows?: number; toolbar?: boolean }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 mb-6 h-4 w-64 max-w-full" />
      {toolbar && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Skeleton className="h-9 w-64 max-w-full rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      )}
      <div className="overflow-hidden rounded-xl border">
        <Skeleton className="h-10 rounded-none" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-t px-4 py-3">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="hidden h-4 w-32 tablet:block" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// A detail page (incident, vehicle, work order): header, then main + side column.
export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <Skeleton className="mb-4 h-4 w-24" />
      <div className="mb-6 flex items-center gap-4">
        <div className="flex-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-2 h-7 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <div className="layout-split">
        <div className="space-y-6">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
