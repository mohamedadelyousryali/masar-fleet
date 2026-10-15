"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts";
import { BarChart3, ChevronDown } from "lucide-react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { OTHER, type ChartKind, type ReportResult, type Unit } from "@/domain/reports/builder";
import { formatTick, formatUnit, resultTable, type MeasureInfo } from "@/lib/report-format";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

// The categorical palette in its fixed order (--chart-1…5 in globals.css,
// which carry their own light/dark steps and exclude the status hues).
// Series take slots by position, so a fixed list (status, severity…) always
// paints the same; "Other" is always gray (--color-chart-6).
const PALETTE = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];
const GRAY = "var(--color-chart-6)";
const DONUT_SLICES = PALETTE.length;

export type ReportChartLabels = { showData: string; hideData: string; total: string; other: string; noData: string; noDataHint: string };

type Point = { label: string } & Record<string, number | string | null>;
type SeriesDef = { key: string; label: string; color: string };

const short = (s: string, n = 14) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// Renders one runReport() result: one chart per unit (never two y-axes),
// stacked bars or several lines for a split, and the table behind it.
export function ReportChart({
  result,
  measures,
  chart,
  groupLabel,
  locale,
  labels,
  height = 256,
  initialTable = false,
}: {
  result: ReportResult;
  measures: MeasureInfo[];
  chart: ChartKind;
  groupLabel: string;
  locale: Locale;
  labels: ReportChartLabels;
  height?: number;
  initialTable?: boolean;
}) {
  const [showTable, setShowTable] = useState(initialTable);
  const empty = result.matched === 0 || result.rows.every((r) => measures.every((m) => r.values[m.key] == null || r.values[m.key] === 0));

  if (empty) {
    return (
      <div className="grid place-items-center rounded-lg border border-dashed py-10 text-center" style={{ minHeight: chart === "table" ? undefined : height }}>
        <BarChart3 className="size-5 text-icon-tertiary" />
        <p className="mt-2 text-sm font-medium">{labels.noData}</p>
        <p className="mt-0.5 max-w-xs text-xs text-tertiary">{labels.noDataHint}</p>
      </div>
    );
  }

  const table = <DataTable result={result} measures={measures} groupLabel={groupLabel} locale={locale} totalLabel={labels.total} />;
  if (chart === "table") return table;

  return (
    <div>
      {result.series ? (
        <SplitChart result={result} measure={measures[0]} chart={chart} locale={locale} height={height} />
      ) : chart === "donut" ? (
        <DonutChart result={result} measure={measures[0]} locale={locale} height={height} otherLabel={labels.other} totalLabel={labels.total} />
      ) : (
        <div className="space-y-6">
          {unitGroups(measures).map((group) => (
            <MeasureChart key={group[0].unit} result={result} measures={group} chart={chart} locale={locale} height={height} />
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setShowTable((x) => !x)}
        aria-expanded={showTable}
        className="mt-3 inline-flex items-center gap-1 text-xs text-tertiary hover:text-default print:hidden"
      >
        <ChevronDown className={cn("size-3.5 transition-transform", showTable && "rotate-180")} />
        {showTable ? labels.hideData : labels.showData}
      </button>
      {/* Print always carries the numbers, not only the picture. */}
      <div className={cn("mt-2", !showTable && "hidden print:block")}>{table}</div>
    </div>
  );
}

function unitGroups(measures: MeasureInfo[]) {
  const by = new Map<Unit, MeasureInfo[]>();
  for (const m of measures) (by.get(m.unit) ?? by.set(m.unit, []).get(m.unit)!).push(m);
  return [...by.values()];
}

function Frame({
  data,
  series,
  chart,
  unit,
  locale,
  height,
  stacked,
}: {
  data: Point[];
  series: SeriesDef[];
  chart: Exclude<ChartKind, "donut" | "table">;
  unit: Unit;
  locale: Locale;
  height: number;
  stacked: boolean;
}) {
  const rtl = locale === "ar";
  const config = Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }])) satisfies ChartConfig;
  const tick = (v: number) => formatTick(v, unit, locale);
  const tooltip = (
    <ChartTooltip
      cursor={chart === "line" ? true : { fillOpacity: 0.5 }}
      content={
        <ChartTooltipContent
          valueFormatter={(v) => formatUnit(v, unit, locale)}
          labelFormatter={(_, payload) => (payload?.[0]?.payload as Point | undefined)?.label ?? ""}
        />
      }
    />
  );
  const legend = series.length > 1 ? <ChartLegend content={<ChartLegendContent />} /> : null;
  const last = series.length - 1;

  if (chart === "hbar") {
    const h = Math.max(height, data.length * (stacked || series.length === 1 ? 32 : 18 * series.length + 12) + 48);
    return (
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: h }}>
        <BarChart data={data} layout="vertical" accessibilityLayer margin={{ left: 4, right: 4 }}>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={tick} reversed={rtl} />
          <YAxis
            type="category"
            dataKey="label"
            tickLine={false}
            axisLine={false}
            width={128}
            orientation={rtl ? "right" : "left"}
            tickFormatter={(v: string) => short(v, 18)}
            interval={0}
          />
          {tooltip}
          {legend}
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              fill={`var(--color-${s.key})`}
              stackId={stacked ? "a" : undefined}
              maxBarSize={24}
              stroke="var(--background-color-surface)"
              strokeWidth={stacked ? 2 : 0}
              radius={!stacked || i === last ? (rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]) : 0}
            />
          ))}
        </BarChart>
      </ChartContainer>
    );
  }

  const xAxis = (
    <XAxis
      dataKey="label"
      tickLine={false}
      axisLine={false}
      tickMargin={8}
      reversed={rtl}
      minTickGap={12}
      tickFormatter={(v: string) => short(v)}
    />
  );
  const yAxis = <YAxis orientation={rtl ? "right" : "left"} tickLine={false} axisLine={false} width={52} tickFormatter={tick} />;

  if (chart === "line") {
    return (
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
        <LineChart data={data} accessibilityLayer margin={{ left: 8, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {series.map((s) => (
            <Line
              key={s.key}
              dataKey={s.key}
              type="monotone"
              stroke={`var(--color-${s.key})`}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, stroke: "var(--background-color-surface)", fill: `var(--color-${s.key})` }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background-color-surface)" }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
    );
  }

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart data={data} accessibilityLayer margin={{ top: 8 }}>
        <CartesianGrid vertical={false} />
        {xAxis}
        {yAxis}
        {tooltip}
        {legend}
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={`var(--color-${s.key})`}
            stackId={stacked ? "a" : undefined}
            maxBarSize={stacked || series.length === 1 ? 36 : 20}
            stroke="var(--background-color-surface)"
            strokeWidth={stacked ? 2 : 0}
            radius={!stacked || i === last ? [4, 4, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

function MeasureChart({
  result,
  measures,
  chart,
  locale,
  height,
}: {
  result: ReportResult;
  measures: MeasureInfo[];
  chart: ChartKind;
  locale: Locale;
  height: number;
}) {
  const series: SeriesDef[] = measures.map((m, i) => ({ key: `m${i}`, label: m.label, color: PALETTE[i] }));
  const data: Point[] = result.rows.map((r) => ({ label: r.l, ...Object.fromEntries(measures.map((m, i) => [`m${i}`, r.values[m.key] ?? null])) }));
  const kind = chart === "donut" || chart === "table" ? "bar" : chart;
  return <Frame data={data} series={series} chart={kind} unit={measures[0].unit} locale={locale} height={height} stacked={false} />;
}

function SplitChart({
  result,
  measure,
  chart,
  locale,
  height,
}: {
  result: ReportResult;
  measure: MeasureInfo;
  chart: ChartKind;
  locale: Locale;
  height: number;
}) {
  const cols = result.series!;
  const series: SeriesDef[] = cols.map((s, i) => ({ key: `s${i}`, label: s.l, color: s.k === OTHER ? GRAY : PALETTE[i % PALETTE.length] }));
  const data: Point[] = result.rows.map((r) => ({ label: r.l, ...Object.fromEntries(cols.map((s, i) => [`s${i}`, r.series[s.k] ?? null])) }));
  const kind = chart === "donut" || chart === "table" ? "bar" : chart;
  // Averages and percentages don't add up, so they sit side by side instead.
  return <Frame data={data} series={series} chart={kind} unit={measure.unit} locale={locale} height={height} stacked={measure.additive && kind !== "line"} />;
}

function DonutChart({
  result,
  measure,
  locale,
  height,
  otherLabel,
  totalLabel,
}: {
  result: ReportResult;
  measure: MeasureInfo;
  locale: Locale;
  height: number;
  otherLabel: string;
  totalLabel: string;
}) {
  // More slices than colours fold into "Other" (adds up: donuts are additive only).
  const rows = result.rows.filter((r) => (r.values[measure.key] ?? 0) > 0);
  const named = rows.filter((r) => r.k !== OTHER);
  const keep = named.length > DONUT_SLICES ? named.slice(0, DONUT_SLICES - 1) : named;
  const rest = rows.filter((r) => !keep.includes(r));
  const slices = [
    ...keep.map((r, i) => ({ key: `d${i}`, label: r.l, value: r.values[measure.key]!, color: PALETTE[i] })),
    ...(rest.length ? [{ key: "dother", label: otherLabel, value: rest.reduce((a, r) => a + (r.values[measure.key] ?? 0), 0), color: GRAY }] : []),
  ];
  const config = Object.fromEntries(slices.map((s) => [s.key, { label: s.label, color: s.color }])) satisfies ChartConfig;
  const total = slices.reduce((a, s) => a + s.value, 0);
  return (
    <div className="relative">
      <ChartContainer config={config} className="mx-auto aspect-auto w-full" style={{ height }}>
        <PieChart>
          <ChartTooltip
            content={<ChartTooltipContent nameKey="key" hideLabel valueFormatter={(v) => `${formatUnit(v, measure.unit, locale)} · ${Math.round((v / total) * 100)}%`} />}
          />
          <Pie data={slices} dataKey="value" nameKey="key" innerRadius="58%" outerRadius="88%" stroke="var(--background-color-surface)" strokeWidth={2} isAnimationActive={false}>
            {slices.map((s) => (
              <Cell key={s.key} fill={`var(--color-${s.key})`} />
            ))}
          </Pie>
          <ChartLegend content={<ChartLegendContent nameKey="key" />} verticalAlign="bottom" />
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-x-0 top-0 grid place-items-center text-center" style={{ height: height - 36 }}>
        <div>
          <p className="text-lg font-semibold tabular-nums">{formatUnit(total, measure.unit, locale)}</p>
          <p className="text-xs text-tertiary">{totalLabel}</p>
        </div>
      </div>
    </div>
  );
}

function DataTable({
  result,
  measures,
  groupLabel,
  locale,
  totalLabel,
}: {
  result: ReportResult;
  measures: MeasureInfo[];
  groupLabel: string;
  locale: Locale;
  totalLabel: string;
}) {
  const t = resultTable(result, measures, groupLabel, totalLabel);
  const unitAt = (i: number) => (result.series ? measures[0].unit : measures[i].unit);
  return (
    <div className="max-h-96 overflow-auto rounded-lg border print:max-h-none print:overflow-visible">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-neutral-subtle text-tertiary">
          <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-sm [&>th]:font-medium [&>th]:whitespace-nowrap">
            {t.head.map((h, i) => (
              <th key={i} className={i === 0 ? "text-start" : "text-end"}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-subtle">
          {t.rows.map((r, ri) => (
            <tr key={ri} className="hover:bg-neutral-subtle/50 [&>td]:px-4 [&>td]:py-3">
              <td className="max-w-64 truncate">{r.label}</td>
              {r.cells.map((v, i) => (
                <td key={i} className="text-end whitespace-nowrap tabular-nums">
                  {formatUnit(v, r.units[i], locale)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {t.total && (
          <tfoot className="border-t bg-neutral-subtle/50 font-medium">
            <tr className="[&>td]:px-4 [&>td]:py-3">
              <td>{totalLabel}</td>
              {t.total.map((v, i) => (
                <td key={i} className="text-end whitespace-nowrap tabular-nums">
                  {v == null ? "" : formatUnit(v, unitAt(Math.min(i, measures.length - 1)), locale)}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
