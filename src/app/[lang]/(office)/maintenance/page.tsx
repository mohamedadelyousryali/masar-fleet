import Link from "next/link";
import { Bell, CalendarCheck, CircleCheck, Clock, Fuel, Plus, User } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { DataTable } from "@/components/organisms/data-table";
import { PanelHost, PanelTrigger } from "@/components/organisms/side-panel";
import { PageHeader } from "@/components/organisms/page-header";
import { PlateNumber, plateText } from "@/components/atoms/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/atoms/status-badge";
import { ReportPanel, TypeBadge, WorkOrderPanel, reportTitle, type Report, type WoType } from "@/components/maintenance/board-panel";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { cancelNotes, getWorkOrder, listMaintenance } from "@/db/queries/ops";
import { countUnbookedDue } from "@/db/queries/preventive";
import type { Severity } from "@/db/schema";
import { isPreventive } from "@/domain/maintenance/faults";
import { downtimeHours, isLate, stageOf, type Stage } from "@/domain/maintenance/work-order";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatDate, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { getThresholds } from "@/server/settings";
import type { Locale } from "@/i18n/config";

// History periods; "" is the default, the last 3 months.
const PERIODS = ["", "month", "year", "all"] as const;
type Period = (typeof PERIODS)[number];
function periodStart(period: Period, now: Date): Date | null {
  if (period === "all") return null;
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "year") return new Date(now.getFullYear(), 0, 1);
  return new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
}

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
const COLUMNS = ["needs_workshop", "waiting_checkin", "diagnosis", "repairing", "to_close"] as const satisfies Stage[];

type Data = Awaited<ReturnType<typeof listMaintenance>>;
type Wo = Data["workOrders"][number];

