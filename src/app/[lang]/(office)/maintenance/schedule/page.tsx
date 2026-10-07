import Link from "next/link";
import { ChevronLeft, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, workOrderTone } from "@/components/fleet/status-badge";
import { ServiceDueButton } from "@/components/maintenance/service-due-button";
import { dueText, dueTone, intervalText, lastDoneText } from "@/components/maintenance/service-due-list";
import { listServiceSchedule } from "@/db/queries/preventive";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const STATES = ["all", "due", "overdue"] as const;

// Every vehicle × every scheduled service (Features.md §7), filterable by
// branch, vehicle and state. ?vehicle=v-001 is the per-vehicle schedule.
export default async function ServiceSchedulePage({ searchParams }: PageProps<"/[lang]/maintenance/schedule">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const state = STATES.includes(str("state") as (typeof STATES)[number]) ? (str("state") as (typeof STATES)[number]) : "all";
  const branchOpts = await branchOptions(await getLocale());
  const branch = branchOpts.some((b) => b.value === str("branch")) ? str("branch") : "";
  const vehicle = str("vehicle");
  const now = new Date(requestNow());

  const [t, locale, all] = await Promise.all([getDictionary(), getLocale(), listServiceSchedule(now)]);
  const tp = getInsightsDictionary(locale).pm;
  const inScope = all.filter((r) => (!branch || r.vehicle.branchId === branch) && (!vehicle || r.vehicle.id === vehicle));
  const rows = inScope.filter((r) =>
    state === "all" ? true : state === "overdue" ? r.status.state === "overdue" : r.status.state !== "ok"
  );
  const vehicles = [...new Map(all.map((r) => [r.vehicle.id, r.vehicle])).values()].filter((v) => !branch || v.branchId === branch);
  const count = (st: (typeof STATES)[number]) =>
    inScope.filter((r) => (st === "all" ? true : st === "overdue" ? r.status.state === "overdue" : r.status.state !== "ok")).length;
  const query = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(branch && { branch }), ...(vehicle && { vehicle }), state, ...next });
    for (const [k, v] of [...p.entries()]) if (!v || (k === "state" && v === "all")) p.delete(k);
    return `?${p.toString()}`;
  };
  const selected = vehicle ? all.find((r) => r.vehicle.id === vehicle) : null;

  return (
    <>
      <Link href={`/${locale}/maintenance`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {tp.back}
      </Link>
      <PageHeader title={tp.scheduleTitle} description={tp.scheduleDesc} />
      {!gate.canAct && <ViewOnlyNote />}

      {/* Plain GET form: works without JavaScript, and the URL is shareable. */}
      <form className="mb-4 flex flex-wrap items-end gap-3" method="get">
        <input type="hidden" name="state" value={state} />
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t.vehicles.branch}
          <select name="branch" defaultValue={branch} className="h-8 rounded-lg border bg-background px-2 text-sm text-foreground">
            <option value="">{t.map.allBranches}</option>
            {branchOpts.map(({ value: b, label }) => (
              <option key={b} value={b}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t.vehicles.vehicle}
          <select name="vehicle" defaultValue={vehicle} className="h-8 max-w-64 rounded-lg border bg-background px-2 text-sm text-foreground">
            <option value="">{tp.allVehicles}</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plateNumber} {v.plateLetters} · {v.make} {v.model}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" variant="outline">
          {getInsightsDictionary(locale).reports.apply}
        </Button>
      </form>

      <div className="mb-4 flex gap-1 border-b">
        {STATES.map((st) => (
          <Link
            key={st}
            href={query({ state: st })}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm",
              st === state ? "border-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {st === "all" ? tp.allStates : st === "due" ? `${tp.overdue} + ${tp.due_soon}` : tp.overdue}
            <span className="ms-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">{formatNumber(count(st), locale)}</span>
          </Link>
        ))}
      </div>

      {selected && (
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/${locale}/vehicles/${selected.vehicle.id}`}>
            <PlateNumber letters={selected.vehicle.plateLetters} number={selected.vehicle.plateNumber} />
          </Link>
          <span>
            {selected.vehicle.make} {selected.vehicle.model} · {t.vehicleType[selected.vehicle.type]}
          </span>
          <span className="text-muted-foreground">{fill(tp.odometer, { km: formatNumber(selected.odometerNow, locale) })}</span>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          {state === "all" ? tp.noMatch : tp.dueEmpty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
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
            <tbody className="divide-y divide-border/50">
              {rows.map((r) => (
                <tr key={`${r.vehicle.id}-${r.service.key}`} className="hover:bg-muted/50 [&>td]:px-4 [&>td]:py-3">
                  <td className="whitespace-nowrap">
                    <Link href={query({ vehicle: r.vehicle.id })} className="flex items-center gap-2">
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
        </div>
      )}
    </>
  );
}
