import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplet,
  Fuel,
  Gauge,
  PackageCheck,
  PackageX,
  Receipt,
  ShieldAlert,
  SlidersHorizontal,
  Siren,
  Timer,
  Truck,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Kpi, type KpiLabels } from "@/components/reports/kpi";
import { TitleWithInfo } from "@/components/ui/info-tip";
import { ReportChart } from "@/components/reports/report-chart";
import { loadReportData, type ReportScope } from "@/db/queries/report-data";
import {
  SOURCE_DEFS,
  additive,
  parseConfig,
  runReport,
  type ReportConfig,
  type ReportData,
  type SourceKey,
} from "@/domain/reports/builder";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { formatUnit, resultSheet, type MeasureInfo } from "@/lib/report-format";
import { cn } from "@/lib/utils";
import type { Sheet } from "@/lib/xlsx";

export type ModuleTabKey = "fuel" | "maintenance" | "shipments" | "incidents";

type KpiDef = { icon: LucideIcon; label: string; source: SourceKey; measure: string; goodWhenDown?: boolean; how?: string };
type ChartDef = { title: string; desc: string; q: string; wide?: boolean; how?: string };

// What each tab shows (docs/ux/reports.md, "Tabs"). Every chart is a
// builder config, so "Customize" opens the same chart in the builder.
// Four headline numbers per tab, the ones a manager acts on; litres, checks
// waiting, completed orders and weight live in the charts and the builder.
function presets(tab: ModuleTabKey, rb: ReportBuilderDictionary): { kpis: KpiDef[]; charts: ChartDef[] } {
  if (tab === "fuel") {
    const x = rb.tab.fuel;
    const h = rb.how.fuel;
    return {
      kpis: [
        { icon: Wallet, label: x.spend, source: "fuel", measure: "sar", goodWhenDown: true, how: h.spend },
        { icon: Droplet, label: x.sarPerL, source: "fuel", measure: "sarPerL", goodWhenDown: true, how: h.spend },
        { icon: Fuel, label: x.l100, source: "fuel", measure: "l100", goodWhenDown: true, how: h.l100 },
        { icon: ShieldAlert, label: x.fraud, source: "checks", measure: "fraud", goodWhenDown: true, how: h.checks },
      ],
      charts: [
        { title: x.spendWeek, desc: x.spendWeekDesc, q: "src=fuel&by=week&m=sar&chart=bar", wide: true, how: h.spend },
        { title: x.verdicts, desc: x.verdictsDesc, q: "src=checks&by=verdict&m=checks&chart=donut&sort=name", how: h.checks },
        { title: x.l100Week, desc: x.l100WeekDesc, q: "src=fuel&by=week&m=l100&chart=line", how: h.l100 },
        { title: x.topVehicles, desc: x.topVehiclesDesc, q: "src=fuel&by=vehicle&m=sar&chart=hbar", how: h.spend },
        { title: x.fraudDrivers, desc: x.fraudDriversDesc, q: "src=checks&by=driver&m=checks&chart=hbar&f=verdict:fraud", how: h.checks },
      ],
    };
  }
  if (tab === "maintenance") {
    const x = rb.tab.maintenance;
    const h = rb.how.maintenance;
    return {
      kpis: [
        { icon: Wrench, label: x.opened, source: "work_orders", measure: "orders", goodWhenDown: true, how: h.scope },
        { icon: Wallet, label: x.cost, source: "work_orders", measure: "cost", goodWhenDown: true, how: h.cost },
        { icon: Receipt, label: x.avgCost, source: "work_orders", measure: "avgCost", goodWhenDown: true, how: h.cost },
        { icon: Timer, label: x.downtime, source: "work_orders", measure: "downtime", goodWhenDown: true, how: h.downtime },
      ],
      charts: [
        { title: x.byWeek, desc: x.byWeekDesc, q: "src=work_orders&by=week&m=orders&split=kind&chart=bar", wide: true, how: h.scope },
        { title: x.costKind, desc: x.costKindDesc, q: "src=work_orders&by=kind&m=cost&chart=donut&sort=name", how: h.kind },
        { title: x.downVehicle, desc: x.downVehicleDesc, q: "src=work_orders&by=vehicle&m=downtime&chart=hbar", how: h.downtime },
        { title: x.byWorkshop, desc: x.byWorkshopDesc, q: "src=work_orders&by=workshop&m=orders,cost&chart=hbar", how: h.cost },
      ],
    };
  }
  if (tab === "shipments") {
    const x = rb.tab.shipments;
    const h = rb.how.shipments;
    return {
      kpis: [
        { icon: Truck, label: x.count, source: "shipments", measure: "shipments", how: h.scope },
        { icon: PackageCheck, label: x.delivered, source: "shipments", measure: "delivered", how: h.scope },
        { icon: PackageX, label: x.failed, source: "shipments", measure: "failed", goodWhenDown: true, how: h.scope },
        { icon: Clock, label: x.onTime, source: "shipments", measure: "onTime", how: h.onTime },
      ],
      charts: [
        { title: x.byWeek, desc: x.byWeekDesc, q: "src=shipments&by=week&m=shipments&split=status&chart=bar", wide: true, how: h.scope },
        { title: x.onTimeWeek, desc: x.onTimeWeekDesc, q: "src=shipments&by=week&m=onTime&chart=line", how: h.onTime },
        { title: x.customers, desc: x.customersDesc, q: "src=shipments&by=customer&m=shipments&chart=hbar", how: h.scope },
        { title: x.onTimeDriver, desc: x.onTimeDriverDesc, q: "src=shipments&by=driver&m=onTime,shipments&chart=table&top=0", wide: true, how: h.onTime },
      ],
    };
  }
  const x = rb.tab.incidents;
  const h = rb.how.incidents;
  return {
    kpis: [
      { icon: Siren, label: x.count, source: "incidents", measure: "incidents", goodWhenDown: true, how: h.scope },
      { icon: Gauge, label: x.mttr, source: "incidents", measure: "mttr", goodWhenDown: true, how: h.mttr },
      { icon: CheckCircle2, label: x.slaMet, source: "incidents", measure: "slaMet", how: h.sla },
      { icon: AlertTriangle, label: x.escalated, source: "incidents", measure: "escalated", goodWhenDown: true, how: h.sla },
    ],
    charts: [
      { title: x.byWeek, desc: x.byWeekDesc, q: "src=incidents&by=week&m=incidents&split=severity&chart=bar", wide: true, how: h.scope },
      { title: x.byType, desc: x.byTypeDesc, q: "src=incidents&by=type&m=incidents&chart=hbar", how: h.scope },
      { title: x.mttrWeek, desc: x.mttrWeekDesc, q: "src=incidents&by=week&m=mttr&chart=line", how: h.mttr },
      { title: x.slaType, desc: x.slaTypeDesc, q: "src=incidents&by=type&m=slaMet&chart=hbar", how: h.sla },
    ],
  };
}

