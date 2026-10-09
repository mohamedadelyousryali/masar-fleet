import Link from "next/link";
import { Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, workOrderTone } from "@/components/fleet/status-badge";
import { ServiceDueButton } from "@/components/maintenance/service-due-button";
import { dueText, dueTone, intervalText, lastDoneText } from "@/components/maintenance/service-due-list";
import { byUrgency, isServiceKey, listServiceSchedule, type ServiceRow } from "@/db/queries/preventive";
import { SERVICES, type ServiceKey } from "@/domain/maintenance/preventive";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { MaintenanceTabs } from "@/components/maintenance/maintenance-tabs";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { branchOptions } from "@/db/queries/branches";

// One chip per scheduled service (Features.md §7); under it, what needs
// booking, most urgent first. ?ok=1 adds the vehicles still inside their
// interval; ?vehicle=v-001 is the per-vehicle schedule.
export default async function ServiceSchedulePage({ searchParams }: PageProps<"/[lang]/maintenance/schedule">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const showOk = str("ok") === "1";
  const branchOpts = await branchOptions(await getLocale());
  const branch = branchOpts.some((b) => b.value === str("branch")) ? str("branch") : "";
  const vehicle = str("vehicle");
  const now = new Date(requestNow());

  const [t, locale, all] = await Promise.all([getDictionary(), getLocale(), listServiceSchedule(now)]);
  const tp = getInsightsDictionary(locale).pm;
  const mt = getMaintenanceDictionary(locale);
  const inScope = all.filter((r) => (!branch || r.vehicle.branchId === branch) && (!vehicle || r.vehicle.id === vehicle));
  const needsBooking = (r: ServiceRow) => r.status.state !== "ok" && !r.openWorkOrder;
  const count = (key: ServiceKey) => inScope.filter((r) => r.service.key === key && needsBooking(r)).length;
  // Default chip: the first service with something to book.
  const service: ServiceKey = isServiceKey(str("service")) ? (str("service") as ServiceKey) : (SERVICES.find((x) => count(x.key) > 0) ?? SERVICES[0]).key;
  const rows = inScope.filter((r) => r.service.key === service && (showOk || r.status.state !== "ok")).sort(byUrgency);
  const vehicles = [...new Map(all.map((r) => [r.vehicle.id, r.vehicle])).values()].filter((v) => !branch || v.branchId === branch);
  const query = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(branch && { branch }), ...(vehicle && { vehicle }), service, ...(showOk && { ok: "1" }), ...next });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `?${p.toString()}`;
  };
  const selected = vehicle ? all.find((r) => r.vehicle.id === vehicle) : null;

  return (
    <>
      <PageHeader title={t.maintenance.title} />
      {!gate.canAct && <ViewOnlyNote />}
      <MaintenanceTabs current="schedule" locale={locale} mt={mt} due={all.filter(needsBooking).length} />

      {/* Plain GET form: works without JavaScript, and the URL is shareable. */}
      <form className="mb-4 flex flex-wrap items-end gap-3" method="get">
        <input type="hidden" name="service" value={service} />
        {showOk && <input type="hidden" name="ok" value="1" />}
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

      <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="service-chips">
        {SERVICES.map((x) => (
          <Link
            key={x.key}
            href={query({ service: x.key })}
            aria-current={x.key === service ? "true" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
              x.key === service ? "border-primary/40 bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {tp.services[x.key]}
            <span className="tabular-nums text-xs">{formatNumber(count(x.key), locale)}</span>
          </Link>
        ))}
        <Link href={query({ ok: showOk ? "" : "1" })} className="ms-auto text-xs text-muted-foreground hover:text-foreground hover:underline">
          {showOk ? "✓ " : ""}
          {mt.board.showOk}
        </Link>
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
          {showOk ? tp.noMatch : tp.dueEmpty}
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
            <tbody className="divide-y divide-border-subtle">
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
