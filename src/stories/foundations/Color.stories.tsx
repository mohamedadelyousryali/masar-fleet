import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { cn } from "@/lib/utils";
import { segmentClass, segmentedClass } from "@/components/ui/segmented";
import { Callout, ContrastBadge, Mono, Page, Panel, Section, TokenName } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens, type ContrastPair, type SemanticToken } from "./tokens";

// Light and Dark are shown from the generated hex values rather than by
// nesting `.dark`: color.css has no light reset selector, so a light panel
// inside a dark page can't be done with classes alone.

const all = tokens.color.groups.flatMap((g) => g.tokens);
const find = (name: string) => all.find((t) => t.name === name);
const BG = { light: find("--background")?.light.hex ?? "#ffffff", dark: find("--background")?.dark.hex ?? "#000000" };
const FG = { light: find("--foreground")?.light.hex ?? "#000000", dark: find("--foreground")?.dark.hex ?? "#ffffff" };

const GROUP_LABEL: Record<string, { ar: string; en: string }> = {
  Surfaces: { ar: "الأسطح", en: "Surfaces" },
  Text: { ar: "النص", en: "Text" },
  "Interaction fills & lines": { ar: "التعبئة والخطوط التفاعلية", en: "Interaction fills & lines" },
  Brand: { ar: "العلامة", en: "Brand" },
  Sidebar: { ar: "الشريط الجانبي", en: "Sidebar" },
  Status: { ar: "الحالة", en: "Status" },
  Charts: { ar: "الرسوم البيانية", en: "Charts" },
  "Map markers": { ar: "علامات الخريطة", en: "Map markers" },
  "Number plate": { ar: "لوحة الأرقام", en: "Number plate" },
};

function ModeChip({ mode, token }: { mode: "light" | "dark"; token: SemanticToken }) {
  const v = token[mode];
  return (
    <div className="flex items-center gap-2.5 rounded-lg p-1.5 pe-3" style={{ background: BG[mode], color: FG[mode] }}>
      <span
        aria-hidden
        className="size-9 shrink-0 rounded-md"
        style={{ background: v.hex ?? "transparent", boxShadow: `inset 0 0 0 1px ${mode === "light" ? "rgb(0 0 0 / 0.08)" : "rgb(255 255 255 / 0.1)"}` }}
      />
      <span className="min-w-0 leading-tight">
        <Mono className="block text-xs font-medium uppercase">{v.hex ?? "—"}</Mono>
        <Mono className="block truncate text-[11px] opacity-65">{v.primitive?.replace("--color-", "") ?? v.value}</Mono>
      </span>
    </div>
  );
}

