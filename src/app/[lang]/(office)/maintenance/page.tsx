import Link from "next/link";
import { Camera, Mic } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { listMaintenance } from "@/db/queries/ops";
import { downtimeHours } from "@/domain/maintenance/work-order";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatNumber, requestNow } from "@/lib/format";

export default async function MaintenancePage() {
  const [t, locale, data] = await Promise.all([getDictionary(), getLocale(), listMaintenance()]);
  const tm = t.maintenance;
  const now = new Date(requestNow());

  return (
    <>
      <PageHeader title={tm.title} description={tm.subtitle} />

      {data.inWorkshop.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{tm.inWorkshop}:</span>
          {data.inWorkshop.map((v) => (
            <Link key={v.id} href={`/${locale}/vehicles/${v.id}`}>
              <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tm.workOrders}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.workOrders.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-muted-foreground">{tm.none}</p>
            ) : (
              <ul className="divide-y">
                {data.workOrders.map((w) => (
                  <li key={w.id}>
                    <Link href={`/${locale}/maintenance/${w.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted/40">
                      <PlateNumber letters={w.vehicle.plateLetters} number={w.vehicle.plateNumber} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{locale === "ar" ? w.titleAr : w.titleEn}</span>
                        <span className="text-xs text-muted-foreground">
                          <span dir="ltr">WO-{w.number}</span>
                          {w.workshop && ` · ${locale === "ar" ? w.workshop.nameAr : w.workshop.nameEn}`}
                          {w.startedAt && ` · ${fill(tm.hours, { h: formatNumber(downtimeHours(w.startedAt, w.closedAt, now), locale) })}`}
                        </span>
                      </span>
                      <StatusBadge tone={workOrderTone[w.status]}>{t.woStatus[w.status]}</StatusBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{tm.issues}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.issues.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-muted-foreground">{tm.none}</p>
            ) : (
              <ul className="divide-y">
                {data.issues.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <PlateNumber letters={i.vehicle.plateLetters} number={i.vehicle.plateNumber} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {t.issueCategory[i.category]} · {i.canContinue ? tm.canContinue : tm.cannotContinue}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {formatAgo(i.createdAt, locale)}
                        {i.hasPhoto && <Camera className="size-3" aria-label={tm.photo} />}
                        {i.hasVoiceNote && <Mic className="size-3" aria-label={tm.voice} />}
                      </span>
                    </span>
                    <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
                    {i.incidentId && (
                      <Link href={`/${locale}/incidents/${i.incidentId}`} className="text-xs text-primary hover:underline">
                        {t.incidents.number} →
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
