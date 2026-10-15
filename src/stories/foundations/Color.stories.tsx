import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { segmentClass, segmentedClass } from "@/components/ui/segmented";
import { Callout, ContrastBadge, Mono, Page, Section, TokenName } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens, type ContrastPair, type SemanticToken } from "./tokens";

// Light and Dark are shown from the generated hex values rather than by
// nesting `.dark`: color.css has no light reset selector, so a light panel
// inside a dark page can't be done with classes alone.

type Group = "bg" | "text" | "icon" | "border" | "chart";
const all = tokens.color.groups.flatMap((g) => g.tokens as SemanticToken[]);
const find = (name: string) => all.find((t) => t.name === name);
const SURFACE = { light: find("--background-color-surface")?.light.hex ?? "#ffffff", dark: find("--background-color-surface")?.dark.hex ?? "#000000" };
const INK = { light: find("--text-color-default")?.light.hex ?? "#000000", dark: find("--text-color-default")?.dark.hex ?? "#ffffff" };
const step = (v: SemanticToken["light"]) => (v.primitive?.replace("--color-", "") ?? v.value) + (v.alpha != null ? ` · ${Math.round(v.alpha * 100)}%` : "");

const GROUPS: Record<Group, { title: { ar: string; en: string }; what: { ar: string; en: string } }> = {
  bg: {
    title: { ar: "الخلفيات", en: "Background" },
    what: {
      ar: "الأسطح من الأوطى للأعلى: sunken ← page ← surface ← raised. الحالات والبراند ليها solid (اللون كامل) وsubtle (لون خفيف).",
      en: "Surfaces from lowest to highest: sunken → page → surface → raised. Brand and status come as solid (the full color) and subtle (a light tint).",
    },
  },
  text: {
    title: { ar: "النص", en: "Text" },
    what: {
      ar: "ألوان النص. on-<role> هو النص فوق اللون الـ solid بتاع الـ role ده. كل زوج لازم يعدّي 4.5:1.",
      en: "Text colors. on-<role> is text on that role's solid fill. Every pair must pass 4.5:1.",
    },
  },
  icon: {
    title: { ar: "الأيقونات", en: "Icon" },
    what: {
      ar: "الأيقونات بتاخد لونها من currentColor، فالـ class بيبقى text-icon-*. محتاجة 3:1 بس.",
      en: "Icons take their color through currentColor, so the class is text-icon-*. They need 3:1, not 4.5:1.",
    },
  },
  border: {
    title: { ar: "الحدود", en: "Border" },
    what: {
      ar: "الحدود والفواصل وحلقة الـ focus. ring-* وoutline-* وdivide-* بيقروا نفس الـ tokens.",
      en: "Borders, dividers and the focus ring. ring-*, outline-* and divide-* read the same tokens.",
    },
  },
  chart: {
    title: { ar: "الرسوم البيانية", en: "Chart" },
    what: {
      ar: "علامات البيانات بترتيب ثابت. ألوان الحالات مش منها. مش مربوطة بخاصية واحدة: bg-chart-1 وfill-chart-1.",
      en: "Data marks in a fixed order, without the status hues. Not scoped to one property: bg-chart-1, fill-chart-1.",
    },
  },
};

