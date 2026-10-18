import { Skeleton } from "@/components/atoms/skeleton";

// Driver "Today": the vehicle card and the big current-trip card, so the
// screen keeps its shape on a slow connection.
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-56 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
    </div>
  );
}