// The maintenance board (docs/ux/maintenance.md): new reports, then work
// orders by stage. A card opens the side panel; the URL carries it.
export default async function MaintenancePage({ searchParams }: PageProps<"/[lang]/maintenance">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const now = requestNow();
  const [sp, t, locale, data, due, limits] = await Promise.all([
    searchParams,
    getDictionary(),
    getLocale(),
    listMaintenance(),
    countUnbookedDue(new Date(now)),
    getThresholds(),
  ]);
  const tm = t.maintenance;
  const mt = getMaintenanceDictionary(locale);
  const mb = mt.board;
  const n = (x: number) => formatNumber(x, locale);
  const tab = param(sp, "tab") === "history" ? "history" : "active";

  // Preventive when it came from the service plan, accident when opened
  // from an incident, otherwise a repair.
  const planned = new Set(data.issues.filter((i) => i.source === "inspection" && i.workOrderId).map((i) => i.workOrderId));
  const typeOf = (w: { id: string; incidentId: string | null; kind: string | null; serviceKeys: string[] | null; titleAr: string; titleEn: string }): WoType =>
    w.incidentId ? "incident" : planned.has(w.id) || isPreventive(w) ? "preventive" : "repair";

  const header = (
    <>
      <PageHeader title={tm.title}>
        {gate.canAct && (
          <Link prefetch={false} href={`/${locale}/maintenance/new`} className={buttonVariants({ size: "sm" })} data-testid="new-wo">
            <Plus className="icon-size-md" />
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
    const history = data.workOrders.filter((w) => stageOf(w.status) === "history");
    // A cancelled order has no closedAt; its date and reason come from the log.
    const cancelled = await cancelNotes(history.filter((w) => w.status === "cancelled").map((w) => w.id));
    const endedAt = (w: Wo) => w.closedAt ?? cancelled.get(w.id)?.at ?? w.createdAt;
    // Last 3 months unless another period is picked.
    const period = PERIODS.find((x) => x === param(sp, "period")) ?? "";
    const from = periodStart(period, new Date(now));
    const rows = history
      .filter((w) => !from || endedAt(w) >= from)
      .filter((w) => matches(q, `WO-${w.number}`, w.number, w.titleAr, w.titleEn, ...plateSearchText(w.vehicle.plateLetters, w.vehicle.plateNumber)))
      .sort((a, b) => +endedAt(b) - +endedAt(a));
    const p = paginate(rows, param(sp, "page"), size);
    const th = "[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-body-strong [&>th]:whitespace-nowrap";
    const td = "[&>td]:px-3 [&>td]:py-2 [&>td]:whitespace-nowrap";
    // WO and vehicle stay put when the table scrolls sideways. Solid
    // backgrounds so the cells sliding under them don't show through; the
    // hover colour is the row's muted/50 tint mixed onto the card.
    const pin = "sticky z-[1] bg-surface group-hover:bg-[color-mix(in_oklab,var(--color-bg-neutral-subtle)_50%,var(--color-bg-surface))]";
    const pinHead = "sticky z-[11] bg-neutral-subtle";
    // Shadow past the pinned edge, only while rows are scrolled under it.
    const pinEdge =
      "after:pointer-events-none after:absolute after:inset-y-0 after:-end-2 after:w-2 after:bg-linear-to-r rtl:after:bg-linear-to-l after:from-black/10 after:to-transparent after:opacity-0 after:transition-opacity group-data-scrolled/box:after:opacity-100";
    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        <MaintenanceTabs current="history" locale={locale} mt={mt} due={due} />
        <div className="flex min-h-0 flex-1 flex-col">
          <DataTable
            filters={[
              {
                key: "period",
                label: mb.period.label,
                emptyLabel: mb.period["3m"],
                options: PERIODS.filter(Boolean).map((x) => ({ value: x, label: mb.period[x as Exclude<Period, "">] })),
              },
            ]}
            summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
            page={p.page}
            pages={p.pages}
            size={size}
            empty={p.total === 0}
            labels={{ ...t.list, search: mb.historySearch }}
          >
            <table className="w-full text-body" data-testid="wo-history-table">
              <thead className="bg-neutral-subtle text-tertiary">
                <tr className={th}>
                  <th className={cn(pinHead, "start-0 w-24 min-w-24")}>{mb.cols.wo}</th>
                  <th className={cn(pinHead, pinEdge, "start-24")}>{mb.cols.vehicle}</th>
                  <th>{mb.cols.title}</th>
                  <th>{mb.cols.type}</th>
                  <th>{mb.cols.workshop}</th>
                  <th>{mb.cols.closed}</th>
                  <th className="text-end!">{mb.cols.downtime}</th>
                  <th className="text-end!">{mb.cols.cost}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {p.rows.map((w) => (
                  <tr key={w.id} className={cn(td, "group hover:bg-neutral-subtle/50")}>
                    <td className={cn(pin, "start-0")}>
                      <Link prefetch={false} href={`/${locale}/maintenance/${w.id}`} dir="ltr" className="font-medium text-brand tabular-nums hover:underline">
                        WO-{w.number}
                      </Link>
                    </td>
                    <td className={cn(pin, pinEdge, "start-24")}>
                      <Link href={`/${locale}/vehicles/${w.vehicle.id}`} prefetch={false} className="inline-flex">
                        <PlateNumber letters={w.vehicle.plateLetters} number={w.vehicle.plateNumber} row={locale} />
                      </Link>
                    </td>
                    <td className="max-w-72 truncate">
                      {/* Cancelled: say so, with the reason on hover. */}
                      {w.status === "cancelled" && (
                        <span className="me-1.5" title={cancelled.get(w.id)?.reason ?? mb.noReason}>
                          <StatusBadge tone={workOrderTone.cancelled}>{t.woStatus.cancelled}</StatusBadge>
                        </span>
                      )}
                      {locale === "ar" ? w.titleAr : w.titleEn}
                    </td>
                    <td>
                      <TypeBadge type={typeOf(w)} mt={mt} />
                    </td>
                    <td className="max-w-48 truncate">{w.workshop ? (locale === "ar" ? w.workshop.nameAr : w.workshop.nameEn) : "—"}</td>
                    <td className="tabular-nums">{formatDate(endedAt(w), locale)}</td>
                    <td className="text-end tabular-nums">{w.startedAt ? fill(tm.hours, { h: n(downtimeHours(w.startedAt, w.closedAt, new Date(now))) }) : "—"}</td>
                    <td className="text-end tabular-nums">{w.costSar !== null ? n(w.costSar) : "—"}</td>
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
    // Overdue services live in the Preventive tab, not here.
    .filter((i) => i.status === "open" && i.source !== "inspection")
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
  // Any order, not only the board's: one just cancelled from the panel stays
  // open showing that, instead of vanishing under the user.
  const openWo = woId && data.workOrders.some((w) => w.id === woId) ? await getWorkOrder(woId) : null;
  const openReport = !openWo && reportId ? (reports.find((i) => i.id === reportId) ?? null) : null;

  const source = (i: Report) =>
    i.source === "inspection" ? mt.reports.plan : i.source === "alert" ? mt.reports.alert : i.source === "fuel" ? mt.reports.fuel : i.reporter ? fill(mt.reports.driver, { name: locale === "ar" ? i.reporter.nameAr : i.reporter.nameEn }) : null;

  return (
    // The page never scrolls: the board takes the height left, each column scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <MaintenanceTabs current="active" locale={locale} mt={mt} due={due} />

      <PanelHost hasPanel={Boolean(openWo || openReport)} width={500}>
        <div className="flex min-w-0 flex-1 gap-3 overflow-x-auto pb-1" data-testid="board">
          <Column title={mt.reports.title} count={reports.length} accent="bg-warning-solid" testid="col-reports" locale={locale}>
            {reports.length === 0 ? (
              <p className="flex items-center gap-2 p-2 text-caption text-tertiary">
                <CircleCheck className="icon-size-md icon-success" />
                {mb.reportsEmpty}
              </p>
            ) : (
              reports.map((i) => (
                <PanelTrigger
                  key={i.id}
                  href={href({ report: i.id })}
                  active={i.id === openReport?.id}
                  label={`${i.vehicle.plateNumber} ${i.vehicle.plateLetters} · ${reportTitle(i, t, locale)}`}
                  className={card()}
                  data-testid="report-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <CardPlate letters={i.vehicle.plateLetters} number={i.vehicle.plateNumber} locale={locale} />
                    {/* Only urgency worth flagging on a card; the rest are routine. */}
                    {(i.severity === "critical" || i.severity === "high") && <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>}
                  </div>
                  <p className="mt-1 line-clamp-2 font-medium">{shortTitle(reportTitle(i, t, locale))}</p>
                  {i.source !== "inspection" && !i.canContinue && <p className="text-caption text-danger">{tm.cannotContinue}</p>}
                  <p className="mt-2 flex items-center gap-1.5 text-caption text-tertiary">
                    {i.source === "inspection" ? <CalendarCheck className="icon-size-sm" /> : i.source === "alert" ? <Bell className="icon-size-sm" /> : i.source === "fuel" ? <Fuel className="icon-size-sm" /> : <User className="icon-size-sm" />}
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
                  <p className="p-2 text-caption text-tertiary">{mb.empty}</p>
                ) : (
                  wos.map((w) => <WoCard key={w.id} w={w} type={typeOf(w)} href={href({ wo: w.id })} active={w.id === openWo?.id} locale={locale} now={now} mt={mt} sar={t.fuel.sar} />)
                )}
              </Column>
            );
          })}
        </div>
        {openWo && <WorkOrderPanel wo={openWo} type={typeOf(openWo)} closeHref={href({})} canAct={gate.canAct} role={gate.user.role} limits={limits} t={t} mt={mt} locale={locale} now={now} />}
        {openReport && <ReportPanel report={openReport} source={source(openReport)} closeHref={href({})} canAct={gate.canAct} t={t} mt={mt} locale={locale} now={now} />}
      </PanelHost>
    </div>
  );
}

const ACCENT: Record<(typeof COLUMNS)[number], string> = {
  needs_workshop: "bg-warning-solid",
  waiting_checkin: "bg-info-solid",
  diagnosis: "bg-brand-solid/50",
  repairing: "bg-brand-solid",
  to_close: "bg-success-solid",
};

// When the work order entered its current stage (no assigned-at column yet,
// so the first two stages count from creation).
function since(w: Wo) {
  const st = stageOf(w.status);
  if (st === "diagnosis" || st === "repairing") return w.startedAt ?? w.createdAt;
  if (st === "to_close") return w.completedAt ?? w.createdAt;
  return w.createdAt;
}

// The card already says it's planned (icon / type badge): drop the prefix.
const shortTitle = (title: string) => title.replace(/^(Scheduled service|صيانة دورية):\s*/, "");

function CardPlate({ letters, number, locale }: { letters: string; number: string; locale: Locale }) {
  return <span className="shrink-0 whitespace-nowrap text-body font-semibold tabular-nums">{plateText(letters, number, locale)}</span>;
}

// rest · hover (stronger edge + lift) · pressed (tint) · selected (petrol
// edge + tint, same as a selected chip) · keyboard focus (ring, from PanelTrigger).
// Nothing changes size, so cards never shift.
const card = () =>
  cn(
    "block rounded-lg border bg-surface p-3 text-body shadow-surface transition-[border-color,background-color,box-shadow]",
    "hover:border-strong hover:shadow-surface-hover active:bg-neutral-subtle/60",
    "data-selected:border-brand data-selected:bg-brand-solid/5 data-selected:shadow-none data-selected:ring-thin data-selected:ring-brand"
  );

function Column({ title, count, accent, testid, locale, children }: { title: string; count: number; accent: string; testid: string; locale: Locale; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 min-w-64 flex-1 basis-0 flex-col rounded-xl transition-colors hover:bg-neutral-subtle/40" data-testid={testid}>
      <h2 className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-2 text-body-strong">
        <span className={cn("size-2 rounded-full", accent)} aria-hidden />
        {title}
        <span className="ms-auto rounded-full bg-neutral-subtle px-1.5 text-caption text-tertiary tabular-nums">{formatNumber(count, locale)}</span>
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
  const pending = w.approval === "pending";
  const late = isLate(w.etaAt, w.status, new Date(now));
  const parts = w.status === "waiting_parts";
  return (
    <PanelTrigger href={href} active={active} label={`WO-${w.number} · ${title}`} className={card()} data-testid="wo-card">
      <div className="flex items-center justify-between gap-2">
        <CardPlate letters={w.vehicle.plateLetters} number={w.vehicle.plateNumber} locale={locale} />
        <TypeBadge type={type} mt={mt} />
      </div>
      <p className="mt-1 line-clamp-2 font-medium">{shortTitle(title)}</p>
      {(pending || late || parts) && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {pending && <StatusBadge tone="warn">{mt.phase2.approval.pending}</StatusBadge>}
          {late && <StatusBadge tone="danger">{mt.phase2.late}</StatusBadge>}
          {parts && <StatusBadge tone="warn">{mt.board.waitingParts}</StatusBadge>}
        </div>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-caption text-tertiary">
        <span dir="ltr" className="shrink-0 tabular-nums">
          WO-{w.number}
        </span>
        {w.workshop && <span className="min-w-0 truncate">· {locale === "ar" ? w.workshop.nameAr : w.workshop.nameEn}</span>}
        {w.costSar !== null && (
          <span className="shrink-0 tabular-nums">
            · {formatNumber(w.costSar, locale)} {sar}
          </span>
        )}
        <span className="ms-auto flex shrink-0 items-center gap-1">
          <Clock className="icon-size-xs" />
          {formatAgo(since(w), locale, now)}
        </span>
      </p>
    </PanelTrigger>
  );
}
