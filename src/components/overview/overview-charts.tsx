"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/molecules/chart";
import { FilterChip } from "@/components/atoms/filter-chip";
import type { Locale } from "@/i18n/config";

// Rows carry an axis label and a tooltip title, formatted on the server in the UI language.
type Row = { label: string; title: string };
export type SpendKind = "fuel" | "maintenance" | "renewals";
export const SPEND_KINDS: SpendKind[] = ["fuel", "maintenance", "renewals"];
type Spend = Record<SpendKind, number>;
// One day of the period, with the same day of the previous period (null when there is none).
export type SpendDay = Row & { current: Spend | null; previous: Spend | null };
export type BranchPoint = Row & Record<string, number | null | string>;

const intl = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");
const compactSar = (l: Locale) => (v: number) =>
  new Intl.NumberFormat(intl(l), { notation: "compact", maximumFractionDigits: 1 }).format(v);
const pct = (l: Locale) => (v: number) =>
  new Intl.NumberFormat(intl(l), { style: "percent", maximumFractionDigits: 0 }).format(v / 100);
const decimal = (l: Locale, digits = 2) => (v: number) =>
  new Intl.NumberFormat(intl(l), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);

// Time runs right-to-left in Arabic: reverse the x-axis, move the value axis right.
function axes(locale: Locale, tick: (v: number) => string, domain?: [number, number]) {
  const rtl = locale === "ar";
  return (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} reversed={rtl} minTickGap={24} />
      <YAxis
        orientation={rtl ? "right" : "left"}
        tickLine={false}
        axisLine={false}
        width={44}
        tick={rtl ? { direction: "ltr" } : true}
        tickFormatter={tick}
        domain={domain}
      />
    </>
  );
}

function Tooltip({ fmt }: { fmt: (v: number, key: string, row?: Record<string, unknown>) => string }) {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          valueFormatter={fmt}
          labelFormatter={(_, payload) => (payload?.[0]?.payload as Row | undefined)?.title ?? ""}
        />
      }
    />
  );
}

// Running total of the period's spending against the same days of the
// previous period: the gap between the lines is the story, so lines, not
// areas. The chips narrow both lines to one kind and carry the breakdown.
export function SpendChart({
  days,
  locale,
  labels,
}: {
  days: SpendDay[];
  locale: Locale;
  // `sar` is "{n} SAR": the unit sits where the rest of the app puts it.
  labels: { all: string; current: string; previous: string; sar: string } & Record<SpendKind, string>;
}) {
  const [kind, setKind] = useState<SpendKind | "all">("all");
  const data = useMemo(() => {
    const pick = (d: Spend) => (kind === "all" ? d.fuel + d.maintenance + d.renewals : d[kind]);
    const rows: (Row & { current: number | null; previous: number | null })[] = [];
    let cur = 0;
    let prev = 0;
    for (const d of days) {
      if (d.current) cur += pick(d.current);
      if (d.previous) prev += pick(d.previous);
      rows.push({ label: d.label, title: d.title, current: d.current ? cur : null, previous: d.previous ? prev : null });
    }
    return rows;
  }, [days, kind]);
  const totals = useMemo(() => {
    const t: Spend = { fuel: 0, maintenance: 0, renewals: 0 };
    for (const d of days) if (d.current) for (const k of SPEND_KINDS) t[k] += d.current[k];
    return t;
  }, [days]);
  const hasPrevious = days.some((d) => d.previous != null);
  const config = {
    current: { label: labels.current, color: "var(--color-chart-1)" },
    previous: { label: labels.previous, color: "var(--color-chart-6)" },
  } satisfies ChartConfig;
  const compact = compactSar(locale);
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" data-testid="spend-chips">
        {(["all", ...SPEND_KINDS] as const).map((k) => (
          <FilterChip key={k} active={kind === k} onClick={() => setKind(k)} data-testid={`spend-${k}`}>
            {labels[k]}
            <span className="tabular-nums opacity-80">{compact(k === "all" ? totals.fuel + totals.maintenance + totals.renewals : totals[k])}</span>
          </FilterChip>
        ))}
      </div>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <LineChart data={data} accessibilityLayer margin={{ top: 8, left: 12, right: 12 }}>
          {axes(locale, compact)}
          <Tooltip fmt={(v) => labels.sar.replace("{n}", new Intl.NumberFormat(intl(locale)).format(Math.round(v)))} />
          {hasPrevious && <ChartLegend content={<ChartLegendContent />} />}
          {hasPrevious && (
            <Line dataKey="previous" type="monotone" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 4" dot={false} />
          )}
          <Line dataKey="current" type="monotone" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ChartContainer>
    </>
  );
}

// One line per branch, week by week: on-time rate (0–100) or cost per km.
// A branch keeps its color whatever the filter. For on-time, the tooltip
// adds how many trips the rate stands on (`${key}__n`): 2 of 2 is not 100%
// in the same way 200 of 200 is.
export function BranchLinesChart({
  data,
  series,
  locale,
  measure,
  unit,
}: {
  data: BranchPoint[];
  series: { key: string; label: string; color: string }[];
  locale: Locale;
  measure: "onTime" | "costPerKm";
  // "{v} · {n} trips" or "{v} SAR/km": how a value reads in the tooltip.
  unit: string;
}) {
  const config = Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }])) satisfies ChartConfig;
  const num = (v: number) => new Intl.NumberFormat(intl(locale)).format(v);
  const value = measure === "onTime" ? pct(locale) : decimal(locale);
  const fmt = (v: number, key: string, row?: Record<string, unknown>) =>
    unit.replace("{v}", value(v)).replace("{n}", num(Number(row?.[`${key}__n`] ?? 0)));
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={data} accessibilityLayer margin={{ top: 8, left: 12, right: 12 }}>
        {axes(locale, measure === "onTime" ? pct(locale) : decimal(locale, 1), measure === "onTime" ? [0, 100] : undefined)}
        <Tooltip fmt={fmt} />
        {series.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            type="monotone"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            dot={{ r: 3, fill: `var(--color-${s.key})`, stroke: "var(--color-bg-surface)", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}
