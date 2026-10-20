import { Skeleton } from "@/components/atoms/skeleton";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";

// Driver "Today": the vehicle card and the big current-trip card, so the
// screen keeps its shape on a slow connection.
export default async function Loading() {
  const t = driverDictionaries[await getRootLocale()];
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        {t.loading}
      </span>
      <Skeleton radius="2xl" className="h-20" />
      <Skeleton radius="2xl" className="h-56" />
      <Skeleton radius="2xl" className="h-16" />
      <Skeleton radius="2xl" className="h-16" />
    </div>
  );
}