const toConfig = (q: string) => {
  const sp = new URLSearchParams(q);
  const raw: Record<string, string | string[]> = {};
  for (const k of new Set(sp.keys())) raw[k] = sp.getAll(k).length > 1 ? sp.getAll(k) : sp.get(k)!;
  return parseConfig(raw);
};

export function measureInfo(c: Pick<ReportConfig, "source" | "measures">, rb: ReportBuilderDictionary): MeasureInfo[] {
  return c.measures.map((key) => {
    const m = SOURCE_DEFS[c.source].measures[key];
    return { key, label: rb.measures[key as keyof typeof rb.measures] ?? key, unit: m.unit, additive: additive(m) };
  });
}

export const dimLabel = (dim: string, rb: ReportBuilderDictionary) => rb.dims[dim as keyof typeof rb.dims] ?? dim;

// One report tab: headline numbers (with the change against the previous
// period), then the preset charts. Returns the page content and the tables
// behind it, for the Download menu.
export async function moduleTab(
  tab: ModuleTabKey,
  ctx: {
    scope: ReportScope;
    previous: ReportScope;
    locale: Locale;
    t: Dictionary;
    rb: ReportBuilderDictionary;
    builderHref: (c: ReportConfig) => string;
    kpiLabels: KpiLabels;
  }
): Promise<{ content: React.ReactNode; sheets: Sheet[] }> {
  const { locale, t, rb } = ctx;
  const p = presets(tab, rb);
  const charts = p.charts.map((c) => ({ ...c, config: toConfig(c.q) }));
  const sources = [...new Set([...p.kpis.map((k) => k.source), ...charts.map((c) => c.config.source)])];
  const load = (scope: ReportScope) =>
    Promise.all(sources.map(async (s) => [s, await loadReportData(s, scope, locale, t, rb)] as const)).then((xs) => new Map(xs));
  const [now, before] = await Promise.all([load(ctx.scope), load(ctx.previous)]);

  const total = (data: Map<SourceKey, ReportData>, k: KpiDef) =>
    runReport({ ...toConfig(`src=${k.source}&m=${k.measure}`), group: "month" }, data.get(k.source)!, rb.other).totals[k.measure] ?? null;

  const kpis = p.kpis.map((k) => {
    const v = total(now, k);
    const prev = total(before, k);
    const unit = SOURCE_DEFS[k.source].measures[k.measure].unit;
    // Percentages change in points, not percent of a percent: no chip for them.
    const change = v != null && prev != null && prev !== 0 && unit !== "pct" ? ((v - prev) / prev) * 100 : null;
    return { ...k, value: formatUnit(v, unit, locale), change };
  });

  const sheets: Sheet[] = [];
  const cards = charts.map((c) => {
    const result = runReport(c.config, now.get(c.config.source)!, rb.other);
    const measures = measureInfo(c.config, rb);
    sheets.push(resultSheet(c.title, result, measures, dimLabel(c.config.group, rb), rb.total));
    return { ...c, result, measures };
  });

  const content = (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Kpi key={k.label} icon={k.icon} label={k.label} value={k.value} change={k.change} goodWhenDown={k.goodWhenDown} info={k.how ? { text: k.how, label: rb.howTitle } : undefined} locale={locale} labels={ctx.kpiLabels} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {cards.map((c) => (
          <Card key={c.title} className={cn("break-inside-avoid", c.wide && "xl:col-span-2")} data-testid="report-card">
            <CardHeader>
              <CardTitle>
                <TitleWithInfo title={c.title} info={c.how} label={rb.howTitle} />
              </CardTitle>
              <CardDescription>{c.desc}</CardDescription>
              <CardAction>
                <Link prefetch={false}
                  href={ctx.builderHref(c.config)}
                  className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "text-muted-foreground print:hidden")}
                >
                  <SlidersHorizontal className="size-3.5" />
                  {rb.customize}
                </Link>
              </CardAction>
            </CardHeader>
            <CardContent>
              <ReportChart
                result={c.result}
                measures={c.measures}
                chart={c.config.chart}
                groupLabel={dimLabel(c.config.group, rb)}
                locale={locale}
                height={c.wide ? 280 : 256}
                labels={{ showData: rb.showData, hideData: rb.hideData, total: rb.total, other: rb.other, noData: rb.noData, noDataHint: rb.noDataHint }}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
  return { content, sheets };
}
