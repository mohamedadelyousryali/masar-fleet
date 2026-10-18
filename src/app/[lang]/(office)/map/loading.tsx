import { Skeleton } from "@/components/atoms/skeleton";

// The map is one big canvas: a filter bar and the map area.
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-40" />
      <div className="mt-4 mb-4 flex flex-wrap gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-[70svh] rounded-xl" />
    </div>
  );
}
