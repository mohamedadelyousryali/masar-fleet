import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Callout, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "./tokens";

const { spacing, radius, shadow } = tokens.dimension;
const maxSpace = Math.max(...spacing.steps.map((s) => s.px));

function DimensionPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · الأبعاد", en: "Foundations · Dimension" }}
      title={{ ar: "الأبعاد", en: "Dimension" }}
      description={{
        ar: "المسافات على شبكة ‎4px‎ من Tailwind، والزوايا مشتقة من ‎--radius‎ الواحد، والظلال افتراضيات Tailwind.",
        en: "Spacing sits on Tailwind’s 4px grid, radii derive from a single --radius, and shadows are Tailwind defaults.",
      }}
      collection={{ name: "Dimension", modes: ["Value"] }}
      sources={["src/app/globals.css", "node_modules/tailwindcss/theme.css"]}
    >
      <Section n="01" title={{ ar: "المسافات", en: "Spacing" }} description={{ ar: `الوحدة ‎${spacing.token} = ${spacing.px}px‎؛ الخطوة n تساوي n × ${spacing.px}px.`, en: `Unit ${spacing.token} = ${spacing.px}px; step n is n × ${spacing.px}px.` }}>
        <Panel className="p-4">
          <ul className="space-y-1.5">
            {spacing.steps.map((s) => (
              <li key={s.step} className="grid grid-cols-[4rem_3.5rem_1fr] items-center gap-3 text-xs">
                <Mono className="font-medium">{s.utility}</Mono>
                <Mono className="text-muted-foreground">{s.px}px</Mono>
                <span className="h-3 rounded-sm bg-brand-subtle ring-1 ring-primary/40 ring-inset" style={{ width: `${(s.px / maxSpace) * 100}%` }} />
              </li>
            ))}
          </ul>
        </Panel>
      </Section>

      <Section n="02" title={{ ar: "الزوايا", en: "Radius" }} description={{ ar: `الأساس ‎${radius.base.token} = ${radius.base.px}px‎. كل خطوة مضاعف له.`, en: `Base ${radius.base.token} = ${radius.base.px}px. Every step is a multiple of it.` }}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {radius.steps.map((r) => (
            <div key={r.token} className="text-center">
              <div className="mx-auto size-20 border-2 border-primary bg-brand-subtle" style={{ borderRadius: `var(${r.token})` }} />
              <Mono className="mt-2 block text-xs font-medium">{r.utility}</Mono>
              <Mono className="block text-[11px] text-muted-foreground">{r.px}px</Mono>
            </div>
          ))}
        </div>
      </Section>

      <Section n="03" title={{ ar: "الظلال", en: "Shadows" }}>
        {shadow.source === "tailwind-default" && (
          <div className="mb-5">
            <Callout tone="warning" title={t({ ar: "لا توجد رموز ارتفاع لمسار بعد", en: "No Masar elevation tokens yet" })}>
              {t({
                ar: "هذه ظلال Tailwind الافتراضية كما تُولّدها الأدوات. مجموعة Elevation في Figma معلّقة حتى تُعرَّف رموز خاصة.",
                en: "These are Tailwind’s default shadows, as the utilities ship them. An Elevation collection in Figma waits until Masar defines its own.",
              })}
            </Callout>
          </div>
        )}
        <div className="grid grid-cols-2 gap-6 rounded-xl bg-muted p-6 sm:grid-cols-3 lg:grid-cols-4">
          {shadow.steps.map((s) => (
            <div key={s.token} className="flex flex-col items-center gap-2">
              <div className="h-20 w-full rounded-xl bg-card" style={{ boxShadow: `var(${s.token})` }} />
              <Mono className="text-xs font-medium">{s.utility}</Mono>
            </div>
          ))}
        </div>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Dimension",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const SpacingRadiusShadow: StoryObj = { name: "Spacing, radius, shadow", render: () => <DimensionPage /> };
