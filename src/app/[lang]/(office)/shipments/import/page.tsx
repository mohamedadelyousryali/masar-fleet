import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { NoAccess } from "@/components/fleet/no-access";
import { ImportWizard } from "@/components/shipments/import-wizard";
import { importContext } from "@/db/queries/shipments";
import { riyadhDayKey } from "@/domain/dispatch/day-plan";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { requestNow } from "@/lib/format";

// Import shipments from a CSV (docs/ux/shipments.md, Flow 6).
export default async function ImportShipmentsPage() {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  if (!user || !canAct(user.role, "shipments")) return <NoAccess />;
  const now = new Date(requestNow());
  const { now: _now, ...ctx } = await importContext(now);
  void _now;
  const ti = t.shipments.import;
  return (
    <>
      <Link href={`/${locale}/shipments`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {t.shipments.detail.back}
      </Link>
      <PageHeader title={ti.title} description={ti.subtitle} />
      <ImportWizard ctx={ctx} today={riyadhDayKey(now)} locale={locale} t={ti} />
    </>
  );
}
