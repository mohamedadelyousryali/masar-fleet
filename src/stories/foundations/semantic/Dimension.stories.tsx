import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Callout, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

const { spacing, radius, shadow } = tokens.dimension;
const figma = (alias: string | null) => (alias ? alias.replace("--number-", "number/") : "—");
const maxSpace = Math.max(...spacing.steps.map((s) => s.px));

function DimensionPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · الأبعاد", en: "Foundations · Dimension" }}
      title={{ ar: "الأبعاد", en: "Dimension" }}
      description={{
        ar: "المسافات والزوايا كلها aliases لسلّم الأرقام (Primitives › Number). أي قيمة مش في السلّم مالهاش class. الظلال لسه افتراضيات Tailwind.",
        en: "Every spacing and radius step aliases the number scale (Primitives › Number). A value outside the scale has no class. Shadows are still Tailwind defaults.",
      }}
      collection={{ name: "Dimension", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/number.css", "src/styles/tokens/semantic/dimension.css"]}
    >
      <Section n="01" title={{ ar: "المسافات", en: "Spacing" }} description={{ ar: "كل خطوة alias لرقم: space/4 ← number/16. الخطوة × 4 = px.", en: "Each step aliases a number: space/4 → number/16. Step × 4 = px." }}>
        <Panel className="p-4">
          <ul className="space-y-1.5">
            {spacing.steps.map((s) => (
              <li key={s.step} className="grid grid-cols-[4rem_6rem_3.5rem_1fr] items-center gap-3 text-xs">
                <Mono className="font-medium">{s.utility}</Mono>
                <Mono className="text-tertiary">→ {figma(s.alias)}</Mono>
                <Mono className="text-tertiary">{s.px}px</Mono>
                <span className="h-3 rounded-sm bg-brand-subtle ring-1 ring-brand/40 ring-inset" style={{ width: `${(s.px / maxSpace) * 100}%` }} />
              </li>
            ))}
          </ul>
        </Panel>
      </Section>

      <Section n="02" title={{ ar: "الزوايا", en: "Radius" }} description={{ ar: "كل خطوة alias لرقم من السلّم، من غير ضرب.", en: "Each step aliases a number from the scale. No multiplication." }}>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
          {radius.steps.map((r) => (
            <div key={r.token} className="text-center">
              <div className="mx-auto size-20 border-2 border-brand bg-brand-subtle" style={{ borderRadius: `var(${r.token})` }} />
              <Mono className="mt-2 block text-xs font-medium">{r.utility}</Mono>
              <Mono className="block text-2xs text-tertiary">{r.px === 9999 ? "full" : `${r.px}px`} · {figma(r.alias)}</Mono>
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
        <div className="grid grid-cols-2 gap-6 rounded-xl bg-neutral-subtle p-6 sm:grid-cols-3 lg:grid-cols-4">
          {shadow.steps.map((s) => (
            <div key={s.token} className="flex flex-col items-center gap-2">
              <div className="h-20 w-full rounded-xl bg-surface" style={{ boxShadow: `var(${s.token})` }} />
              <Mono className="text-xs font-medium">{s.utility}</Mono>
            </div>
          ))}
        </div>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Dimension",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const SpacingRadiusShadow: StoryObj = { name: "Spacing, radius, shadow", render: () => <DimensionPage /> };
