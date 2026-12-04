import { Skeleton } from "@/components/atoms/skeleton";
import { getDictionary } from "@/i18n/dictionary";

// The map is one big canvas: a filter bar and the map area.
export default async function Loading() {
  const t = await getDictionary();
  return (
    <div aria-busy="true">
      <span role="status" className="sr-only">
        {t.app.loading}
      </span>
      <Skeleton shape="text" textStyle="heading" className="w-40" />
      <div className="mt-4 mb-4 flex flex-wrap gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} radius="full" className="h-8 w-24" />
        ))}
      </div>
      <Skeleton radius="xl" className="h-[70svh]" />
    </div>
  );
}
