import Link from "next/link";
import { CheckCircle2, ChevronDown, FileWarning, Timer, TriangleAlert, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TitleWithInfo } from "@/components/ui/info-tip";
import { PlateNumber, plateText } from "@/components/fleet/plate-number";
import { Kpi, type KpiLabels } from "@/components/reports/kpi";
import { ReportChart } from "@/components/reports/report-chart";
import { getWorkshopReport } from "@/db/queries/reports";
import { STAGES } from "@/domain/reports/workshop-report";
import type { ReportResult } from "@/domain/reports/builder";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { formatDate, formatNumber } from "@/lib/format";
import { formatDecimal, formatPct, formatSar } from "@/lib/money";
import { dayString } from "@/lib/report-period";
import type { MeasureInfo } from "@/lib/report-format";
import type { Cell, Sheet } from "@/lib/xlsx";

const round = (v: number | null) => (v == null ? null : Math.round(v * 10) / 10);

// The Workshops tab: what each workshop cost per month (with its orders),
// how long each step of the cycle takes, and how each workshop performs.
export async function workshopsTab(ctx: {
  scope: { from: Date; to: Date; branchId: string | null };
  locale: Locale;
  rb: ReportBuilderDictionary;
  kpiLabels: KpiLabels;
}): Promise<{ content: React.ReactNode; sheets: Sheet[] }> {
  const { locale, rb } = ctx;
  const x = rb.tab.workshops;
  const how = rb.how.workshops;
  const { report, workshops, vehicles } = await getWorkshopReport(ctx.scope);
  const n = (v: number) => formatNumber(v, locale);
  const workshopName = (id: string) => {
    const w = workshops.find((w) => w.id === id);
    return w ? (locale === "ar" ? w.nameAr : w.nameEn) : id;
  };
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));
  const monthFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", { month: "short", year: "numeric", calendar: "gregory", timeZone: "UTC" });
  const monthLabel = (k: string) => monthFmt.format(new Date(`${k}-15T00:00:00Z`));
  const chartLabels = { showData: rb.showData, hideData: rb.hideData, total: rb.total, other: rb.other, noData: rb.noData, noDataHint: rb.noDataHint };

  const { costByMonth, stages, performance } = report;
  const allOrders = costByMonth.flatMap((m) => m.orders);
  const totalCost = costByMonth.reduce((a, m) => a + m.costSar, 0);
  const missing = performance.reduce((a, p) => a + p.missingInvoice, 0);
  const turnaround = report.turnaroundH;

  // Cost chart: months along the axis, one stacked series per workshop.
  const months = [...new Set(costByMonth.map((m) => m.month))].sort();
  const shopIds = [...new Set(costByMonth.map((m) => m.workshopId))].sort(
    (a, b) =>
      costByMonth.filter((m) => m.workshopId === b).reduce((s, m) => s + m.costSar, 0) -
      costByMonth.filter((m) => m.workshopId === a).reduce((s, m) => s + m.costSar, 0)
  );
  const costMeasure: MeasureInfo[] = [{ key: "cost", label: rb.tab.maintenance.cost, unit: "sar", additive: true }];
  const costResult: ReportResult = {
    rows: months.map((k) => {
      const ms = costByMonth.filter((m) => m.month === k);
      return {
        k,
        l: monthLabel(k),
        values: { cost: ms.reduce((a, m) => a + m.costSar, 0) },
        series: Object.fromEntries(shopIds.map((id) => [id, ms.find((m) => m.workshopId === id)?.costSar ?? null])),
      };
    }),
    series: shopIds.map((id, o) => ({ k: id, l: workshopName(id), o })),
    totals: { cost: totalCost },
    matched: allOrders.length,
  };

  const stageMeasure: MeasureInfo[] = [{ key: "hours", label: x.hours, unit: "h", additive: false }];
  const stageResult: ReportResult = {
    rows: STAGES.flatMap((key) => {
      const s = stages.find((s) => s.key === key);
      return s ? [{ k: key, l: x.stageNames[key], values: { hours: s.hours }, series: {} }] : [];
    }),
    series: null,
    totals: { hours: null },
    matched: stages.length,
  };

  const sheets: Sheet[] = [
    {
      name: x.sheetCost,
      rows: [
        ["workshop", "month", "orders", "cost_sar", "closed_without_invoice"],
        ...costByMonth.map((m): Cell[] => [workshopName(m.workshopId), m.month, m.orders.length, m.costSar, m.orders.filter((o) => o.missingInvoice).length]),
      ],
    },
    {
      name: x.sheetOrders,
      rows: [
        ["workshop", "month", "work_order", "plate", "completed", "cost_sar", "invoice_no", "missing_invoice"],
        ...costByMonth.flatMap((m) =>
          m.orders.map((o): Cell[] => {
            const v = vehicleById.get(o.vehicleId);
            return [
              workshopName(m.workshopId),
              m.month,
              `WO-${o.number}`,
              v ? plateText(v.plateLetters, v.plateNumber, locale) : "",
              dayString(o.completedAt),
              o.costSar,
              o.invoiceNo,
              o.missingInvoice ? 1 : 0,
            ];
          })
        ),
      ],
    },
    {
      name: x.sheetStages,
      rows: [["stage", "avg_hours", "orders"], ...stages.map((s): Cell[] => [x.stageNames[s.key], round(s.hours), s.orders])],
    },
    {
      name: x.sheetPerf,
      rows: [
        ["workshop", "orders", "avg_turnaround_h", "on_time_pct", "quote_vs_final_pct", "comeback_pct", "comebacks", "unplanned_repairs", "closed_without_invoice"],
        ...performance.map((p): Cell[] => [
          workshopName(p.workshopId),
          p.orders,
          round(p.turnaroundH),
          round(p.onTimePct),
          round(p.quoteDiffPct),
          round(p.comebackPct),
          p.comebacks,
          p.repairs,
          p.missingInvoice,
        ]),
      ],
    },
  ];

  const th = "[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-3 [&>td]:py-2.5 [&>td]:whitespace-nowrap";
  const pctOf = (v: number | null, base: number, signed = false) =>
    v == null ? (
      "—"
    ) : (
      <>
        {formatPct(v, locale, signed)}
        <span className="ms-1 text-xs text-muted-foreground">{fill(x.base, { n: n(base) })}</span>
      </>
    );

  const content = (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Wallet} label={x.cost} value={formatSar(totalCost, locale)} info={{ text: how.cost, label: rb.howTitle }} locale={locale} labels={ctx.kpiLabels} />
        <Kpi icon={CheckCircle2} label={x.completed} value={n(allOrders.length)} info={{ text: how.cost, label: rb.howTitle }} locale={locale} labels={ctx.kpiLabels} />
        <Kpi
          icon={Timer}
          label={x.turnaround}
          value={turnaround == null ? "—" : `${formatDecimal(turnaround, locale)} ${x.hours}`}
          info={{ text: how.perf, label: rb.howTitle }}
          locale={locale}
          labels={ctx.kpiLabels}
        />
        <Kpi icon={FileWarning} label={x.missingInvoice} value={n(missing)} info={{ text: how.cost, label: rb.howTitle }} locale={locale} labels={ctx.kpiLabels} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="break-inside-avoid" data-testid="report-card">
          <CardHeader>
            <CardTitle>
              <TitleWithInfo title={x.costMonth} info={how.cost} label={rb.howTitle} />
            </CardTitle>
            <CardDescription>{x.costMonthDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportChart result={costResult} measures={costMeasure} chart="bar" groupLabel={x.month} locale={locale} labels={chartLabels} />
          </CardContent>
        </Card>
        <Card className="break-inside-avoid" data-testid="report-card">
          <CardHeader>
            <CardTitle>
              <TitleWithInfo title={x.stages} info={how.stages} label={rb.howTitle} />
            </CardTitle>
            <CardDescription>{x.stagesDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportChart result={stageResult} measures={stageMeasure} chart="hbar" groupLabel={x.stage} locale={locale} labels={chartLabels} />
          </CardContent>
        </Card>

        {/* Performance: one row per workshop. */}
        <Card className="break-inside-avoid xl:col-span-2" data-testid="report-card">
          <CardHeader>
            <CardTitle>
              <TitleWithInfo title={x.perf} info={how.perf} label={rb.howTitle} />
            </CardTitle>
            <CardDescription>{x.perfDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            {performance.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{rb.noData}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground">
                    <tr className={th}>
                      <th>{x.workshop}</th>
                      <th className="text-end!">{x.orders}</th>
                      <th className="text-end!">{x.turnaroundH}</th>
                      <th className="text-end!">{x.onTime}</th>
                      <th className="text-end!">{x.quoteDiff}</th>
                      <th className="text-end!">{x.comeback}</th>
                      <th className="text-end!">{x.missingInvoice}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {performance.map((p) => (
                      <tr key={p.workshopId} className={td}>
                        <td className="font-medium">{workshopName(p.workshopId)}</td>
                        <td className="text-end tabular-nums">{n(p.orders)}</td>
                        <td className="text-end tabular-nums">{p.turnaroundH == null ? "—" : formatDecimal(p.turnaroundH, locale)}</td>
                        <td className="text-end tabular-nums">{pctOf(p.onTimePct, p.onTimeBase)}</td>
                        <td className="text-end tabular-nums">{pctOf(p.quoteDiffPct, p.quoteBase, true)}</td>
                        <td className="text-end tabular-nums">{pctOf(p.comebackPct, p.repairs)}</td>
                        <td className="text-end tabular-nums">{p.missingInvoice ? <span className="text-danger">{n(p.missingInvoice)}</span> : n(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cost per workshop per month; each row opens its orders. */}
        <Card className="xl:col-span-2" data-testid="report-card">
          <CardHeader>
            <CardTitle>
              <TitleWithInfo title={x.costTable} info={how.cost} label={rb.howTitle} />
            </CardTitle>
            <CardDescription>{x.costTableDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            {costByMonth.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{rb.noData}</p>
            ) : (
              <div className="divide-y divide-border-subtle text-sm">
                <div className="flex gap-3 px-3 pb-2.5 text-[13px] font-medium text-muted-foreground">
                  <span className="w-4" />
                  <span className="flex-1">{x.workshop}</span>
                  <span className="w-24">{x.month}</span>
                  <span className="w-16 text-end">{x.orders}</span>
                  <span className="w-28 text-end">{rb.tab.maintenance.cost}</span>
                </div>
                {costByMonth.map((m) => {
                  const flagged = m.orders.filter((o) => o.missingInvoice).length;
                  return (
                    <details key={`${m.workshopId}|${m.month}`} className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2.5 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="truncate font-medium">{workshopName(m.workshopId)}</span>
                          {flagged > 0 && (
                            <Badge variant="destructive" className="shrink-0">
                              <TriangleAlert className="size-3" />
                              {n(flagged)} {x.noInvoice}
                            </Badge>
                          )}
                        </span>
                        <span className="w-24 whitespace-nowrap">{monthLabel(m.month)}</span>
                        <span className="w-16 text-end tabular-nums">{n(m.orders.length)}</span>
                        <span className="w-28 text-end font-medium tabular-nums">{formatSar(m.costSar, locale)}</span>
                      </summary>
                      <div className="overflow-x-auto bg-muted/30 px-3 pb-3">
                        <table className="w-full text-sm">
                          <thead className="text-muted-foreground">
                            <tr className={th}>
                              <th>{x.order}</th>
                              <th>{x.plate}</th>
                              <th>{x.date}</th>
                              <th className="text-end!">{rb.tab.maintenance.cost}</th>
                              <th>{x.invoice}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            {m.orders.map((o) => {
                              const v = vehicleById.get(o.vehicleId);
                              return (
                                <tr key={o.id} className={td}>
                                  <td>
                                    <Link prefetch={false} href={`/${locale}/maintenance?wo=${o.id}`} className="font-medium hover:underline">
                                      WO-{o.number}
                                    </Link>
                                  </td>
                                  <td>{v ? <PlateNumber letters={v.plateLetters} number={v.plateNumber} row={locale} /> : "—"}</td>
                                  <td>{formatDate(o.completedAt, locale)}</td>
                                  <td className="text-end tabular-nums">{formatSar(o.costSar, locale)}</td>
                                  <td>
                                    {o.invoiceNo ? (
                                      <span className="tabular-nums">{o.invoiceNo}</span>
                                    ) : o.missingInvoice ? (
                                      <Badge variant="destructive">{x.noInvoice}</Badge>
                                    ) : (
                                      "—"
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
  return { content, sheets };
}
