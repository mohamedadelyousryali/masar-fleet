"use client";

import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Locale } from "@/i18n/config";

// Rows carry an axis label and a tooltip title, formatted on the server in the UI language.
type Row = { label: string; title: string };
export type CumulativePoint = Row & { current: number | null; previous: number | null };
export type SplitPoint = Row & { fuel: number; maintenance: number };
export type BranchPoint = Row & Record<string, number | null | string>;

const intl = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");
const compactSar = (l: Locale) => (v: number) =>
  new Intl.NumberFormat(intl(l), { notation: "compact", maximumFractionDigits: 1 }).format(v);
const sar = (l: Locale) => (v: number) =>
  new Intl.NumberFormat(intl(l), { style: "currency", currency: "SAR", maximumFractionDigits: 0 }).format(v);
const pct = (l: Locale) => (v: number) =>
  new Intl.NumberFormat(intl(l), { style: "percent", maximumFractionDigits: 0 }).format(v / 100);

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

function Tooltip({ fmt }: { fmt: (v: number) => string }) {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          valueFormatter={(v) => fmt(v)}
          labelFormatter={(_, payload) => (payload?.[0]?.payload as Row | undefined)?.title ?? ""}
        />
      }
    />
  );
}

// Running total of the period's spend against the same days of the previous
// period: the gap between the lines is the story, so lines, not areas.
export function CumulativeCostChart({
  data,
  locale,
  labels,
}: {
  data: CumulativePoint[];
  locale: Locale;
  labels: { current: string; previous: string };
}) {
  const hasPrevious = data.some((d) => d.previous != null);
  const config = {
    current: { label: labels.current, color: "var(--chart-1)" },
    previous: { label: labels.previous, color: "var(--chart-6)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <LineChart data={data} accessibilityLayer margin={{ top: 8, left: 12, right: 12 }}>
        {axes(locale, compactSar(locale))}
        <Tooltip fmt={sar(locale)} />
        {hasPrevious && <ChartLegend content={<ChartLegendContent />} />}
        {hasPrevious && (
          <Line dataKey="previous" type="monotone" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 4" dot={false} />
        )}
        <Line dataKey="current" type="monotone" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      </LineChart>
    </ChartContainer>
  );
}

// Fuel and maintenance add up to the week's spend, so they stack.
export function FuelMaintChart({
  data,
  locale,
  labels,
}: {
  data: SplitPoint[];
  locale: Locale;
  labels: { fuel: string; maintenance: string };
}) {
  const config = {
    fuel: { label: labels.fuel, color: "var(--chart-1)" },
    maintenance: { label: labels.maintenance, color: "var(--chart-2)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart data={data} accessibilityLayer margin={{ top: 8, left: 12, right: 12 }}>
        {axes(locale, compactSar(locale))}
        <Tooltip fmt={sar(locale)} />
        <ChartLegend content={<ChartLegendContent />} />
        {(["fuel", "maintenance"] as const).map((k) => (
          <Area
            key={k}
            dataKey={k}
            stackId="cost"
            type="monotone"
            stroke={`var(--color-${k})`}
            strokeWidth={2}
            fill={`var(--color-${k})`}
            fillOpacity={0.35}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  );
}

// On-time rate per branch: a rate, so lines on a 0–100 scale.
export function BranchOnTimeChart({
  data,
  series,
  locale,
}: {
  data: BranchPoint[];
  series: { key: string; label: string; color: string }[];
  locale: Locale;
}) {
  const config = Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }])) satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={data} accessibilityLayer margin={{ top: 8, left: 12, right: 12 }}>
        {axes(locale, pct(locale), [0, 100])}
        <Tooltip fmt={pct(locale)} />
        {series.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            type="monotone"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            dot={{ r: 3, fill: `var(--color-${s.key})`, stroke: "var(--card)", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}
