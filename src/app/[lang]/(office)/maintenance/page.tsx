import Link from "next/link";
import { CalendarClock, Camera, CheckCircle2, Mic, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { IssueActions } from "@/components/maintenance/issue-actions";
import { ServiceDueItem } from "@/components/maintenance/service-due-list";
import { listMaintenance } from "@/db/queries/ops";
import { listDueServices } from "@/db/queries/preventive";
import type { Severity } from "@/db/schema";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { STAGES, downtimeHours, stageOf, type Stage } from "@/domain/maintenance/work-order";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
const HISTORY_SHOWN = 20;
type Filter = "active" | Stage;

// The maintenance queue (docs/ux/maintenance.md): numbers, new reports to
// triage, services due, and the work orders by stage.
export default async function MaintenancePage({ searchParams }: PageProps<"/[lang]/maintenance">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const now = new Date(requestNow());
  const [sp, t, locale, data, due] = await Promise.all([searchParams, getDictionary(), getLocale(), listMaintenance(), listDueServices(now)]);
  const tm = t.maintenance;
  const tp = getInsightsDictionary(locale).pm;
  const mt = getMaintenanceDictionary(locale);

  const filter: Filter = STAGES.includes(sp.stage as Stage) ? (sp.stage as Stage) : "active";
  const counts = Object.fromEntries(STAGES.map((st) => [st, data.workOrders.filter((w) => stageOf(w.status) === st).length])) as Record<Stage, number>;
  const waitingParts = data.workOrders.filter((w) => w.status === "waiting_parts").length;
  const showAll = sp.all === "1";
  const shown =
    filter === "active"
      ? data.workOrders
          .filter((w) => stageOf(w.status) !== "history")
          // By stage, then oldest first: what has waited longest is on top.
          .sort((a, b) => STAGES.indexOf(stageOf(a.status)) - STAGES.indexOf(stageOf(b.status)) || +a.createdAt - +b.createdAt)
      : data.workOrders.filter((w) => stageOf(w.status) === filter);
  const workOrders = filter === "history" && !showAll ? shown.slice(0, HISTORY_SHOWN) : shown;

  const newReports = data.issues
    .filter((i) => i.status === "open")
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || +b.createdAt - +a.createdAt);

  const tiles: { key: keyof typeof mt.tiles; n: number; href: string }[] = [
    { key: "needs_workshop", n: counts.needs_workshop, href: "?stage=needs_workshop" },
    { key: "in_workshop", n: counts.in_workshop, href: "?stage=in_workshop" },
    { key: "waiting_parts", n: waitingParts, href: "?stage=in_workshop" },
    { key: "to_approve", n: counts.to_approve, href: "?stage=to_approve" },
  ];
  const chips: { key: Filter; label: string; n: number }[] = [
    { key: "active", label: mt.active, n: data.workOrders.length - counts.history },
    ...STAGES.map((st) => ({ key: st, label: mt.stages[st], n: counts[st] })),
  ];

  const reporter = (i: (typeof newReports)[number]) =>
    i.source === "inspection" ? mt.reports.plan : i.source === "alert" ? mt.reports.alert : i.reporter ? fill(mt.reports.driver, { name: locale === "ar" ? i.reporter.nameAr : i.reporter.nameEn }) : null;

  return (
    <>
      <PageHeader title={tm.title}>
        {gate.canAct && (
          <Link href={`/${locale}/maintenance/new`} className={buttonVariants({ size: "sm" })} data-testid="new-wo">
            <Plus className="size-4" />
            {mt.newWorkOrder}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Link
            key={tile.key}
            href={tile.href}
            scroll={false}
            className="rounded-xl border bg-card px-4 py-3 transition-colors hover:bg-muted/40"
            data-testid={`tile-${tile.key}`}
          >
            <span className="block text-xs text-muted-foreground">{mt.tiles[tile.key]}</span>
            <span className={cn("block tabular-nums", tile.n > 0 ? "text-2xl font-semibold" : "text-lg text-muted-foreground")}>{formatNumber(tile.n, locale)}</span>
          </Link>
        ))}
      </div>

      <Card className="mb-6" data-testid="new-reports">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {mt.reports.title}
            {newReports.length > 0 && <span className="rounded-full bg-muted px-1.5 text-xs font-normal tabular-nums">{formatNumber(newReports.length, locale)}</span>}
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{mt.reports.hint}</p>
        </CardHeader>
        <CardContent className="p-0">
          {newReports.length === 0 ? (
            <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" />
              {mt.reports.empty}
            </p>
          ) : (
            <ul className="divide-y border-t">
              {newReports.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm" data-testid="report-row">
                  <Link href={`/${locale}/vehicles/${i.vehicle.id}`} prefetch={false}>
                    <PlateNumber letters={i.vehicle.plateLetters} number={i.vehicle.plateNumber} />
                  </Link>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      {i.source === "inspection"
                        ? // Raised by the rules engine for an overdue service (P6).
                          (locale === "ar" ? i.descriptionAr : i.descriptionEn) ?? tp.overdueIssue
                        : `${t.issueCategory[i.category]} · ${i.canContinue ? tm.canContinue : tm.cannotContinue}`}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      {reporter(i) && <span>{reporter(i)}</span>}
                      <span>{formatAgo(i.createdAt, locale)}</span>
                      {i.hasPhoto && <Camera className="size-3" aria-label={tm.photo} />}
                      {i.hasVoiceNote && <Mic className="size-3" aria-label={tm.voice} />}
                      {i.incidentId && (
                        <Link href={`/${locale}/incidents/${i.incidentId}`} className="text-brand-text hover:underline">
                          {t.incidents.number} →
                        </Link>
                      )}
                    </span>
                  </span>
                  <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
                  {gate.canAct && (
                    <div className="w-full sm:w-auto">
                      <IssueActions issueId={i.id} vehicleId={i.vehicleId} openWorkOrder={i.openWorkOrder} locale={locale} mr={mt.reports} errors={mt.errors} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* P6: preventive maintenance. Overdue first; one click books the service. */}
      <Card className="mb-6">
        <CardHeader className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-4 text-muted-foreground" />
              {tp.dueTitle}
              {due.length > 0 && <span className="rounded-full bg-muted px-1.5 text-xs font-normal tabular-nums">{formatNumber(due.length, locale)}</span>}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {tp.dueDesc} {tp.alertNote}
            </p>
          </div>
          <Link href={`/${locale}/maintenance/schedule`} className="text-sm text-brand-text hover:underline">
            {tp.schedule} →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {due.length === 0 ? (
            <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" />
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
            <Link href={`/${locale}/maintenance/schedule?state=due`} className="block border-t px-4 py-2.5 text-sm text-brand-text hover:underline">
              {tp.showAll} ({formatNumber(due.length, locale)}) →
            </Link>
          )}
        </CardContent>
      </Card>

      <Card id="work-orders" data-testid="work-orders">
        <CardHeader>
          <CardTitle>{tm.workOrders}</CardTitle>
          <nav className="mt-2 flex flex-wrap gap-2" aria-label={tm.workOrders}>
            {chips.map((c) => (
              <Link
                key={c.key}
                href={c.key === "active" ? "?" : `?stage=${c.key}`}
                scroll={false}
                aria-current={filter === c.key ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs",
                  filter === c.key ? "border-primary/40 bg-brand-subtle font-medium text-brand-subtle-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
                data-testid={`stage-${c.key}`}
              >
                {c.label}
                <span className="tabular-nums opacity-80">{formatNumber(c.n, locale)}</span>
              </Link>
            ))}
          </nav>
        </CardHeader>
        <CardContent className="p-0">
          {workOrders.length === 0 ? (
            <p className="border-t px-4 py-4 text-sm text-muted-foreground">{mt.emptyStage}</p>
          ) : (
            <ul className="divide-y border-t">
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
                        {w.owner && ` · ${locale === "ar" ? w.owner.nameAr : w.owner.nameEn}`}
                      </span>
                    </span>
                    <StatusBadge tone={workOrderTone[w.status]}>{t.woStatus[w.status]}</StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {filter === "history" && shown.length > HISTORY_SHOWN && (
            <p className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
              {!showAll && fill(tp.closedCount, { n: formatNumber(HISTORY_SHOWN, locale), total: formatNumber(shown.length, locale) })}
              <Link href={showAll ? "?stage=history" : "?stage=history&all=1"} scroll={false} className="text-brand-text hover:underline">
                {showAll ? tp.showLess : tp.showAll}
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