function SemanticColors() {
  const t = useT();
  const { theme } = useStoryEnv();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢", en: "Foundations · Tier 2" }}
      title={{ ar: "الألوان الدلالية", en: "Color" }}
      description={{
        ar: "الرموز التي تستخدمها المكونات. كل رمز يشير إلى درجة أولية في الوضعين الفاتح والداكن، ويظهر هنا الوضعان جنباً إلى جنب مع العيّنة الحية للوضع الحالي.",
        en: "The tokens components use. Each one points at a primitive step in Light and in Dark; both modes sit side by side, next to a live chip for the current mode.",
      }}
      collection={{ name: "Color", modes: ["Light", "Dark"] }}
      sources={["src/styles/tokens/color.css", "src/app/globals.css"]}
    >
      {tokens.color.groups.map((g, i) => (
        <Section key={g.title} n={String(i + 1).padStart(2, "0")} title={GROUP_LABEL[g.title] ?? { ar: g.title, en: g.title }} description={g.note && g.note !== g.title ? { ar: g.note, en: g.note } : undefined}>
          <Panel>
            <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_3.5rem] gap-4 border-b border-border bg-muted px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
              <span>{t({ ar: "الرمز والأداة", en: "Token · utility" })}</span>
              <span>{t({ ar: "فاتح", en: "Light" })}</span>
              <span>{t({ ar: "داكن", en: "Dark" })}</span>
              <span className="text-center">{t({ ar: "حي", en: "Live" })}</span>
            </div>
            <ul>
              {g.tokens.map((tok) => (
                <li key={tok.name} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-border-subtle px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_3.5rem]">
                  <div className="col-span-2 min-w-0 md:col-span-1">
                    <TokenName name={tok.name} className="text-sm" />
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {tok.utility.length ? (
                        tok.utility.map((u) => (
                          <Mono key={u} className="rounded-sm bg-muted px-1 py-px text-[11px] text-muted-foreground">
                            {u}
                          </Mono>
                        ))
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{t({ ar: "بدون أداة Tailwind", en: "no Tailwind utility" })}</span>
                      )}
                      {!tok.overridesInDark && <span className="text-[11px] text-muted-foreground">· {t({ ar: "يتبع رمزاً آخر في الداكن", en: "follows its alias in Dark" })}</span>}
                    </div>
                  </div>
                  <ModeChip mode="light" token={tok} />
                  <ModeChip mode="dark" token={tok} />
                  <span className="hidden justify-center md:flex" title={`var(${tok.name}) · ${theme}`}>
                    <span className="size-8 rounded-full ring-1 ring-border" style={{ background: `var(${tok.name})` }} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </Section>
      ))}
    </Page>
  );
}

function PairPreview({ pair, mode }: { pair: ContrastPair; mode: "light" | "dark" }) {
  const p = pair[mode];
  const ui = pair.kind !== "text";
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: p.bgHex ?? undefined }}>
      {ui ? (
        <span className="flex items-center gap-2">
          <span className="size-5 rounded-full" style={{ background: p.fgHex ?? undefined }} />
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
  const failing = (p: ContrastPair) => !p.light.pass || !p.dark.pass;
  const pairs = tokens.color.pairs.filter((p) => filter === "all" || failing(p));
  const hard = tokens.color.pairs.filter((p) => failing(p) && !p.advisory);
  return (
    <Page
      kicker={{ ar: "الأسس · التباين", en: "Foundations · Contrast" }}
      title={{ ar: "تباين الألوان", en: "Contrast" }}
      description={{
        ar: "كل زوج نص/خلفية وعنصر واجهة/خلفية محسوب من قيم الرموز وفق WCAG 2.2: ‎4.5:1‎ للنص و‎3:1‎ لعناصر الواجهة.",
        en: "Every text/background and UI/background pair, computed from the token values with WCAG 2.2: 4.5:1 for text, 3:1 for UI parts.",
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
        <Panel>
          <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-border bg-muted px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
            <span>{t({ ar: "الزوج", en: "Pair" })}</span>
            <span>{t({ ar: "فاتح", en: "Light" })}</span>
            <span>{t({ ar: "داكن", en: "Dark" })}</span>
          </div>
          <ul>
            {pairs.map((p) => (
              <li key={`${p.fg}|${p.bg}`} className={cn("grid gap-x-4 gap-y-2 border-b border-border-subtle px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]")}>
                <div className="min-w-0 text-sm">
                  <div className="flex flex-wrap items-center gap-x-1.5">
                    <TokenName name={p.fg} />
                    <span className="text-muted-foreground">{t({ ar: "على", en: "on" })}</span>
                    <TokenName name={p.bg} />
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {p.kind === "text" ? t({ ar: "نص", en: "Text" }) : t({ ar: "عنصر واجهة", en: "UI part" })} · <Mono>{p.min}:1</Mono> · {p.why}
                  </div>
                </div>
                <PairPreview pair={p} mode="light" />
                <PairPreview pair={p} mode="dark" />
              </li>
            ))}
          </ul>
        </Panel>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Color",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const SemanticTokens: StoryObj = { name: "Semantic tokens", render: () => <SemanticColors /> };
export const ContrastPairs: StoryObj = { name: "Contrast", render: () => <Contrast /> };
