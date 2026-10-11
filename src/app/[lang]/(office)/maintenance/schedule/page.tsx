import Link from "next/link";
import { Plus, Sun } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { InfoTip } from "@/components/ui/info-tip";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, workOrderTone } from "@/components/fleet/status-badge";
import { WorkOrderPanel } from "@/components/maintenance/board-panel";
import { PanelHost, PanelLink } from "@/components/ui/side-panel";
import { getWorkOrder } from "@/db/queries/ops";
import { ServiceDueButton } from "@/components/maintenance/service-due-button";
import {
  dueText,
  dueTone,
  intervalText,
  lastDoneText,
} from "@/components/maintenance/service-due-list";
import {
  byUrgency,
  isServiceKey,
  listServiceSchedule,
  suggestServiceDays,
  type ServiceRow,
} from "@/db/queries/preventive";
import { addPlanDays, riyadhDay } from "@/domain/maintenance/planning";
import { getThresholds } from "@/server/settings";
import {
  matches,
  pageSize,
  paginate,
  plateSearchText,
} from "@/domain/list/query";
import { SERVICES, type ServiceKey } from "@/domain/maintenance/preventive";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";

// One chip per scheduled service (Features.md §7); under it, what needs
// booking, most urgent first. Vehicles still inside their interval aren't
// listed: their own page shows them.
// Shadow on the pinned action column's start side while rows hide under it.
const pinEdge =
  "after:pointer-events-none after:absolute after:inset-y-0 after:-start-2 after:w-2 after:bg-linear-to-l rtl:after:bg-linear-to-r after:from-black/10 after:to-transparent after:opacity-0 after:transition-opacity group-data-more/box:after:opacity-100";

