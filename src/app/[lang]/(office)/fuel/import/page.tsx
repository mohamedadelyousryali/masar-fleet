import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { NoAccess } from "@/components/fleet/no-access";
import { FuelImportWizard, FuelTemplateLink } from "@/components/fuel/import-wizard";
import { fuelImportContext } from "@/db/queries/ops";
import { riyadhDayKey } from "@/domain/dispatch/day-plan";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { requestNow } from "@/lib/format";

// Import fill-ups from the card company's CSV (docs/ux/fuel.md, Flow 1).
export default async function ImportFuelPage() {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate || !gate.canAct) return <NoAccess />;
  const now = new Date(requestNow());
  const [t, locale, { now: _now, ...ctx }] = await Promise.all([getDictionary(), getLocale(), fuelImportContext(now)]);
  void _now;
  const ti = t.fuel.import;
  return (
    <>
      <Link href={`/${locale}/fuel?tab=fills`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {t.fuel.tabs.fills}
      </Link>
      <PageHeader title={ti.title} description={ti.subtitle}>
        <FuelTemplateLink today={riyadhDayKey(now)} label={ti.template} />
      </PageHeader>
      <FuelImportWizard ctx={ctx} locale={locale} t={ti} />
    </>
  );
}
