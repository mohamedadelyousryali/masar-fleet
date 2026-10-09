import Link from "next/link";
import { Bell, CalendarClock, CheckCircle2, Clock, Plus, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { PanelHost, PanelTrigger } from "@/components/ui/side-panel";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { ReportPanel, TypeBadge, WorkOrderPanel, reportTitle, type Report, type WoType } from "@/components/maintenance/board-panel";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { getWorkOrder, listMaintenance } from "@/db/queries/ops";
import type { Severity } from "@/db/schema";
import { serviceOfTitle } from "@/domain/maintenance/preventive";
import { downtimeHours, stageOf, type Stage } from "@/domain/maintenance/work-order";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatDate, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import type { Locale } from "@/i18n/config";

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
const COLUMNS = ["needs_workshop", "waiting_checkin", "in_workshop", "to_approve"] as const satisfies Stage[];
const DAY = 86_400_000;

type Data = Awaited<ReturnType<typeof listMaintenance>>;
type Wo = Data["workOrders"][number];

// The maintenance board (docs/ux/maintenance.md): new reports, then work
// orders by stage. A card opens the side panel; the URL carries it.
export default async function MaintenancePage({ searchParams }: PageProps<"/[lang]/maintenance">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const now = requestNow();
  const [sp, t, locale, data] = await Promise.all([searchParams, getDictionary(), getLocale(), listMaintenance()]);
  const tm = t.maintenance;
  const mt = getMaintenanceDictionary(locale);
  const mb = mt.board;
  const n = (x: number) => formatNumber(x, locale);
  const tab = param(sp, "tab") === "history" ? "history" : "active";

  // Preventive when it came from the service plan, accident when opened
  // from an incident, otherwise a repair.
  const planned = new Set(data.issues.filter((i) => i.source === "inspection" && i.workOrderId).map((i) => i.workOrderId));
  const typeOf = (w: { id: string; incidentId: string | null; titleAr: string; titleEn: string }): WoType =>
    w.incidentId ? "incident" : planned.has(w.id) || serviceOfTitle(w.titleAr, w.titleEn) ? "preventive" : "repair";

  const header = (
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
    </>
  );

  if (tab === "history") {
    const q = param(sp, "q");
    const size = pageSize(param(sp, "size"));
    const rows = data.workOrders
      .filter((w) => stageOf(w.status) === "history")
      .filter((w) => matches(q, `WO-${w.number}`, w.number, w.titleAr, w.titleEn, ...plateSearchText(w.vehicle.plateLetters, w.vehicle.plateNumber)))
      .sort((a, b) => +(b.closedAt ?? b.createdAt) - +(a.closedAt ?? a.createdAt));
    const p = paginate(rows, param(sp, "page"), size);
    const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
    const td = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";
    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        <MaintenanceTabs current="history" locale={locale} mt={mt} />
        <div className="flex min-h-0 flex-1 flex-col">
          <DataTable
            filters={[]}
            summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
            page={p.page}
            pages={p.pages}
            size={size}
            empty={p.total === 0}
            labels={{ ...t.list, search: mb.historySearch }}
          >
            <table className="w-full min-w-[calc(100cqw-2px)] text-sm" data-testid="wo-history-table">
              <thead className="bg-muted text-muted-foreground">
                <tr className={th}>
                  <th>{mb.cols.wo}</th>
                  <th>{mb.cols.vehicle}</th>
                  <th>{mb.cols.title}</th>
                  <th>{mb.cols.type}</th>
                  <th>{mb.cols.workshop}</th>
                  <th>{mb.cols.closed}</th>
                  <th className="text-end!">{mb.cols.downtime}</th>
                  <th className="text-end!">{mb.cols.cost}</th>
                  <th>{mb.cols.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {p.rows.map((w) => (
                  <tr key={w.id} className={cn(td, "hover:bg-muted/50")}>
                    <td>
                      <Link href={`/${locale}/maintenance/${w.id}`} dir="ltr" className="font-medium text-brand-text tabular-nums hover:underline">
                        WO-{w.number}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/${locale}/vehicles/${w.vehicle.id}`} prefetch={false} dir="ltr" className="tabular-nums hover:underline">
                        {w.vehicle.plateNumber} {w.vehicle.plateLetters}
                      </Link>
                    </td>
                    <td className="max-w-64 truncate">{locale === "ar" ? w.titleAr : w.titleEn}</td>
                    <td>
                      <TypeBadge type={typeOf(w)} mt={mt} />
                    </td>
                    <td className="max-w-48 truncate">{w.workshop ? (locale === "ar" ? w.workshop.nameAr : w.workshop.nameEn) : "—"}</td>
                    <td className="tabular-nums">{w.closedAt ? formatDate(w.closedAt, locale) : "—"}</td>
                    <td className="text-end tabular-nums">{w.startedAt ? fill(tm.hours, { h: n(downtimeHours(w.startedAt, w.closedAt, new Date(now))) }) : "—"}</td>
                    <td className="text-end tabular-nums">{w.costSar !== null ? n(w.costSar) : "—"}</td>
                    <td>
                      <StatusBadge tone={workOrderTone[w.status]}>{t.woStatus[w.status]}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>
      </div>
    );
  }

  const reports = data.issues
    .filter((i) => i.status === "open")
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || +b.createdAt - +a.createdAt);
  const active = data.workOrders.filter((w) => stageOf(w.status) !== "history");
  // Oldest first in each column: what has waited longest is on top.
  const column = (st: Stage) => active.filter((w) => stageOf(w.status) === st).sort((a, b) => +since(a) - +since(b));

  // The panel: ?wo=<id> or ?report=<id>.
  const href = (changes: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(changes)) u.set(k, v);
    const qs = u.toString();
    return `/${locale}/maintenance${qs ? `?${qs}` : ""}`;
  };
  const woId = param(sp, "wo");
  const reportId = param(sp, "report");
  const openWo = woId && active.some((w) => w.id === woId) ? await getWorkOrder(woId) : null;
  const openReport = !openWo && reportId ? (reports.find((i) => i.id === reportId) ?? null) : null;

  const source = (i: Report) =>
    i.source === "inspection" ? mt.reports.plan : i.source === "alert" ? mt.reports.alert : i.reporter ? fill(mt.reports.driver, { name: locale === "ar" ? i.reporter.nameAr : i.reporter.nameEn }) : null;

  // Compact numbers beside the tabs.
  const monthStart = new Date(now);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const closed30 = data.workOrders.filter((w) => w.status === "closed" && w.startedAt && w.closedAt && now - +w.closedAt < 30 * DAY);
  const kpis = [
    { label: mb.kpi.offRoad, value: n(active.filter((w) => ["in_progress", "waiting_parts", "completed"].includes(w.status)).length) },
    {
      label: mb.kpi.avgDowntime,
      value: closed30.length ? fill(tm.hours, { h: n(Math.round(closed30.reduce((a, w) => a + downtimeHours(w.startedAt, w.closedAt, new Date(now)), 0) / closed30.length)) }) : "—",
    },
    {
      label: mb.kpi.monthCost,
      value: `${n(data.workOrders.filter((w) => w.status === "closed" && w.closedAt && +w.closedAt >= +monthStart).reduce((a, w) => a + (w.costSar ?? 0), 0))} ${t.fuel.sar}`,
    },
  ];

  return (
    // The page never scrolls: the board takes the height left, each column scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <MaintenanceTabs current="active" locale={locale} mt={mt}>
        <dl className="ms-auto hidden gap-5 pb-2 text-xs md:flex" data-testid="board-kpis">
          {kpis.map((k) => (
            <div key={k.label} className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground">{k.label}</dt>
              <dd className="font-semibold tabular-nums">{k.value}</dd>
            </div>
          ))}
        </dl>
      </MaintenanceTabs>

      <PanelHost hasPanel={Boolean(openWo || openReport)}>
        <div className="flex min-w-0 flex-1 gap-3 overflow-x-auto pb-1" data-testid="board">
          <Column title={mt.reports.title} count={reports.length} accent="bg-warning" testid="col-reports" locale={locale}>
            {reports.length === 0 ? (
              <p className="flex items-center gap-2 p-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-4 text-success" />
                {mb.reportsEmpty}
              </p>
            ) : (
              reports.map((i) => (
                <PanelTrigger
                  key={i.id}
                  href={href({ report: i.id })}
                  active={i.id === openReport?.id}
                  label={`${i.vehicle.plateNumber} ${i.vehicle.plateLetters} · ${reportTitle(i, t, locale)}`}
                  className={card(i.id === openReport?.id)}
                  data-testid="report-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <PlateNumber letters={i.vehicle.plateLetters} number={i.vehicle.plateNumber} />
                    {/* Only urgency worth flagging on a card; the rest are routine. */}
                    {(i.severity === "critical" || i.severity === "high") && <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>}
                  </div>
                  <p className="mt-2 line-clamp-2 font-medium">{reportTitle(i, t, locale)}</p>
                  {i.source !== "inspection" && (
                    <p className={cn("text-xs", i.canContinue ? "text-muted-foreground" : "text-destructive")}>{i.canContinue ? tm.canContinue : tm.cannotContinue}</p>
                  )}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    {i.source === "inspection" ? <CalendarClock className="size-3.5" /> : i.source === "alert" ? <Bell className="size-3.5" /> : <User className="size-3.5" />}
                    <span className="min-w-0 truncate">{source(i)}</span>
                    <span className="ms-auto shrink-0">{formatAgo(i.createdAt, locale, now)}</span>
                  </p>
                </PanelTrigger>
              ))
            )}
          </Column>
          {COLUMNS.map((st) => {
            const wos = column(st);
            return (
              <Column key={st} title={mt.stages[st]} count={wos.length} accent={ACCENT[st]} testid={`col-${st}`} locale={locale}>
                {wos.length === 0 ? (
                  <p className="p-2 text-xs text-muted-foreground">{mb.empty}</p>
                ) : (
                  wos.map((w) => <WoCard key={w.id} w={w} type={typeOf(w)} href={href({ wo: w.id })} active={w.id === openWo?.id} locale={locale} now={now} mt={mt} sar={t.fuel.sar} />)
                )}
              </Column>
            );
          })}
        </div>
        {openWo && <WorkOrderPanel wo={openWo} type={typeOf(openWo)} closeHref={href({})} canAct={gate.canAct} t={t} mt={mt} locale={locale} now={now} />}
        {openReport && <ReportPanel report={openReport} source={source(openReport)} closeHref={href({})} canAct={gate.canAct} t={t} mt={mt} locale={locale} now={now} />}
      </PanelHost>
    </div>
  );
}

const ACCENT: Record<(typeof COLUMNS)[number], string> = {
  needs_workshop: "bg-warning",
  waiting_checkin: "bg-info",
  in_workshop: "bg-primary",
  to_approve: "bg-success",
};

// When the work order entered its current stage (no assigned-at column yet,
// so the first two stages count from creation).
function since(w: Wo) {
  const st = stageOf(w.status);
  if (st === "in_workshop") return w.startedAt ?? w.createdAt;
  if (st === "to_approve") return w.completedAt ?? w.createdAt;
  return w.createdAt;
}

const card = (active: boolean) =>
  cn(
    "block rounded-lg border bg-card p-3 text-sm shadow-xs transition-colors hover:border-border-strong",
    active && "border-primary ring-1 ring-primary hover:border-primary"
  );

function Column({ title, count, accent, testid, locale, children }: { title: string; count: number; accent: string; testid: string; locale: Locale; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 w-64 shrink-0 flex-col rounded-xl transition-colors hover:bg-muted/40 xl:w-auto xl:min-w-52 xl:flex-1" data-testid={testid}>
      <h2 className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-2 text-[13px] font-medium">
        <span className={cn("size-2 rounded-full", accent)} aria-hidden />
        {title}
        <span className="ms-auto rounded-full bg-muted px-1.5 text-xs font-normal text-muted-foreground tabular-nums">{formatNumber(count, locale)}</span>
      </h2>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">{children}</div>
    </section>
  );
}

function WoCard({
  w,
  type,
  href,
  active,
  locale,
  now,
  mt,
  sar,
}: {
  w: Wo;
  type: WoType;
  href: string;
  active: boolean;
  locale: Locale;
  now: number;
  mt: ReturnType<typeof getMaintenanceDictionary>;
  sar: string;
}) {
  const title = locale === "ar" ? w.titleAr : w.titleEn;
  return (
    <PanelTrigger href={href} active={active} label={`WO-${w.number} · ${title}`} className={card(active)} data-testid="wo-card">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span dir="ltr" className="tabular-nums">
          WO-{w.number}
        </span>
        <TypeBadge type={type} mt={mt} />
      </div>
      <p className="mt-1.5 line-clamp-2 font-medium">{title}</p>
      <div className="mt-2 flex items-center gap-2">
        <PlateNumber letters={w.vehicle.plateLetters} number={w.vehicle.plateNumber} />
        {w.status === "waiting_parts" && <StatusBadge tone="warn">{mt.board.waitingParts}</StatusBadge>}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        {w.workshop && <span className="min-w-0 truncate">{locale === "ar" ? w.workshop.nameAr : w.workshop.nameEn}</span>}
        {w.costSar !== null && (
          <span className="shrink-0 tabular-nums">
            · {formatNumber(w.costSar, locale)} {sar}
          </span>
        )}
        <span className="ms-auto flex shrink-0 items-center gap-1">
          <Clock className="size-3" />
          {formatAgo(since(w), locale, now)}
        </span>
      </p>
    </PanelTrigger>
  );
}