export default async function ServiceSchedulePage({
  searchParams,
}: PageProps<"/[lang]/maintenance/schedule">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const str = (k: string) =>
    typeof sp[k] === "string" ? (sp[k] as string) : "";
  const now = new Date(requestNow());

  const [t, locale, all, limits] = await Promise.all([
    getDictionary(),
    getLocale(),
    listServiceSchedule(now),
    getThresholds(),
  ]);
  const tp = getInsightsDictionary(locale).pm;
  const mt = getMaintenanceDictionary(locale);
  const needsBooking = (r: ServiceRow) =>
    r.status.state !== "ok" && !r.openWorkOrder;
  const count = (key: ServiceKey) =>
    all.filter((r) => r.service.key === key && needsBooking(r)).length;
  // Default chip: the first service with something to book.
  const service: ServiceKey = isServiceKey(str("service"))
    ? (str("service") as ServiceKey)
    : (SERVICES.find((x) => count(x.key) > 0) ?? SERVICES[0]).key;
  const q = str("q");
  const rows = all
    .filter((r) => r.service.key === service && r.status.state !== "ok")
    .filter((r) =>
      matches(
        q,
        ...plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber),
      ),
    )
    .sort(byUrgency);
  // Suggested days for everything unbooked, most urgent first, so the
  // suggestions on this page already account for each other.
  const days = await suggestServiceDays(
    all.filter(needsBooking).sort(byUrgency),
    now,
  );
  const today = riyadhDay(now);
  const size = pageSize(str("size"));
  const p = paginate(rows, str("page"), size);
  const n = (x: number) => formatNumber(x, locale);
  // Switching service keeps the search, back to page 1.
  const chipHref = (key: ServiceKey) => {
    const qs = new URLSearchParams({
      service: key,
      ...(q && { q }),
      ...(str("size") && { size: str("size") }),
    });
    return `?${qs.toString()}`;
  };

  // A booked order opens in the side panel right here (?wo=<id>), the table
  // staying where it is; closing keeps the chip, search and page.
  const panelHref = (wo?: string) => {
    const qs = new URLSearchParams();
    for (const k of ["service", "q", "page", "size"])
      if (str(k)) qs.set(k, str(k));
    if (wo) qs.set("wo", wo);
    return `/${locale}/maintenance/schedule${qs.size ? `?${qs}` : ""}`;
  };
  const woId = str("wo");
  const openWo =
    woId && all.some((r) => r.openWorkOrder?.id === woId)
      ? await getWorkOrder(woId)
      : null;

  const chips = (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid="service-chips"
    >
      {SERVICES.map((x) => (
        <Link
          prefetch={false}
          key={x.key}
          href={chipHref(x.key)}
          scroll={false}
          aria-current={x.key === service ? "true" : undefined}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors",
            x.key === service
              ? "border-primary/40 bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {tp.services[x.key]}
          {x.heat && <Sun className="size-3" aria-label={tp.heat} />}
          <span className="tabular-nums">{n(count(x.key))}</span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={t.maintenance.title}>
        {gate.canAct && (
          <Link
            prefetch={false}
            href={`/${locale}/maintenance/new`}
            className={buttonVariants({ size: "sm" })}
            data-testid="new-wo"
          >
            <Plus className="size-4" />
            {mt.newWorkOrder}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}
      <MaintenanceTabs
        current="schedule"
        locale={locale}
        mt={mt}
        due={all.filter(needsBooking).length}
      />

      <PanelHost hasPanel={Boolean(openWo)} width={500}>
        <div className="flex min-w-0 min-h-0 flex-1 flex-col">
          <DataTable
            filters={[]}
            tools={chips}
            summary={fill(t.list.showing, {
              from: n(p.from),
              to: n(p.to),
              total: n(p.total),
            })}
            page={p.page}
            pages={p.pages}
            size={size}
            empty={p.total === 0}
            labels={{
              ...t.list,
              search: mt.board.scheduleSearch,
              noResults: q ? tp.noMatch : tp.dueEmpty,
            }}
          >
            <table className="w-full text-sm" data-testid="schedule-table">
              <thead className="bg-muted text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap">
                  {/* The plate keeps its own width; the rest share what's left. */}
                  <th className="w-px">{t.vehicles.vehicle}</th>
                  <th>{tp.interval}</th>
                  <th>{tp.lastService}</th>
                  <th>{tp.next}</th>
                  <th
                    className={cn("sticky end-0 z-[11] w-px bg-muted", pinEdge)}
                  >
                    {gate.canAct && (
                      <span
                        className="inline-flex items-center gap-1.5"
                        data-testid="plan-hint"
                      >
                        {tp.bookDay}
                        <InfoTip
                          label={tp.bookDay}
                          text={fill(tp.planHint, {
                            cap: n(limits.workshopDailyCapacity),
                            max: n(limits.maxOffRoadPerBranch),
                          })}
                        />
                      </span>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {p.rows.map((r) => (
                  <tr
                    key={`${r.vehicle.id}-${r.service.key}`}
                    className="group hover:bg-muted/50 [&>td]:px-4 [&>td]:py-1.5"
                  >
                    <td className="whitespace-nowrap">
                      <Link
                        href={`/${locale}/vehicles/${r.vehicle.id}`}
                        prefetch={false}
                        className="inline-flex items-center gap-2"
                      >
                        <PlateNumber
                          letters={r.vehicle.plateLetters}
                          number={r.vehicle.plateNumber}
                          row={locale}
                        />
                        <span className="text-xs text-muted-foreground">
                          {t.vehicleType[r.vehicle.type]}
                        </span>
                      </Link>
                    </td>
                    <td className="text-xs whitespace-nowrap text-muted-foreground">
                      {intervalText(r, tp, locale)}
                    </td>
                    <td className="text-xs whitespace-nowrap text-muted-foreground">
                      {lastDoneText(r, tp, locale)}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge tone={dueTone[r.status.state]}>
                        {dueText(r, tp, locale)}
                      </StatusBadge>
                    </td>
                    {/* The action stays in view when a narrow screen scrolls the table. */}
                    <td
                      className={cn(
                        "sticky end-0 z-[1] bg-card text-end whitespace-nowrap group-hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]",
                        pinEdge,
                      )}
                    >
                      {r.openWorkOrder ? (
                        <PanelLink
                          href={panelHref(r.openWorkOrder.id)}
                          aria-current={
                            r.openWorkOrder.id === openWo?.id || undefined
                          }
                          className="inline-flex items-center gap-1.5 rounded-md text-xs hover:underline aria-[current]:font-medium aria-[current]:text-brand-text"
                        >
                          <span dir="ltr">
                            {fill(tp.booked, { n: r.openWorkOrder.number })}
                          </span>
                          <StatusBadge
                            tone={workOrderTone[r.openWorkOrder.status]}
                          >
                            {t.woStatus[r.openWorkOrder.status]}
                          </StatusBadge>
                        </PanelLink>
                      ) : (
                        gate.canAct &&
                        r.status.state !== "ok" && (
                          <ServiceDueButton
                            key={days.get(`${r.vehicle.id}:${r.service.key}`)}
                            vehicleId={r.vehicle.id}
                            serviceKey={r.service.key}
                            suggested={
                              days.get(`${r.vehicle.id}:${r.service.key}`) ??
                              addPlanDays(today, 1)
                            }
                            min={today}
                            labels={{
                              book: tp.book,
                              booking: tp.booking,
                              day: tp.bookDay,
                              badDay: tp.badDay,
                            }}
                          />
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>
        {openWo && (
          <WorkOrderPanel
            wo={openWo}
            type="preventive"
            closeHref={panelHref()}
            canAct={gate.canAct}
            role={gate.user.role}
            limits={limits}
            t={t}
            mt={mt}
            locale={locale}
            now={now.getTime()}
          />
        )}
      </PanelHost>
    </div>
  );
}
