import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { AnomaliesChart, CostPerKmChart, SingleLineChart, UtilizationChart, type WeekPoint } from "@/components/reports/charts";
import { Kpi } from "@/components/reports/kpi";
import { TitleWithInfo } from "@/components/ui/info-tip";
import { getFleetReport } from "@/db/queries/reports";
import { fill, type Dictionary } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import type { Locale } from "@/i18n/config";
import { formatDate, formatNumber } from "@/lib/format";
import { formatDecimal, formatPct, formatSar } from "@/lib/money";
import { dayString } from "@/lib/report-period";
import { cn } from "@/lib/utils";
import type { Cell, Sheet } from "@/lib/xlsx";

// The Fleet tab: what a km costs and where the money goes, across modules.
// Returns the page content and the tables behind it, for the Download menu.
export async function fleetTab(ctx: {
  period: { from: Date; to: Date };
  branch: string | null;
  now: Date;
  earliest: Date | null;
  locale: Locale;
  t: Dictionary;
}): Promise<{ content: React.ReactNode; sheets: Sheet[] }> {
  const { period, branch, now, earliest, locale, t } = ctx;
  const { report, vehicles, branches } = await getFleetReport({ from: period.from, to: period.to, branchId: branch }, now);
  const tr = getInsightsDictionary(locale).reports;
  const info = (text: string) => ({ text, label: tr.howTitle });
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

  const vehiclesRows: Cell[][] = [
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
  const weeksRows: Cell[][] = [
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


  const content = (
    <>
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
        {/* Six numbers: two rows of three, so each card has room. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Kpi
            label={tr.costPerKm} info={info(tr.how.costPerKm)}
            value={sum.costPerKm === null ? "—" : fill(tr.perKm, { amount: formatSar(sum.costPerKm, locale, 2) })}
            change={report.trend.costPerKm.changePct}
            goodWhenDown
            locale={locale}
            labels={tr}
          />
          <Kpi
            label={tr.totalSpend} info={info(tr.how.maintenance)}
            value={formatSar(sum.totalSar, locale)}
            hint={fill(tr.split, { fuel: formatSar(sum.fuelSar, locale), maint: formatSar(sum.maintSar, locale) })}
            locale={locale}
            labels={tr}
          />
          <Kpi label={tr.distance} info={info(tr.how.distance)} value={fill(tr.km, { n: n(sum.km) })} locale={locale} labels={tr} />
          <Kpi
            label={tr.mttr} info={info(tr.how.mttr)}
            value={sum.mttrMinutes === null ? "—" : fill(tr.minutes, { n: n(sum.mttrMinutes) })}
            change={report.trend.mttr.changePct}
            goodWhenDown
            locale={locale}
            labels={tr}
          />
          <Kpi
            label={tr.onTime} info={info(tr.how.onTime)}
            value={sum.onTimePct === null ? "—" : formatPct(sum.onTimePct, locale)}
            hint={fill(tr.trips, { n: n(sum.tripsDone) })}
            locale={locale}
            labels={tr}
          />
          <Kpi
            label={tr.utilization} info={info(tr.how.utilization)}
            value={sum.utilizationPct === null ? "—" : formatPct(sum.utilizationPct, locale)}
            hint={tr.utilizationHint}
            locale={locale}
            labels={tr}
          />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card className="break-inside-avoid xl:col-span-2">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={tr.costChart} info={tr.how.costPerKm} label={tr.howTitle} />
              </CardTitle>
              <CardDescription>{tr.costChartDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <CostPerKmChart data={weeks} locale={locale} labels={{ fuel: tr.fuel, maintenance: tr.maintenance }} />
            </CardContent>
          </Card>

          <Card className="break-inside-avoid">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={tr.moneyTitle} info={tr.how.maintenance} label={tr.howTitle} />
              </CardTitle>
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
          <Card className="break-inside-avoid">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={tr.mttrChart} info={tr.how.mttr} label={tr.howTitle} />
              </CardTitle>
              <CardDescription>{tr.mttrChartDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <SingleLineChart data={weeks} locale={locale} dataKey="mttr" label={tr.mttr} unit={locale === "ar" ? "دقيقة" : "min"} />
            </CardContent>
          </Card>
          <Card className="break-inside-avoid">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={tr.fuelChart} info={tr.how.l100} label={tr.howTitle} />
              </CardTitle>
              <CardDescription>{tr.fuelChartDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <SingleLineChart data={weeks} locale={locale} dataKey="l100" label={tr.l100} unit={tr.l100} digits={1} />
            </CardContent>
          </Card>
          <Card className="break-inside-avoid">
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
          <Card className="break-inside-avoid xl:col-span-2">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={tr.utilChart} info={tr.how.utilization} label={tr.howTitle} />
              </CardTitle>
              <CardDescription>{tr.utilChartDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <UtilizationChart data={weeks} locale={locale} labels={{ productive: tr.productive, idle: tr.idle, down: tr.down }} />
            </CardContent>
          </Card>
          <Card className="break-inside-avoid">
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
                <thead className="bg-muted text-muted-foreground">
                  <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap">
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
                <tbody className="divide-y divide-border/50">
                  {vehicleRows.map((r) => (
                    <tr key={r.vehicleId} className="hover:bg-muted/50 [&>td]:px-4 [&>td]:py-3 [&>td]:whitespace-nowrap">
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

      </>
    )}
    </>
  );
  return {
    content,
    sheets: empty
      ? []
      : [
          { name: tr.vehiclesTitle, rows: vehiclesRows },
          { name: tr.exportWeeks.replace(/\s*CSV$/, ""), rows: weeksRows },
        ],
  };
}
