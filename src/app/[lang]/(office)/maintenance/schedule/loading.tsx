import { PageHeader } from "@/components/organisms/page-header";
import { Skeleton } from "@/components/atoms/skeleton";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";

// The header and tabs don't depend on the data, so they stay put; only the
// chips and the table wait.
export default async function Loading() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <div className="flex h-full min-h-0 flex-col" aria-busy="true" aria-live="polite">
      <PageHeader title={t.maintenance.title} />
      <MaintenanceTabs current="schedule" locale={locale} mt={getMaintenanceDictionary(locale)} due={0} />
      <div className="mb-3 flex gap-2">
        {[28, 20, 22, 44].map((w, i) => (
          <Skeleton key={i} className="h-8 rounded-full" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <Skeleton className="mb-3 h-9 w-64 max-w-full rounded-lg" />
      <div className="overflow-hidden rounded-xl border">
        <Skeleton className="h-10 rounded-none" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="mt-px h-12 rounded-none opacity-60" />
        ))}
      </div>
    </div>
  );
}
