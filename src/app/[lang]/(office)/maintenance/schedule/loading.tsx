import { PageHeader } from "@/components/organisms/page-header";
import { Skeleton } from "@/components/atoms/skeleton";
import { LoadingRegion } from "@/components/organisms/page-skeleton";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";

// The header and tabs don't depend on the data, so they stay put; only the
// chips and the table wait.
export default async function Loading() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <LoadingRegion label={t.app.loading} className="flex h-full min-h-0 flex-col">
      <PageHeader title={t.maintenance.title} />
      <MaintenanceTabs current="schedule" locale={locale} mt={getMaintenanceDictionary(locale)} due={0} />
      <div className="mb-3 flex gap-2">
        {["w-28", "w-20", "w-24", "w-40"].map((w) => (
          <Skeleton key={w} radius="full" className={`h-8 ${w}`} />
        ))}
      </div>
      <Skeleton shape="control" className="mb-3 w-64 max-w-full" />
      <div className="overflow-hidden rounded-xl border">
        <Skeleton radius="none" className="h-10" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} radius="none" className="mt-px h-12 opacity-60" />
        ))}
      </div>
    </LoadingRegion>
  );
}
