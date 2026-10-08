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
      <PageHeader title={ti.title} parent={{ label: t.fuel.title, href: `/${locale}/fuel?tab=fills` }}>
        <FuelTemplateLink today={riyadhDayKey(now)} label={ti.template} />
      </PageHeader>
      <FuelImportWizard ctx={ctx} locale={locale} t={ti} />
    </>
  );
}
