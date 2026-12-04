import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/molecules/chart";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";

// Components › Molecules › chart. Doc: docs/design-system/03-components/molecules/chart.md.

const DESCRIPTION = {
  ar: "الإطار الواحد لكل الـ charts (Recharts): بيدّي كل series لونها من tokens الـ chart، وبيرسم الـ tooltip والـ legend بشكل الـ DS. الـ chart نفسه (bars، lines) بيتكتب جواه.",
  en: "The one frame for every chart (Recharts): it gives each series its colour from the chart tokens and draws the tooltip and the legend in the design system's look. The chart itself (bars, lines) goes inside it.",
};
const L = (ar: string, en: string) => ({ ar, en });
const DATA = [
  { week: "W1", fuel: 4200, maintenance: 1800 },
  { week: "W2", fuel: 3900, maintenance: 2600 },
  { week: "W3", fuel: 4600, maintenance: 1200 },
  { week: "W4", fuel: 5100, maintenance: 3100 },
  { week: "W5", fuel: 4800, maintenance: 2200 },
  { week: "W6", fuel: 5300, maintenance: 1900 },
];
const CONFIG = {
  fuel: { label: "Fuel", color: "var(--color-chart-1)" },
  maintenance: { label: "Maintenance", color: "var(--color-chart-2)" },
} satisfies ChartConfig;
const KINDS = ["bar", "line"] as const;

const meta = {
  title: "Components/Molecules/chart",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ChartPage() {
  const { dir } = useStoryEnv();
  const rtl = dir === "rtl";
  const [kind, setKind] = useState<(typeof KINDS)[number]>("bar");
  const [legend, setLegend] = useState(true);
  const common = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="week" tickLine={false} axisLine={false} reversed={rtl} />
      <YAxis tickLine={false} axisLine={false} width={40} orientation={rtl ? "right" : "left"} />
      <ChartTooltip content={<ChartTooltipContent />} />
      {legend && <ChartLegend content={<ChartLegendContent />} />}
    </>
  );
  return (
    <ComponentPage name="chart" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الـ chart", "The chart")} description={L("غيّر النوع. عدّي بالماوس على الأعمدة عشان الـ tooltip.", "Change the kind. Hover the bars for the tooltip.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "kind", kind: "select", options: KINDS, value: kind, onChange: (v) => setKind(v as (typeof KINDS)[number]) },
              { name: "legend", kind: "boolean", value: legend, onChange: setLegend },
            ]}
          />
          <Stage className="min-w-0 flex-1">
            <Specimen caption={kind}>
              <ChartContainer config={CONFIG} className="aspect-auto h-64 w-[36rem] max-w-full">
                {kind === "bar" ? (
                  <BarChart data={DATA} accessibilityLayer>
                    {common}
                    <Bar dataKey="fuel" fill="var(--color-fuel)" radius={4} />
                    <Bar dataKey="maintenance" fill="var(--color-maintenance)" radius={4} />
                  </BarChart>
                ) : (
                  <LineChart data={DATA} accessibilityLayer>
                    {common}
                    <Line dataKey="fuel" type="monotone" stroke="var(--color-fuel)" strokeWidth={2} dot={false} />
                    <Line dataKey="maintenance" type="monotone" stroke="var(--color-maintenance)" strokeWidth={2} dot={false} />
                  </LineChart>
                )}
              </ChartContainer>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Chart_: StoryObj = { name: "chart", render: () => <ChartPage /> };
