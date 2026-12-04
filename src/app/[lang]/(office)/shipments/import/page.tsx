import { PageHeader } from "@/components/organisms/page-header";
import { NoAccess } from "@/components/molecules/no-access";
import { ImportWizard, TemplateLink } from "@/components/shipments/import-wizard";
import { importContext, pendingImport } from "@/db/queries/shipments";
import { riyadhDayKey } from "@/domain/dispatch/day-plan";
import { IMPORT_FIELDS, type RowValues } from "@/domain/dispatch/import";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { requestNow } from "@/lib/format";

// Import shipments from a CSV (docs/ux/shipments.md, Flow 6). With rows left
// over from the last import, the page opens on them, ready to fix.
export default async function ImportShipmentsPage() {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  if (!user || !canAct(user.role, "shipments")) return <NoAccess />;
  const now = new Date(requestNow());
  const [{ now: _now, ...ctx }, pendingRows] = await Promise.all([importContext(now), pendingImport(user.id)]);
  void _now;
  const pending = pendingRows.length
    ? {
        fileName: pendingRows[0].fileName,
        rows: pendingRows.map((r) => ({
          rowNumber: r.rowNumber,
          values: Object.fromEntries(IMPORT_FIELDS.map((f) => [f, r.values[f] ?? ""])) as RowValues,
        })),
      }
    : null;
  const ti = t.shipments.import;
  return (
    <>
      <PageHeader title={ti.title} parent={{ label: t.shipments.title, href: `/${locale}/shipments` }}>
        <TemplateLink today={riyadhDayKey(now)} label={ti.template} />
      </PageHeader>
      <ImportWizard key={pendingRows.map((r) => r.id).join(",") || "new"} ctx={ctx} locale={locale} t={ti} pending={pending} />
    </>
  );
}
