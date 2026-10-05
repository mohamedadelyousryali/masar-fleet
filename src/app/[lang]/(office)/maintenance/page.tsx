import Link from "next/link";
import { CalendarClock, Camera, CheckCircle2, Mic } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { ServiceDueItem } from "@/components/maintenance/service-due-list";
import { listMaintenance } from "@/db/queries/ops";
import { listDueServices } from "@/db/queries/preventive";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { downtimeHours } from "@/domain/maintenance/work-order";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatNumber, requestNow } from "@/lib/format";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const CLOSED_SHOWN = 8;

export default async function MaintenancePage({ searchParams }: PageProps<"/[lang]/maintenance">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const now = new Date(requestNow());
  const [sp, t, locale, data, due] = await Promise.all([searchParams, getDictionary(), getLocale(), listMaintenance(), listDueServices(now)]);
  const tm = t.maintenance;
  const tp = getInsightsDictionary(locale).pm;
  // Open work first; finished orders are history (P6 seeds 12 weeks of it), so only the latest few by default.
  const finished = (st: string) => st === "closed" || st === "cancelled";
  const active = data.workOrders.filter((w) => !finished(w.status));
  const closed = data.workOrders.filter((w) => finished(w.status));
  const showAllClosed = sp.closed === "all";
  const workOrders = [...active, ...(showAllClosed ? closed : closed.slice(0, CLOSED_SHOWN))];

  return (
    <>
      <PageHeader title={tm.title} description={tm.subtitle} />
      {!gate.canAct && <ViewOnlyNote />}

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

      {/* P6: preventive maintenance. Overdue first; one click books the service. */}
      <Card className="mb-6">
        <CardHeader className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-4 text-muted-foreground" />
              {tp.dueTitle}
              {due.length > 0 && (
                <span className="rounded-full bg-muted px-1.5 text-xs font-normal tabular-nums">{formatNumber(due.length, locale)}</span>
              )}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {tp.dueDesc} {tp.alertNote}
            </p>
          </div>
          <Link href={`/${locale}/maintenance/schedule`} className="text-sm text-primary hover:underline">
            {tp.schedule} →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {due.length === 0 ? (
            <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-status-ok" />
              {tp.dueEmpty}
            </p>
          ) : (
            <ul className="divide-y border-t">
              {due.slice(0, 6).map((row) => (
                <ServiceDueItem key={`${row.vehicle.id}-${row.service.key}`} row={row} locale={locale} t={t} tp={tp} canAct={gate.canAct} />
              ))}
            </ul>
          )}
          {due.length > 6 && (
            <Link href={`/${locale}/maintenance/schedule?state=due`} className="block border-t px-4 py-2.5 text-sm text-primary hover:underline">
              {tp.showAll} ({formatNumber(due.length, locale)}) →
            </Link>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tm.workOrders}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {workOrders.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-muted-foreground">{tm.none}</p>
            ) : (
              <ul className="divide-y">
                {workOrders.map((w) => (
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
            {closed.length > CLOSED_SHOWN && (
              <p className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
                {!showAllClosed && fill(tp.closedCount, { n: formatNumber(CLOSED_SHOWN, locale), total: formatNumber(closed.length, locale) })}
                <Link href={showAllClosed ? "?" : "?closed=all"} scroll={false} className="text-primary hover:underline">
                  {showAllClosed ? tp.showLess : tp.showAll}
                </Link>
              </p>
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
                        {i.source === "inspection"
                          ? // Raised by the rules engine for an overdue service (P6).
                            (locale === "ar" ? i.descriptionAr : i.descriptionEn) ?? tp.overdueIssue
                          : `${t.issueCategory[i.category]} · ${i.canContinue ? tm.canContinue : tm.cannotContinue}`}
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
