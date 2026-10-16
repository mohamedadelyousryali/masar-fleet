import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Truck } from "lucide-react";
import { Mono, Page, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

const { spacing, borderRadius, borderWidth, iconSize, focus } = tokens.dimension;
const maxSpace = Math.max(...spacing.steps.map((s) => s.px ?? 0));

type Group = "spacing" | "border-radius" | "border-width" | "icon-size" | "focus";
type Row = { token: string; alias: string | null; px: number | null; usedFor: string | null };

const ABOUT: Record<Group, { ar: string; en: string }> = {
  spacing: {
    ar: "المسافة بين الحاجات وجوّاها: padding وmargin وgap. الـ class هو رقم الخطوة: ‎--spacing-4‎ = ‎p-4‎. الخطوة × 4 = px. أرقام الـ layout زي ‎h-7‎ و‎w-64‎ شغالة كـ classes بس مش tokens.",
    en: "The space between and inside things: padding, margin, gap. The class is the step: --spacing-4 = p-4. Step × 4 = px. Layout sizes like h-7 and w-64 work as classes but aren't tokens.",
  },

  "border-radius": {
    ar: "الزوايا. الـ class هو ‎rounded-‎ ورقم الخطوة: ‎--border-radius-lg‎ = ‎rounded-lg‎.",
    en: "Corners. The class is rounded- and the step: --border-radius-lg = rounded-lg.",
  },
  "border-width": {
    ar: "سُمك الخطوط: thin وmedium وthick، نفس كلمات الـ CSS. الـ class هو الاسم: ‎border-medium‎ و‎ring-medium‎. ‎border‎ لوحده = thin.",
    en: "Line widths: thin, medium, thick, the words CSS uses. The class is the name: border-medium, ring-medium. Plain border is thin.",
  },

  "icon-size": {
    ar: "عرض وارتفاع الأيقونة: ‎icon-size-md‎. الـ controls بتستخدم ‎--control-icon-size‎ من Responsive بدلها.",
    en: "Width and height of an icon: icon-size-md. Controls use --control-icon-size from Responsive instead.",
  },
  focus: {
    ar: "حلقة الـ focus بالكيبورد. utility واحدة بترسمها: ‎focus-visible:focus-ring‎، ولونها ‎--color-border-focus‎.",
    en: "The keyboard focus ring. One utility draws it: focus-visible:focus-ring, in --color-border-focus.",
  },
};

const cap = (s: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null);

/** Token | Preview | Value | Used for — the same columns as the doc. */
function TokenTable({ rows, preview }: { rows: Row[]; preview: (r: Row) => ReactNode }) {
  const t = useT();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[40rem] text-start text-xs">
        <thead className="bg-neutral-subtle text-tertiary">
          <tr>
            {["Token", t({ ar: "معاينة", en: "Preview" }), "Value", t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
              <th key={c} className="px-3 py-2 text-start font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.token} className="border-t">
              <td className="w-px px-3 py-2.5 whitespace-nowrap">
                <Mono className="font-medium">{r.token}</Mono>
              </td>
              <td className="px-3 py-2.5">{preview(r)}</td>
              <td className="w-px px-3 py-2.5 whitespace-nowrap">
                <Mono className="text-tertiary">
                  {r.alias?.slice(2) ?? "—"}
                  {r.px != null && r.px < 9999 ? ` · ${r.px}px` : ""}
                </Mono>
              </td>
              <td className="px-3 py-2.5 text-tertiary">{cap(r.usedFor) ?? t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DimensionPage({ group }: { group: Group }) {
  const list = { spacing: spacing.steps, "border-radius": borderRadius.steps, "border-width": borderWidth.steps, "icon-size": iconSize.steps, focus: focus.steps }[group] as Row[];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Dimension", en: "Foundations · Tier 2 · Dimension" }}
      title={{ ar: group, en: group }}
      description={ABOUT[group]}
      collection={{ name: "Dimension", modes: ["Value"] }}
      sources={["src/styles/tokens/semantic/dimension.css", "docs/design-system/02-semantic/dimension.md"]}
    >
      <Section n="01" title={{ ar: `${list.length} tokens`, en: `${list.length} tokens` }}>
        {group === "spacing" && (
          <TokenTable rows={list} preview={(r) => <span className="block h-3 rounded-xs bg-brand-subtle ring-thin ring-brand/40 ring-inset" style={{ width: `${((r.px ?? 0) / maxSpace) * 100}%`, minWidth: r.px ? 2 : 0 }} />} />
        )}
        {group === "border-radius" && <TokenTable rows={list} preview={(r) => <span className="block size-10 border-medium border-brand bg-brand-subtle" style={{ borderRadius: `var(${r.token})` }} />} />}
        {group === "border-width" && (
          <TokenTable rows={list} preview={(r) => <span className="block h-8 w-24 rounded-md bg-surface" style={{ borderWidth: `var(${r.token})`, borderStyle: "solid", borderColor: "var(--color-border-strong)" }} />} />
        )}
        {group === "icon-size" && (
          <TokenTable
            rows={list}
            preview={(r) => (
              <span className="inline-flex items-center gap-2">
                <Truck style={{ width: `var(${r.token})`, height: `var(${r.token})` }} className="icon-default" />
                <Mono className="text-tertiary">{r.token.slice(2)}</Mono>
              </span>
            )}
          />
        )}
        {group === "focus" && (
          <>
            <TokenTable rows={list} preview={() => <span className="inline-flex h-8 items-center rounded-lg border border-default bg-surface px-3 text-sm focus-ring">Button</span>} />
            <p className="mt-3 text-xs text-tertiary">
              <Mono>focus-visible:focus-ring</Mono> · <Mono>focus-visible:focus-ring-inset</Mono>
            </p>
          </>
        )}
      </Section>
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
export const BorderRadius: StoryObj = { name: "border-radius", render: () => <DimensionPage group="border-radius" /> };
export const BorderWidth: StoryObj = { name: "border-width", render: () => <DimensionPage group="border-width" /> };
export const IconSize: StoryObj = { name: "icon-size", render: () => <DimensionPage group="icon-size" /> };
export const Focus: StoryObj = { name: "focus", render: () => <DimensionPage group="focus" /> };
