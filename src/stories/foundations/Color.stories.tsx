import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { segmentClass, segmentedClass } from "@/components/ui/segmented";
import { ContrastBadge, Mono, Page, Section, TokenName } from "@/stories/kit/docs";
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
      ar: "ألوان الأيقونات، بالـ utility بتاع مسار icon-*. بيحط color، وأيقونات lucide بترسم بيه (currentColor). محتاجة 3:1 بس.",
      en: "Icon colors, through Masar's icon-* utility. It sets color, which lucide icons draw with (currentColor). They need 3:1, not 4.5:1.",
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
                <TokenName name={tok.name} className="text-sm" />
                <Mono className="mt-0.5 block text-2xs text-tertiary">{tok.utility[0]}</Mono>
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

const SECTIONS: Record<string, { ar: string; en: string }> = {
  "Text on solid fills": { ar: "نص على لون solid", en: "Text on solid fills" },
  "Text on subtle fills": { ar: "نص على لون subtle", en: "Text on subtle fills" },
  "Text on surfaces": { ar: "نص على الأسطح", en: "Text on surfaces" },
  Icons: { ar: "الأيقونات", en: "Icons" },
  "Borders and status dots": { ar: "الحدود ونقط الحالة", en: "Borders and status dots" },
  Charts: { ar: "الرسوم البيانية", en: "Charts" },
  "Component tokens": { ar: "Component tokens", en: "Component tokens" },
};

/** One mode: a small preview of the pair, then the ratio. */
function PairCell({ pair, mode }: { pair: ContrastPair; mode: "light" | "dark" }) {
  const p = pair[mode];
  if (!p) return <span className="text-tertiary">—</span>;
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-8 w-14 shrink-0 place-items-center rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" style={{ background: p.bgHex ?? undefined, color: p.fgHex ?? undefined }}>
        {pair.kind === "text" ? <span className="text-sm font-semibold">Aa</span> : <Truck className="size-4" />}
      </span>
      <ContrastBadge ratio={p.ratio} min={pair.min} advisory={pair.advisory} />
    </div>
  );
}

function Contrast() {
  const t = useT();
  const [filter, setFilter] = useState<"all" | "fail">("all");
  const failing = (p: ContrastPair) => !p.light?.pass || !p.dark?.pass;
  const all = tokens.color.pairs;
  const shown = all.filter((p) => filter === "all" || failing(p));
  const hard = all.filter((p) => failing(p) && !p.advisory).length;
  const advisory = all.filter((p) => failing(p) && p.advisory).length;
  const stats = [
    { label: t({ ar: "الأزواج", en: "Pairs" }), value: all.length, tone: "" },
    { label: t({ ar: "بتعدّي AA", en: "Pass AA" }), value: all.length - hard - advisory, tone: "text-success" },
    { label: t({ ar: "تحت AA", en: "Below AA" }), value: hard, tone: hard ? "text-danger" : "" },
    { label: t({ ar: "إرشادي", en: "Advisory" }), value: advisory, tone: "text-tertiary" },
  ];
  const groups = [...new Set(shown.map((p) => p.group))];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Color", en: "Foundations · Tier 2 · Color" }}
      title={{ ar: "التباين", en: "Contrast" }}
      description={{
        ar: "الـ contrast صفة لزوج ألوان، مش للون لوحده، عشان كده بيتقاس هنا في الـ semantic. كل زوج في الوضعين وفق WCAG 2.2: ‎4.5:1‎ للنص و‎3:1‎ للأيقونات وعناصر الواجهة. «إرشادي» يعني حدود مش بتحمل المعنى لوحدها.",
        en: "Contrast belongs to a pair of colors, not to one color, so it's measured here in the semantic tier. Every pair, in both modes, with WCAG 2.2: 4.5:1 for text, 3:1 for icons and UI parts. “Advisory” means an edge that doesn't carry meaning alone.",
      }}
      collection={{ name: "Color", modes: ["Light", "Dark"] }}
      sources={["src/styles/tokens/color.css", "scripts/tokens-to-json.mjs"]}
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((x) => (
            <div key={x.label} className="min-w-28 rounded-xl border px-4 py-3">
              <dt className="text-xs text-tertiary">{x.label}</dt>
              <dd className={cn("mt-1 text-2xl font-semibold tabular-nums", x.tone)}>{x.value}</dd>
            </div>
          ))}
        </dl>
        <div className={segmentedClass} role="group">
          <button type="button" className={segmentClass(filter === "all")} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            {t({ ar: "الكل", en: "All" })}
          </button>
          <button type="button" className={segmentClass(filter === "fail")} aria-pressed={filter === "fail"} onClick={() => setFilter("fail")}>
            {t({ ar: "اللي مش بيعدّي", en: "Not passing" })}
          </button>
        </div>
      </div>
      {groups.map((g, i) => {
        const rows = shown.filter((p) => p.group === g);
        const min = rows[0]?.min;
        return (
          <Section key={g} n={String(i + 1).padStart(2, "0")} title={SECTIONS[g] ?? { ar: g, en: g }} description={{ ar: `${rows.length} أزواج · الحد الأدنى ${min}:1`, en: `${rows.length} pairs · minimum ${min}:1` }}>
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[48rem] table-fixed text-start text-xs">
                <thead className="bg-neutral-subtle text-tertiary">
                  <tr>
                    <th className="w-[30%] px-3 py-2 text-start font-medium">{t({ ar: "اللون", en: "Foreground" })}</th>
                    <th className="w-[30%] px-3 py-2 text-start font-medium">{t({ ar: "على", en: "On" })}</th>
                    <th className="px-3 py-2 text-start font-medium">{t({ ar: "فاتح", en: "Light" })}</th>
                    <th className="px-3 py-2 text-start font-medium">{t({ ar: "داكن", en: "Dark" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={`${p.fg}|${p.bg}`} className="border-t">
                      <td className="truncate px-3 py-2.5"><Mono className="font-medium">{p.fg}</Mono></td>
                      <td className="truncate px-3 py-2.5"><Mono className="text-secondary">{p.bg}</Mono></td>
                      <td className="px-3 py-2.5"><PairCell pair={p} mode="light" /></td>
                      <td className="px-3 py-2.5"><PairCell pair={p} mode="dark" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        );
      })}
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
