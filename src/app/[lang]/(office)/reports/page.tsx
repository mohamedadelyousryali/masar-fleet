import { BarChart3, Info, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { AnomaliesChart, CostPerKmChart, SingleLineChart, UtilizationChart, type WeekPoint } from "@/components/reports/charts";
import { ExportCsvButton } from "@/components/reports/export-csv";
import { ReportFilters } from "@/components/reports/report-filters";
import { earliestDataDate, getFleetReport } from "@/db/queries/reports";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { formatDecimal, formatPct, formatSar } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const DAY = 86_400_000;
const RIYADH = 3 * 3_600_000;
const PRESETS = ["4", "8", "12"] as const;

// "2026-09-01" → midnight in Riyadh, as a Date.
const parseDay = (s: unknown) => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(`${s}T00:00:00Z`);
  return Number.isNaN(ms) ? null : new Date(ms - RIYADH);
};
const dayString = (d: Date) => new Date(d.getTime() + RIYADH).toISOString().slice(0, 10);

function resolvePeriod(sp: Record<string, string | string[] | undefined>, now: Date) {
  const range = typeof sp.range === "string" ? sp.range : "12";
  if (range === "custom") {
    const from = parseDay(sp.from);
    const toDay = parseDay(sp.to);
    if (from && toDay && from <= toDay) {
      return { range, from, to: new Date(Math.min(toDay.getTime() + DAY, now.getTime())) };
    }
  }
  const weeks = PRESETS.includes(range as (typeof PRESETS)[number]) ? Number(range) : 12;
  return { range: String(weeks), from: new Date(now.getTime() - weeks * 7 * DAY), to: now };
}

