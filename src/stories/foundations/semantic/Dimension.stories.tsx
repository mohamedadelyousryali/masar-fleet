import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { tokens } from "../tokens";

const { spacing, radius } = tokens.dimension;
const figma = (alias: string | null) => (alias ? alias.replace("--number-", "number/") : "—");
const maxSpace = Math.max(...spacing.steps.map((s) => s.px));

type Group = "spacing" | "radius";

const ABOUT: Record<Group, { ar: string; en: string }> = {
  spacing: {
    ar: "المسافات والأحجام (p وgap وw وh). كل خطوة alias لرقم: spacing/4 ← number/16. الخطوة × 4 = px.",
    en: "Padding, gap and sizes (p, gap, w, h). Each step aliases a number: spacing/4 → number/16. Step × 4 = px.",
  },
  radius: {
    ar: "الزوايا. كل خطوة alias لرقم من السلّم، من غير ضرب.",
    en: "Corners. Each step aliases a number from the scale. No multiplication.",
  },
};

function DimensionPage({ group }: { group: Group }) {
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Dimension", en: "Foundations · Tier 2 · Dimension" }}
      title={{ ar: group, en: group }}
      description={ABOUT[group]}
      collection={{ name: "Dimension", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/number.css", "src/styles/tokens/semantic/dimension.css"]}
    >
      {group === "spacing" && (
        <Section n="01" title={{ ar: `${spacing.steps.length} tokens`, en: `${spacing.steps.length} tokens` }}>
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
      )}

      {group === "radius" && (
        <Section n="01" title={{ ar: `${radius.steps.length} tokens`, en: `${radius.steps.length} tokens` }}>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
            {radius.steps.map((r) => (
              <div key={r.token} className="text-center">
                <div className="mx-auto size-20 border-2 border-brand bg-brand-subtle" style={{ borderRadius: `var(${r.token})` }} />
                <Mono className="mt-2 block text-xs font-medium">{r.utility}</Mono>
                <Mono className="block text-2xs text-tertiary">
                  {r.px === 9999 ? "full" : `${r.px}px`} · {figma(r.alias)}
                </Mono>
              </div>
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Dimension",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Story names = the Figma groups = the ### sections in 02-semantic/dimension.md.
export const Spacing: StoryObj = { name: "spacing", render: () => <DimensionPage group="spacing" /> };
export const Radius: StoryObj = { name: "radius", render: () => <DimensionPage group="radius" /> };
