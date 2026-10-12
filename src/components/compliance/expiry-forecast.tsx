"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { Locale } from "@/i18n/config";

// One bar per week for the next 90 days. Labels come formatted from the server.
export type ForecastWeek = { label: string; title: string; vehicles: number; drivers: number };

// Categorical, not status: these are kinds of documents, not their state.
export function ExpiryForecast({
  data,
  locale,
  labels,
}: {
  data: ForecastWeek[];
  locale: Locale;
  labels: { vehicles: string; drivers: string };
}) {
  const config = {
    vehicles: { label: labels.vehicles, color: "var(--chart-1)" },
    drivers: { label: labels.drivers, color: "var(--chart-2)" },
  } satisfies ChartConfig;
  const rtl = locale === "ar";
  const num = (v: number) => new Intl.NumberFormat(rtl ? "ar-SA" : "en-SA").format(v);
  return (
    <ChartContainer config={config} className="aspect-auto h-52 w-full" data-testid="expiry-forecast">
      <BarChart data={data} accessibilityLayer margin={{ top: 4, left: 4, right: 4 }}>
        <CartesianGrid vertical={false} />
        {/* Time runs right-to-left in Arabic. */}
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} reversed={rtl} interval={1} />
        <YAxis
          orientation={rtl ? "right" : "left"}
          tickLine={false}
          axisLine={false}
          width={28}
          allowDecimals={false}
          tick={rtl ? { direction: "ltr" } : true}
          tickFormatter={num}
        />
        <ChartTooltip
          cursor={{ fillOpacity: 0.5 }}
          content={
            <ChartTooltipContent
              valueFormatter={(v: number) => num(v)}
              labelFormatter={(_, payload) => (payload?.[0]?.payload as ForecastWeek | undefined)?.title ?? ""}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="vehicles" stackId="d" fill="var(--color-vehicles)" stroke="var(--card)" strokeWidth={2} maxBarSize={22} />
        <Bar dataKey="drivers" stackId="d" fill="var(--color-drivers)" stroke="var(--card)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ChartContainer>
  );
}