/** One mode's sample: the token used the way its group is used. */
function Sample({ group, token, mode }: { group: Group; token: SemanticToken; mode: "light" | "dark" }) {
  const v = token[mode];
  const color = v.hex ?? "transparent";
  const fill = v.alpha != null ? `color-mix(in oklab, ${color} ${v.alpha * 100}%, transparent)` : color;
  return (
    <div className="flex items-center gap-3 rounded-lg p-1.5 pe-3" style={{ background: SURFACE[mode], color: INK[mode] }}>
      {group === "text" ? (
        <span className="grid size-9 shrink-0 place-items-center text-lg font-semibold" style={{ color }}>
          Aa
        </span>
      ) : group === "icon" ? (
        <span className="grid size-9 shrink-0 place-items-center" style={{ color }}>
          <Truck className="size-5" />
        </span>
      ) : group === "border" ? (
        <span className="size-9 shrink-0 rounded-md" style={{ boxShadow: `inset 0 0 0 2px ${color}` }} />
      ) : (
        <span className="size-9 shrink-0 rounded-md" style={{ background: fill, boxShadow: `inset 0 0 0 1px ${mode === "light" ? "rgb(0 0 0 / 0.08)" : "rgb(255 255 255 / 0.1)"}` }} />
      )}
      <span className="min-w-0 leading-tight">
        <Mono className="block text-xs font-medium uppercase">{v.hex ?? "—"}</Mono>
        <Mono className="block truncate text-2xs opacity-60">{step(v)}</Mono>
      </span>
    </div>
  );
}

function GroupTable({ group, list }: { group: Group; list: SemanticToken[] }) {
  const t = useT();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[44rem] text-start text-xs">
        <thead className="bg-neutral-subtle text-tertiary">
          <tr>
            {["Token", t({ ar: "فاتح", en: "Light" }), t({ ar: "داكن", en: "Dark" }), t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
              <th key={c} className="px-3 py-2 text-start font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((tok) => (
            <tr key={tok.name} className="border-t">
              <td className="w-px px-3 py-3 whitespace-nowrap">
                <Mono className="block text-sm font-medium">{tok.figma}</Mono>
                <span className="mt-0.5 block">
                  <TokenName name={tok.utility[0] ?? tok.name} className="text-2xs text-tertiary" />
                </span>
              </td>
              <td className="w-px px-3 py-3">
                <Sample group={group} token={tok} mode="light" />
              </td>
              <td className="w-px px-3 py-3">
                <Sample group={group} token={tok} mode="dark" />
              </td>
              <td className="px-3 py-3 text-tertiary">{tok.comment ? tok.comment.charAt(0).toUpperCase() + tok.comment.slice(1) : t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupPage({ group }: { group: Group }) {
  const g = tokens.color.groups.find((x) => x.title === group);
  const meta = GROUPS[group];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Color", en: "Foundations · Tier 2 · Color" }}
      title={meta.title}
      description={meta.what}
      collection={{ name: "Color", modes: ["Light", "Dark"] }}
      sources={["src/styles/tokens/color.css", "docs/design-system/02-semantic/color.md"]}
    >
      <Section n="01" title={{ ar: `${g?.tokens.length ?? 0} tokens`, en: `${g?.tokens.length ?? 0} tokens` }}>
        <GroupTable group={group} list={(g?.tokens ?? []) as SemanticToken[]} />
      </Section>
    </Page>
  );
}

function PairPreview({ pair, mode }: { pair: ContrastPair; mode: "light" | "dark" }) {
  const p = pair[mode];
  if (!p) return <span className="text-xs text-tertiary">—</span>;
  const ui = pair.kind !== "text";
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: p.bgHex ?? undefined }}>
      {ui ? (
        <span className="flex items-center gap-2" style={{ color: p.fgHex ?? undefined }}>
          <Truck className="size-5" />
          <span className="h-0.5 w-10 rounded-full" style={{ background: p.fgHex ?? undefined }} />
        </span>
      ) : (
        <span className="text-lg font-semibold" style={{ color: p.fgHex ?? undefined }}>
          Aa · أب
        </span>
      )}
      <ContrastBadge ratio={p.ratio} min={pair.min} advisory={pair.advisory} />
    </div>
  );
}

