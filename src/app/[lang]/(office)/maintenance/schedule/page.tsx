import Link from "next/link";
import { Sun } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, workOrderTone } from "@/components/fleet/status-badge";
import { ServiceDueButton } from "@/components/maintenance/service-due-button";
import { dueText, dueTone, intervalText, lastDoneText } from "@/components/maintenance/service-due-list";
import { byUrgency, isServiceKey, listServiceSchedule, type ServiceRow } from "@/db/queries/preventive";
import { matches, pageSize, paginate, plateSearchText } from "@/domain/list/query";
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
// booking, most urgent first. ?ok=1 adds the vehicles still inside their
// interval.
export default async function ServiceSchedulePage({ searchParams }: PageProps<"/[lang]/maintenance/schedule">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const showOk = str("ok") === "1";
  const now = new Date(requestNow());

  const [t, locale, all] = await Promise.all([getDictionary(), getLocale(), listServiceSchedule(now)]);
  const tp = getInsightsDictionary(locale).pm;
  const mt = getMaintenanceDictionary(locale);
  const needsBooking = (r: ServiceRow) => r.status.state !== "ok" && !r.openWorkOrder;
  const count = (key: ServiceKey) => all.filter((r) => r.service.key === key && needsBooking(r)).length;
  // Default chip: the first service with something to book.
  const service: ServiceKey = isServiceKey(str("service")) ? (str("service") as ServiceKey) : (SERVICES.find((x) => count(x.key) > 0) ?? SERVICES[0]).key;
  const q = str("q");
  const rows = all
    .filter((r) => r.service.key === service && (showOk || r.status.state !== "ok"))
    .filter((r) => matches(q, ...plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber)))
    .sort(byUrgency);
  const size = pageSize(str("size"));
  const p = paginate(rows, str("page"), size);
  const n = (x: number) => formatNumber(x, locale);
  // Switching service keeps the search and the toggle, back to page 1.
  const chipHref = (key: ServiceKey) => {
    const qs = new URLSearchParams({ service: key, ...(showOk && { ok: "1" }), ...(q && { q }), ...(str("size") && { size: str("size") }) });
    return `?${qs.toString()}`;
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={t.maintenance.title} />
      {!gate.canAct && <ViewOnlyNote />}
      <MaintenanceTabs current="schedule" locale={locale} mt={mt} due={all.filter(needsBooking).length} />

      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2" data-testid="service-chips">
        {SERVICES.map((x) => (
          <Link
            key={x.key}
            href={chipHref(x.key)}
            scroll={false}
            aria-current={x.key === service ? "true" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
              x.key === service ? "border-primary/40 bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {tp.services[x.key]}
            <span className="tabular-nums text-xs">{n(count(x.key))}</span>
          </Link>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          filters={[{ key: "ok", label: mt.board.showOk, toggle: true }]}
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{ ...t.list, search: mt.board.scheduleSearch, noResults: showOk || q ? tp.noMatch : tp.dueEmpty }}
        >
          <table className="w-full min-w-[calc(100cqw-2px)] text-sm" data-testid="schedule-table">
            <thead className="bg-muted text-muted-foreground">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>{t.vehicles.vehicle}</th>
                <th>{tp.service}</th>
                <th>{tp.interval}</th>
                <th>{tp.lastService}</th>
                <th>{tp.next}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {p.rows.map((r) => (
                <tr key={`${r.vehicle.id}-${r.service.key}`} className="hover:bg-muted/50 [&>td]:px-4 [&>td]:py-3">
                  <td className="whitespace-nowrap">
                    <Link href={`/${locale}/vehicles/${r.vehicle.id}`} prefetch={false} className="flex items-center gap-2">
                      <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                      <span className="text-xs text-muted-foreground">{t.vehicleType[r.vehicle.type]}</span>
                    </Link>
                  </td>
                  <td>
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      {tp.services[r.service.key]}
                      {r.service.heat && <Sun className="size-3.5 text-muted-foreground" aria-label={tp.heat} />}
                    </span>
                  </td>
                  <td className="text-xs whitespace-nowrap text-muted-foreground">{intervalText(r, tp, locale)}</td>
                  <td className="text-xs whitespace-nowrap text-muted-foreground">{lastDoneText(r, tp, locale)}</td>
                  <td>
                    <StatusBadge tone={dueTone[r.status.state]}>{dueText(r, tp, locale)}</StatusBadge>
                  </td>
                  <td className="text-end whitespace-nowrap">
                    {r.openWorkOrder ? (
                      <Link href={`/${locale}/maintenance/${r.openWorkOrder.id}`} className="inline-flex items-center gap-1.5 text-xs hover:underline">
                        <span dir="ltr">{fill(tp.booked, { n: r.openWorkOrder.number })}</span>
                        <StatusBadge tone={workOrderTone[r.openWorkOrder.status]}>{t.woStatus[r.openWorkOrder.status]}</StatusBadge>
                      </Link>
                    ) : (
                      gate.canAct &&
                      r.status.state !== "ok" && (
                        <ServiceDueButton
                          vehicleId={r.vehicle.id}
                          serviceKey={r.service.key}
                          locale={locale}
                          labels={{ create: tp.createWo, creating: tp.creating }}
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
    </div>
  );
}