export default async function ReportsPage({ searchParams }: PageProps<"/[lang]/reports">) {
  const gate = await pageAccess("reports", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = new Date(requestNow());
  const period = resolvePeriod(sp, now);
  const branchOpts = await branchOptions(await getLocale());
  const branch = typeof sp.branch === "string" && branchOpts.some((b) => b.value === sp.branch) ? sp.branch : null;

  const [t, locale, { report, vehicles, branches }, earliest] = await Promise.all([
    getDictionary(),
    getLocale(),
    getFleetReport({ from: period.from, to: period.to, branchId: branch }, now),
    earliestDataDate(),
  ]);
  const tr = getInsightsDictionary(locale).reports;
  const n = (x: number) => formatNumber(x, locale);
  const sum = report.summary;
  const branchName = (id: string) => {
    const b = branches.find((x) => x.id === id);
    return b ? (locale === "ar" ? b.nameAr : b.nameEn) : id;
  };
  const shortDate = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Riyadh",
    calendar: "gregory",
  });

  const weeks: WeekPoint[] = report.weeks.map((w) => ({
    label: shortDate.format(w.start),
    title: fill(tr.weekOf, { date: shortDate.format(w.start) }),
    fuelPerKm: w.fuelPerKm,
    maintPerKm: w.maintPerKm,
    mttr: w.mttrMinutes,
    l100: w.l100,
    anomalies: w.anomalies,
    productive: w.utilizationPct,
    idle: w.idlePct,
    down: w.downPct,
  }));

  const byVehicle = new Map(vehicles.map((v) => [v.id, v]));
  const vehicleRows = report.vehicles
    .map((r) => ({ ...r, vehicle: byVehicle.get(r.vehicleId)! }))
    .sort((a, b) => (b.costPerKm ?? -1) - (a.costPerKm ?? -1));
  // A heavy truck always costs more per km than a van, so compare each vehicle
  // with the average of its own type. Very short distances make cost/km jumpy:
  // only rank vehicles that really drove.
  const drove = vehicleRows.filter((r) => r.km >= 500);
  const typeAvg = new Map<string, number>();
  for (const type of new Set(drove.map((r) => r.vehicle.type))) {
    const same = drove.filter((r) => r.vehicle.type === type);
    typeAvg.set(type, same.reduce((a, r) => a + r.totalSar, 0) / same.reduce((a, r) => a + r.km, 0));
  }
  const top = drove
    .map((r) => ({ ...r, vsType: ((r.costPerKm ?? 0) / typeAvg.get(r.vehicle.type)! - 1) * 100 }))
    .sort((a, b) => b.vsType - a.vsType)
    .slice(0, 5);
  const topMax = Math.max(...top.map((r) => r.vsType), 1);

  const empty = sum.km === 0 && sum.tripsDone === 0 && sum.incidentsResolved === 0;
  const fileTag = `${dayString(period.from)}_${dayString(new Date(period.to.getTime() - 1))}${branch ? `_${branch}` : ""}`;

  const vehiclesCsv: (string | number | null)[][] = [
    ["plate", "vehicle", "type", "branch", "km", "fuel_sar", "maintenance_sar", "total_sar", "cost_per_km_sar", "l_per_100km", "downtime_h", "utilization_pct"],
    ...vehicleRows.map((r) => [
      `${r.vehicle.plateNumber} ${r.vehicle.plateLetters}`,
      `${r.vehicle.make} ${r.vehicle.model}`,
      t.vehicleType[r.vehicle.type],
      branchName(r.vehicle.branchId),
      r.km,
      r.fuelSar,
      r.maintSar,
      r.totalSar,
      r.costPerKm,
      r.l100,
      r.downtimeH,
      r.utilizationPct,
    ]),
  ];
  const weeksCsv: (string | number | null)[][] = [
    ["week_start", "km", "fuel_sar", "maintenance_sar", "cost_per_km_sar", "l_per_100km", "fuel_anomalies", "mttr_min", "on_time_pct", "utilization_pct"],
    ...report.weeks.map((w) => [
      dayString(w.start),
      w.km,
      w.fuelSar,
      w.maintSar,
      w.costPerKm,
      w.l100,
      w.anomalies,
      w.mttrMinutes,
      w.onTimePct,
      w.utilizationPct,
    ]),
  ];

  return (
    <>
      <PageHeader title={tr.title} description={tr.subtitle}>
        <div className="flex flex-wrap gap-2">
          <ExportCsvButton filename={`masar-vehicles_${fileTag}.csv`} rows={vehiclesCsv} label={tr.exportVehicles} title={tr.exportHint} />
          <ExportCsvButton filename={`masar-weekly_${fileTag}.csv`} rows={weeksCsv} label={tr.exportWeeks} title={tr.exportHint} />
        </div>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <ReportFilters
          range={period.range}
          branch={branch ?? "all"}
          from={dayString(period.from)}
          to={dayString(new Date(period.to.getTime() - 1))}
          min={earliest ? dayString(earliest) : dayString(new Date(now.getTime() - 84 * DAY))}
          max={dayString(now)}
          branches={branches.map((b) => ({ id: b.id, name: locale === "ar" ? b.nameAr : b.nameEn }))}
          labels={{
            period: tr.period,
            weeks4: tr.weeks4,
            weeks8: tr.weeks8,
            weeks12: tr.weeks12,
            custom: tr.custom,
            from: tr.from,
            to: tr.to,
            apply: tr.apply,
            branch: tr.branch,
            allBranches: tr.allBranches,
          }}
        />
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{tr.simulated}</span>
      </div>

      {empty ? (
        <div className="grid place-items-center rounded-xl border border-dashed py-20 text-center">
          <BarChart3 className="size-6 text-muted-foreground" />
          <p className="mt-3 font-medium">{tr.empty}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {fill(tr.emptyHint, { date: earliest ? formatDate(earliest, locale) : "—" })}
          </p>
        </div>
      ) : (
        <>
          {/* The owner's question first: what does a km cost, and is it going down? */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi
              label={tr.costPerKm}
              value={sum.costPerKm === null ? "—" : fill(tr.perKm, { amount: formatSar(sum.costPerKm, locale, 2) })}
              change={report.trend.costPerKm.changePct}
              goodWhenDown
              locale={locale}
              labels={tr}
            />
            <Kpi
              label={tr.totalSpend}
              value={formatSar(sum.totalSar, locale)}
              hint={fill(tr.split, { fuel: formatSar(sum.fuelSar, locale), maint: formatSar(sum.maintSar, locale) })}
              locale={locale}
              labels={tr}
            />
            <Kpi label={tr.distance} value={fill(tr.km, { n: n(sum.km) })} locale={locale} labels={tr} />
            <Kpi
              label={tr.mttr}
              value={sum.mttrMinutes === null ? "—" : fill(tr.minutes, { n: n(sum.mttrMinutes) })}
              change={report.trend.mttr.changePct}
              goodWhenDown
              locale={locale}
              labels={tr}
            />
            <Kpi
              label={tr.onTime}
              value={sum.onTimePct === null ? "—" : formatPct(sum.onTimePct, locale)}
              hint={fill(tr.trips, { n: n(sum.tripsDone) })}
              locale={locale}
              labels={tr}
            />
            <Kpi
              label={tr.utilization}
              value={sum.utilizationPct === null ? "—" : formatPct(sum.utilizationPct, locale)}
              hint={tr.utilizationHint}
              locale={locale}
              labels={tr}
            />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>{tr.costChart}</CardTitle>
                <CardDescription>{tr.costChartDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <CostPerKmChart data={weeks} locale={locale} labels={{ fuel: tr.fuel, maintenance: tr.maintenance }} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{tr.moneyTitle}</CardTitle>
                <CardDescription>{tr.moneyDesc}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(
                  [
                    [tr.fuel, sum.fuelSar, "bg-[#2a78d6] dark:bg-[#3987e5]"],
                    [tr.preventive, sum.preventiveSar, "bg-[#eb6834] dark:bg-[#d95926]"],
                    [tr.reactive, sum.reactiveSar, "bg-[#eb6834]/55 dark:bg-[#d95926]/55"],
                  ] as const
                ).map(([label, value, color]) => (
                  <div key={label}>
                    <div className="flex justify-between gap-2 text-sm">
                      <span>{label}</span>
                      <span className="tabular-nums">{formatSar(value, locale)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", color)} style={{ width: `${sum.totalSar ? (value / sum.totalSar) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
                {sum.preventiveSharePct !== null && (
                  <p className="text-xs text-muted-foreground">{fill(tr.preventiveShare, { pct: formatPct(sum.preventiveSharePct, locale) })}</p>
                )}
                <div className="flex justify-between border-t pt-3 text-sm">
                  <span className="text-muted-foreground">{tr.downtime}</span>
                  <span className="tabular-nums">{fill(tr.hours, { n: n(Math.round(sum.downtimeH)) })}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>{tr.mttrChart}</CardTitle>
                <CardDescription>{tr.mttrChartDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <SingleLineChart data={weeks} locale={locale} dataKey="mttr" label={tr.mttr} unit={locale === "ar" ? "دقيقة" : "min"} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{tr.fuelChart}</CardTitle>
                <CardDescription>{tr.fuelChartDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <SingleLineChart data={weeks} locale={locale} dataKey="l100" label={tr.l100} unit={tr.l100} digits={1} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{tr.anomaliesChart}</CardTitle>
                <CardDescription>{tr.anomaliesChartDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <AnomaliesChart data={weeks} locale={locale} label={tr.anomalies} />
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>{tr.utilChart}</CardTitle>
                <CardDescription>{tr.utilChartDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                <UtilizationChart data={weeks} locale={locale} labels={{ productive: tr.productive, idle: tr.idle, down: tr.down }} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{tr.topTitle}</CardTitle>
                <CardDescription>{tr.topDesc}</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <ol className="divide-y">
                  {top.map((r) => (
                    <li key={r.vehicleId} className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                          {r.vehicle.make} {r.vehicle.model} · {t.vehicleType[r.vehicle.type]}
                        </span>
                        <span className="text-sm font-medium tabular-nums">{formatSar(r.costPerKm ?? 0, locale, 2)}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-foreground/60" style={{ width: `${(Math.max(0, r.vsType) / topMax) * 100}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {fill(tr.vsType, { pct: formatPct(r.vsType, locale, true), type: t.vehicleType[r.vehicle.type] })}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>{tr.vehiclesTitle}</CardTitle>
              <CardDescription>{tr.vehiclesDesc}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-y text-muted-foreground">
                    <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
                      <th>{tr.vehicle}</th>
                      <th>{tr.branch}</th>
                      <th className="text-end!">{tr.distance}</th>
                      <th className="text-end!">{tr.fuelSar}</th>
                      <th className="text-end!">{tr.maintSar}</th>
                      <th className="text-end!">{tr.total}</th>
                      <th className="text-end!">{tr.costPerKm}</th>
                      <th className="text-end!">{tr.l100}</th>
                      <th className="text-end!">{tr.downtime}</th>
                      <th className="text-end!">{tr.utilization}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {vehicleRows.map((r) => (
                      <tr key={r.vehicleId} className="hover:bg-muted/40 [&>td]:px-4 [&>td]:py-2.5 [&>td]:whitespace-nowrap">
                        <td>
                          <div className="flex items-center gap-2">
                            <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                            <span className="text-xs text-muted-foreground">
                              {r.vehicle.make} {r.vehicle.model}
                            </span>
                          </div>
                        </td>
                        <td>{branchName(r.vehicle.branchId)}</td>
                        <td className="text-end tabular-nums">{n(r.km)}</td>
                        <td className="text-end tabular-nums">{formatSar(r.fuelSar, locale)}</td>
                        <td className="text-end tabular-nums">{formatSar(r.maintSar, locale)}</td>
                        <td className="text-end font-medium tabular-nums">{formatSar(r.totalSar, locale)}</td>
                        <td className="text-end tabular-nums">
                          {r.costPerKm === null ? (
                            <span className="text-xs text-muted-foreground">{tr.noDistance}</span>
                          ) : (
                            formatSar(r.costPerKm, locale, 2)
                          )}
                        </td>
                        <td className="text-end tabular-nums">{r.l100 === null ? "—" : formatDecimal(r.l100, locale)}</td>
                        <td className="text-end tabular-nums">{fill(tr.hours, { n: n(Math.round(r.downtimeH)) })}</td>
                        <td className="text-end tabular-nums">{r.utilizationPct === null ? "—" : formatPct(r.utilizationPct, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <details className="mt-6 rounded-xl border bg-card p-4 text-sm">
            <summary className="flex cursor-pointer items-center gap-2 font-medium">
              <Info className="size-4 text-muted-foreground" />
              {tr.howTitle}
            </summary>
            <ul className="mt-3 list-disc space-y-1 ps-5 text-muted-foreground">
              {tr.how.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </>
  );
}

function Kpi({
  label,
  value,
  hint,
  change,
  goodWhenDown,
  locale,
  labels,
}: {
  label: string;
  value: string;
  hint?: string;
  change?: number | null;
  goodWhenDown?: boolean;
  locale: Locale;
  labels: { change: string; changeHint: string; better: string; worse: string };
}) {
  const good = change != null && (goodWhenDown ? change < 0 : change > 0);
  const Icon = change != null && change < 0 ? TrendingDown : TrendingUp;
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
        {change != null && change !== 0 ? (
          <div className="mt-1.5" title={labels.changeHint}>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                good ? "bg-status-ok/12 text-status-ok" : "bg-status-danger/12 text-status-danger"
              )}
            >
              <Icon className="size-3.5 rtl:-scale-x-100" aria-hidden />
              {fill(labels.change, { pct: formatPct(change, locale, true) })}
              <span className="sr-only">({good ? labels.better : labels.worse})</span>
            </span>
          </div>
        ) : (
          hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}
