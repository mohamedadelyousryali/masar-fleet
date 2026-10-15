"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Locale } from "@/i18n/config";

// One row per week. Labels are formatted on the server in the UI language.
export type WeekPoint = {
  label: string; // short axis label, e.g. "3 Jul"
  title: string; // tooltip title, e.g. "Week of 3 Jul"
  fuelPerKm: number | null;
  maintPerKm: number | null;
  mttr: number | null;
  l100: number | null;
  anomalies: number;
  productive: number | null;
  idle: number | null;
  down: number | null;
};

// Categorical colors (--chart-* tokens, light/dark steps in globals.css).
// Status colors stay reserved for status, so "down" is orange, not red.
const PRIMARY = "var(--color-chart-1)";
const PRIMARY_LIGHT = "color-mix(in oklch, var(--color-chart-1) 50%, var(--background-color-surface))";
const ORANGE = "var(--color-chart-2)";
const GRAY = "var(--color-chart-6)";

const intl = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");

// Recharts draws left-to-right; in Arabic, time runs right-to-left, so the
// x-axis is reversed and the value axis moves to the right edge.
function axes(locale: Locale, tick: (v: number) => string, domain?: [number, number]) {
  const rtl = locale === "ar";
  return (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} reversed={rtl} interval={0} />
      <YAxis
        orientation={rtl ? "right" : "left"}
        tickLine={false}
        axisLine={false}
        width={48}
        // In an RTL page SVG text anchors flip, so the labels would run back
        // over the plot; lay them out left-to-right from the axis line.
        tick={rtl ? { direction: "ltr" } : true}
        tickFormatter={tick}
        domain={domain}
      />
    </>
  );
}

function Tooltip({ fmt }: { fmt: (v: number, key: string) => string }) {
  return (
    <ChartTooltip
      cursor={{ fillOpacity: 0.5 }}
      content={
        <ChartTooltipContent
          valueFormatter={fmt}
          labelFormatter={(_, payload) => (payload?.[0]?.payload as WeekPoint | undefined)?.title ?? ""}
        />
      }
    />
  );
}

// A line, not an area: cost per km is a rate, so the space under it means
// nothing; the trend is what to read. The fuel / maintenance split shows in
// the tooltip only (the money card beside it has it for the period), drawn
// as invisible series (stroked, at zero opacity, so the tooltip gets
// their color).
export function CostPerKmChart({
  data,
  locale,
  labels,
}: {
  data: WeekPoint[];
  locale: Locale;
  labels: { total: string; fuel: string; maintenance: string };
}) {
  const config = {
    costPerKm: { label: labels.total, color: PRIMARY },
    // Fuel in a lighter step of the line's color, so the tooltip keeps the
    // three apart; maintenance in orange, as in the money card.
    fuelPerKm: { label: labels.fuel, color: PRIMARY_LIGHT },
    maintPerKm: { label: labels.maintenance, color: ORANGE },
  } satisfies ChartConfig;
  const money = (v: number) =>
    new Intl.NumberFormat(intl(locale), { style: "currency", currency: "SAR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  const rows = data.map((d) => ({
    ...d,
    costPerKm: d.fuelPerKm === null && d.maintPerKm === null ? null : (d.fuelPerKm ?? 0) + (d.maintPerKm ?? 0),
  }));
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <LineChart data={rows} accessibilityLayer margin={{ top: 8, left: 20, right: 20 }}>
        {axes(locale, (v) => new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 2 }).format(v))}
        <Tooltip fmt={(v) => money(v)} />
        <Line
          dataKey="costPerKm"
          type="monotone"
          stroke="var(--color-costPerKm)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-costPerKm)", stroke: "var(--background-color-surface)", strokeWidth: 2 }}
          activeDot={{ r: 5 }}
          connectNulls
        />
        <Line dataKey="fuelPerKm" stroke="var(--color-fuelPerKm)" strokeOpacity={0} dot={false} activeDot={false} legendType="none" />
        <Line dataKey="maintPerKm" stroke="var(--color-maintPerKm)" strokeOpacity={0} dot={false} activeDot={false} legendType="none" />
      </LineChart>
    </ChartContainer>
  );
}

export function SingleLineChart({
  data,
  locale,
  dataKey,
  label,
  unit,
  digits = 0,
}: {
  data: WeekPoint[];
  locale: Locale;
  dataKey: "mttr" | "l100";
  label: string;
  unit: string;
  digits?: number;
}) {
  const config = { [dataKey]: { label, color: PRIMARY } } satisfies ChartConfig;
  const num = (v: number) => new Intl.NumberFormat(intl(locale), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={data} accessibilityLayer margin={{ top: 8, left: 20, right: 20 }}>
        {axes(locale, (v) => num(v))}
        <Tooltip fmt={(v) => `${num(v)} ${unit}`} />
        <Line
          dataKey={dataKey}
          type="monotone"
          stroke={`var(--color-${dataKey})`}
          strokeWidth={2}
          dot={{ r: 3, fill: `var(--color-${dataKey})`, stroke: "var(--background-color-surface)", strokeWidth: 2 }}
          activeDot={{ r: 5 }}
          connectNulls
        />
      </LineChart>
    </ChartContainer>
  );
}

export function AnomaliesChart({ data, locale, label }: { data: WeekPoint[]; locale: Locale; label: string }) {
  const config = { anomalies: { label, color: PRIMARY } } satisfies ChartConfig;
  const num = (v: number) => new Intl.NumberFormat(intl(locale)).format(v);
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data} accessibilityLayer>
        {axes(locale, num)}
        <Tooltip fmt={num} />
        <Bar dataKey="anomalies" fill="var(--color-anomalies)" radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ChartContainer>
  );
}

export function UtilizationChart({
  data,
  locale,
  labels,
}: {
  data: WeekPoint[];
  locale: Locale;
  labels: { productive: string; idle: string; down: string };
}) {
  const config = {
    productive: { label: labels.productive, color: PRIMARY },
    idle: { label: labels.idle, color: GRAY },
    down: { label: labels.down, color: ORANGE },
  } satisfies ChartConfig;
  const pct = (v: number) => new Intl.NumberFormat(intl(locale), { style: "percent", maximumFractionDigits: 0 }).format(v / 100);
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <BarChart data={data} accessibilityLayer>
        {axes(locale, pct, [0, 100])}
        <Tooltip fmt={(v) => pct(v)} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="productive" stackId="u" fill="var(--color-productive)" stroke="var(--background-color-surface)" strokeWidth={2} maxBarSize={36} />
        <Bar dataKey="idle" stackId="u" fill="var(--color-idle)" stroke="var(--background-color-surface)" strokeWidth={2} maxBarSize={36} />
        <Bar dataKey="down" stackId="u" fill="var(--color-down)" stroke="var(--background-color-surface)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ChartContainer>
  );
}
