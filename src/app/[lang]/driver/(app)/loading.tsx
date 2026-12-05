import { Skeleton } from "@/components/atoms/skeleton";
import { LoadingRegion } from "@/components/organisms/page-skeleton";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";

// Driver "Today": the vehicle card and the big current-trip card, so the
// screen keeps its shape on a slow connection.
export default async function Loading() {
  const t = driverDictionaries[await getRootLocale()];
  return (
    <LoadingRegion label={t.loading} className="flex flex-col gap-4">
      <Skeleton radius="2xl" className="h-20" />
      <Skeleton radius="2xl" className="h-56" />
      <Skeleton radius="2xl" className="h-16" />
      <Skeleton radius="2xl" className="h-16" />
    </LoadingRegion>
  );
}