function Contrast() {
  const t = useT();
  const [filter, setFilter] = useState<"all" | "fail">("all");
  const failing = (p: ContrastPair) => !p.light?.pass || !p.dark?.pass;
  const pairs = tokens.color.pairs.filter((p) => filter === "all" || failing(p));
  const hard = tokens.color.pairs.filter((p) => failing(p) && !p.advisory);
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Color", en: "Foundations · Tier 2 · Color" }}
      title={{ ar: "التباين", en: "Contrast" }}
      description={{
        ar: "الـ contrast صفة لزوج ألوان، مش للون لوحده، عشان كده بيتقاس هنا في الـ semantic. كل زوج محسوب في الوضعين وفق WCAG 2.2: ‎4.5:1‎ للنص و‎3:1‎ للأيقونات وعناصر الواجهة.",
        en: "Contrast belongs to a pair of colors, not to one color, so it's measured here in the semantic tier. Every pair is computed in both modes with WCAG 2.2: 4.5:1 for text, 3:1 for icons and UI parts.",
      }}
      collection={{ name: "Color", modes: ["Light", "Dark"] }}
      sources={["src/styles/tokens/color.css", "scripts/tokens-to-json.mjs"]}
    >
      {hard.length > 0 && (
        <Callout tone="warning" title={t({ ar: `${hard.length} أزواج دون AA`, en: `${hard.length} pairs below AA` })}>
          {t({
            ar: "مدرجة للمتابعة فقط: لا يغيّر Storybook قيم الرموز. الأزواج «الإرشادية» حدود لا تحمل المعنى وحدها، فلا ينطبق عليها شرط ‎1.4.11‎ إلا إن كانت الإشارة الوحيدة.",
            en: "Listed for follow-up only: Storybook never changes token values. “Advisory” pairs are edges that don’t carry meaning alone, so 1.4.11 applies only where the edge is the only cue.",
          })}
        </Callout>
      )}
      <Section
        n="01"
        title={{ ar: "الأزواج", en: "Pairs" }}
        aside={
          <div className={segmentedClass} role="group">
            <button type="button" className={segmentClass(filter === "all")} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              {t({ ar: "الكل", en: "All" })} <Mono>{tokens.color.pairs.length}</Mono>
            </button>
            <button type="button" className={segmentClass(filter === "fail")} aria-pressed={filter === "fail"} onClick={() => setFilter("fail")}>
              {t({ ar: "الإخفاقات", en: "Failures" })} <Mono>{tokens.color.pairs.filter(failing).length}</Mono>
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[44rem] text-start text-xs">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr>
                {[t({ ar: "الزوج", en: "Pair" }), t({ ar: "فاتح", en: "Light" }), t({ ar: "داكن", en: "Dark" })].map((c) => (
                  <th key={c} className="px-3 py-2 text-start font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pairs.map((p) => (
                <tr key={`${p.fg}|${p.bg}`} className={cn("border-t")}>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-x-1.5 text-sm">
                      <Mono className="font-medium">{p.fgFigma}</Mono>
                      <span className="text-tertiary">{t({ ar: "على", en: "on" })}</span>
                      <Mono className="font-medium">{p.bgFigma}</Mono>
                    </div>
                    <div className="mt-0.5 text-tertiary">
                      {p.kind === "text" ? t({ ar: "نص", en: "Text" }) : t({ ar: "أيقونة أو عنصر واجهة", en: "Icon or UI part" })} · <Mono>{p.min}:1</Mono> · {p.why}
                    </div>
                  </td>
                  <td className="w-1/3 px-3 py-3">
                    <PairPreview pair={p} mode="light" />
                  </td>
                  <td className="w-1/3 px-3 py-3">
                    <PairPreview pair={p} mode="dark" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Color",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Background: StoryObj = { render: () => <GroupPage group="bg" /> };
export const Text: StoryObj = { render: () => <GroupPage group="text" /> };
export const Icon: StoryObj = { render: () => <GroupPage group="icon" /> };
export const Border: StoryObj = { render: () => <GroupPage group="border" /> };
export const Chart: StoryObj = { render: () => <GroupPage group="chart" /> };
export const ContrastPairs: StoryObj = { name: "Contrast", render: () => <Contrast /> };
