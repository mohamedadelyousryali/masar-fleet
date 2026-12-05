import type { ReactNode } from "react";
import { Skeleton } from "@/components/atoms/skeleton";

// Loading state for data-heavy office pages: the page's shape, not a spinner,
// so nothing jumps when the numbers arrive. The skeletons are aria-hidden;
// this region says it: aria-busy, and the label ("Loading…", from the
// dictionary) as a visually hidden status. Pages with their own loading
// shape (the driver app, the map) wrap it in <LoadingRegion> too.
export function LoadingRegion({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">
        {label}
      </span>
      {children}
    </div>
  );
}

export function PageSkeleton({ label, kpis = 6, panels = 3 }: { label: string; kpis?: number; panels?: number }) {
  return (
    <LoadingRegion label={label}>
      <Skeleton shape="text" textStyle="heading" className="w-48" />
      <Skeleton shape="text" className="mt-2 mb-6 w-80 max-w-full" />
      {kpis > 0 && (
        <div className="grid grid-cols-2 gap-3 tablet:grid-cols-3 desktop:grid-cols-6">
          {Array.from({ length: kpis }, (_, i) => (
            <Skeleton key={i} radius="xl" className="h-20" />
          ))}
        </div>
      )}
      <div className="mt-6 grid gap-6 desktop:grid-cols-3">
        {Array.from({ length: panels }, (_, i) => (
          <Skeleton key={i} radius="xl" className={i === 0 ? "h-72 desktop:col-span-2" : "h-72"} />
        ))}
      </div>
    </LoadingRegion>
  );
}

// A list page: title, a toolbar, then table rows.
export function ListSkeleton({ label, rows = 8, toolbar = true }: { label: string; rows?: number; toolbar?: boolean }) {
  return (
    <LoadingRegion label={label}>
      <Skeleton shape="text" textStyle="heading" className="w-48" />
      <Skeleton shape="text" className="mt-2 mb-6 w-64 max-w-full" />
      {toolbar && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Skeleton shape="control" className="w-64 max-w-full" />
          <Skeleton shape="control" className="w-28" />
          <Skeleton shape="control" className="w-28" />
        </div>
      )}
      <div className="overflow-hidden rounded-xl border">
        <Skeleton radius="none" className="h-10" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-t px-4 py-3">
            <Skeleton className="h-6 w-20" />
            <Skeleton shape="text" className="flex-1" />
            <Skeleton shape="text" className="hidden w-32 tablet:flex" />
            <Skeleton radius="full" className="h-5 w-16" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

// A detail page (incident, vehicle, work order): header, then main + side column.
export function DetailSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <Skeleton shape="text" className="mb-4 w-24" />
      <div className="mb-6 flex items-center gap-4">
        <div className="flex-1">
          <Skeleton shape="text" className="w-32" />
          <Skeleton shape="text" textStyle="heading" className="mt-2 w-72 max-w-full" />
        </div>
        <Skeleton shape="control" className="w-24" />
      </div>
      <div className="layout-split">
        <div className="space-y-6">
          <Skeleton radius="xl" className="h-48" />
          <Skeleton radius="xl" className="h-64" />
        </div>
        <Skeleton radius="xl" className="h-72" />
      </div>
    </LoadingRegion>
  );
}
