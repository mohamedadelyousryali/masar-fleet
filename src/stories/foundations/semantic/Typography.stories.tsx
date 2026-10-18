import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState, type ReactNode } from "react";
import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { cn } from "@/lib/utils";
import { Callout, Mono, Page, Panel, Section, tokensTitle, UsedFor, TABLE_HEAD } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// Literal class names so Tailwind's scanner sees every one of them.
const STYLE_CLASS: Record<string, string> = {
  display: "text-display",
  heading: "text-heading",
  "title": "text-title",
  subtitle: "text-subtitle",
  "body-large": "text-body-large",
  body: "text-body",
  "body-strong": "text-body-strong",
  label: "text-label",
  caption: "text-caption",
};
const WEIGHT_CLASS: Record<string, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};
const WEIGHT_VALUE = Object.fromEntries(tokens.typography.weights.map((w) => [w.name, w.value])) as Record<string, number>;
const styles = tokens.typography.styles;
const sizeOf = (step: string) => tokens.typography.sizes.find((z) => z.step === step)!;
const specOf = (name: string) => {
  const s = styles.find((x) => x.name === name)!;
  const z = sizeOf(s.size);
  return { ...s, px: z.sizePx, line: z.lineHeightPx, weightValue: WEIGHT_VALUE[s.weight] };
};
// Three families of styles, one tag color each in the frame.
const KIND: Record<string, "big" | "body" | "small"> = {
  display: "big", heading: "big", title: "big", subtitle: "big",
  "body-large": "body", body: "body", "body-strong": "body",
  label: "small", caption: "small",
};
const KIND_CLASS = {
  big: "border-brand bg-brand-subtle text-brand",
  body: "border-success bg-success-subtle text-success",
  small: "border-warning bg-warning-subtle text-warning",
};
const KIND_LINE = {
  big: "var(--color-border-brand)",
  body: "var(--color-border-success)",
  small: "var(--color-border-warning)",
};
const KIND_LABEL = {
  big: { ar: "عناوين", en: "Headings" },
  body: { ar: "نص", en: "Body" },
  small: { ar: "صغير", en: "Small" },
};

const SAMPLE = {
  ar: "شاحنة ٤٢ وصلت إلى مستودع الدمام",
  en: "Truck 42 arrived at the Dammam depot",
};
// Display gets a short sample so the whole line stays visible.
const SHORT = { ar: "مسار الأسطول", en: "Fleet route" };

const modes = tokens.typography.modes;
const semantic = tokens.typography.semantic;

type Group = "text-styles" | "font-size" | "line-height" | "font-weight" | "letter-spacing";
type Lang = "ar" | "en";

/* ── The frame: a Masar page with every text labelled by its style ───────── */

// Words on the sample page, per language.
const PAGE = {
  ar: {
    crumb: "الأسطول / المركبات", user: "منى السيد", heading: "المركبات", sub: "١٢٨ مركبة · آخر تحديث من ٣ دقايق", add: "إضافة مركبة",
    kpis: [["مركبات شغالة", "٩٦", "+٤ عن امبارح"], ["في الصيانة", "١٢", "٣ النهارده"], ["متوسط الوقود", "٢٨٫٤", "لتر / ١٠٠ كم"]],
    section: "الصيانة الجاية", card: "شاحنة ٤٢ · ABC-1234", note: "الزيت والفلاتر بيتغيروا كل ١٠٬٠٠٠ كم. المركبة دي فاضلها ٤٢٠ كم.",
    head: ["المركبة", "السائق", "الموعد", "الحالة"], row: ["شاحنة ٤٢", "أحمد علي", "الأحد ٩:٣٠ ص", "قريب"],
  },
  en: {
    crumb: "Fleet / Vehicles", user: "Mona Elsayed", heading: "Vehicles", sub: "128 vehicles · updated 3 min ago", add: "Add vehicle",
    kpis: [["Active vehicles", "96", "+4 since yesterday"], ["In service", "12", "3 today"], ["Average fuel", "28.4", "L / 100 km"]],
    section: "Upcoming service", card: "Truck 42 · ABC-1234", note: "Oil and filters change every 10,000 km. This vehicle has 420 km left.",
    head: ["Vehicle", "Driver", "Due", "Status"], row: ["Truck 42", "Ahmed Ali", "Sun 9:30 AM", "Soon"],
  },
};

/** One piece of text on the frame: the text in its style, and (when labels are on) a tag with the style name, size / line and weight. */
function Spec({ name, show, active, onHover, below, end, as: Tag = "span", className, children }: { name: string; show: boolean; below?: boolean; end?: boolean; active: string | null; onHover: (n: string | null) => void; as?: "span" | "p" | "h2" | "h3" | "th" | "td"; className?: string; children: ReactNode }) {
  const sp = specOf(name);
  const kind = KIND[name];
  const lit = active === name;
  return (
    <Tag className={cn("relative", className)} onMouseEnter={() => onHover(name)} onMouseLeave={() => onHover(null)}>
      <span className={STYLE_CLASS[name]} style={show ? { outline: `${lit ? 2 : 1}px dashed ${KIND_LINE[kind]}`, outlineOffset: 2, borderRadius: 2 } : undefined}>
        {children}
      </span>
      {show && (
        // The outer span takes the page's side (start), the tag itself reads left to right.
        <span className={cn("pointer-events-none absolute z-10", end ? "end-0" : "start-0", below ? "top-full mt-2" : "-top-2 -translate-y-full", lit && "z-20")}>
          <span lang="en" dir="ltr" className={cn("block rounded-md border px-1.5 font-mono text-caption whitespace-nowrap", KIND_CLASS[kind], lit && "shadow-raised")}>
            {name} <span className="opacity-80">{sp.px}/{sp.line} · {sp.weightValue}</span>
          </span>
        </span>
      )}
    </Tag>
  );
}

function TypeFrame({ lang, show }: { lang: Lang; show: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const w = PAGE[lang];
  const p = { show, active, onHover: setActive };
  // Room above each text for its tag, only while the tags are shown.
  const r = (on: string, off: string) => (show ? on : off);
  return (
    <div className="grid gap-4 desktop:grid-cols-[minmax(0,1fr)_16rem]">
      <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="overflow-hidden rounded-xl border-medium border-strong bg-page">
        {/* top bar */}
        <div className={cn("flex items-center justify-between gap-4 border-b bg-surface px-6 pb-3", r("pt-10", "pt-3"))}>
          <Spec name="caption" {...p} className="text-tertiary">{w.crumb}</Spec>
          <Spec name="body-strong" end {...p}>{w.user}</Spec>
        </div>
        <div className={cn("p-6", r("space-y-10 pt-12", "space-y-6"))}>
          {/* page header */}
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className={r("space-y-8", "space-y-1")}>
              <Spec name="heading" as="h2" {...p} className="block">{w.heading}</Spec>
              <Spec name="caption" as="p" {...p} className="text-tertiary">{w.sub}</Spec>
            </div>
            <span className="rounded-lg bg-brand-solid px-3 py-2 text-on-brand">
              <Spec name="body-strong" end {...p}>{w.add}</Spec>
            </span>
          </div>
          {/* KPI cards */}
          <div className="grid gap-4 tablet:grid-cols-3">
            {w.kpis.map(([label, value, hint], i) => (
              <div key={label} className={cn("rounded-xl border bg-surface p-4", r("space-y-8 pt-10", "space-y-2"))}>
                <Spec name="label" as="p" {...p} show={show && i === 0} className="text-secondary">{label}</Spec>
                <Spec name="display" as="p" {...p} show={show && i === 0} className="tabular-nums">{value}</Spec>
                <Spec name="caption" as="p" {...p} show={show && i === 0} className="text-tertiary">{hint}</Spec>
              </div>
            ))}
          </div>
          {/* section with a card and a table */}
          <div className={r("space-y-8", "space-y-3")}>
            <Spec name="title" as="h3" {...p} className="block">{w.section}</Spec>
            <div className={cn("rounded-xl border bg-surface p-4", r("space-y-8 pt-10", "space-y-2"))}>
              <Spec name="subtitle" as="p" {...p}>{w.card}</Spec>
              <Spec name="body-large" as="p" {...p} className="text-secondary">{w.note}</Spec>
              <table className={cn("w-full", r("mt-4 mb-8", ""))}>
                <thead>
                  <tr className="border-b">
                    {w.head.map((h, i) => (
                      <Spec key={h} name="label" as="th" {...p} show={show && i === 0} className={cn("px-2 pb-2 text-start text-tertiary", r("pt-10", "pt-2"))}>{h}</Spec>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <Spec name="body" as="td" {...p} below className="px-2 py-2">{w.row[0]}</Spec>
                    <Spec name="body-strong" as="td" {...p} show={false} className="px-2 py-2">{w.row[1]}</Spec>
                    <Spec name="caption" as="td" {...p} show={false} className="px-2 py-2 text-tertiary">{w.row[2]}</Spec>
                    <td className="px-2 py-2">
                      <span className="rounded-full bg-warning-subtle px-2 py-0.5 text-warning">
                        <Spec name="label" {...p} show={false}>{w.row[3]}</Spec>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      {/* legend: hover a row to find the style on the page */}
      <Legend active={active} onHover={setActive} />
    </div>
  );
}

function Legend({ active, onHover }: { active: string | null; onHover: (n: string | null) => void }) {
  const t = useT();
  return (
    <Panel className="self-start">
      {(["big", "body", "small"] as const).map((k) => (
        <div key={k} className="border-b border-subtle last:border-b-0">
          <p className="px-3 pt-3 pb-1 text-label text-tertiary">{t(KIND_LABEL[k])}</p>
          <ul className="pb-2">
            {styles.filter((s) => KIND[s.name] === k).map((s) => {
              const sp = specOf(s.name);
              return (
                <li key={s.name} onMouseEnter={() => onHover(s.name)} onMouseLeave={() => onHover(null)} className={cn("flex items-baseline justify-between gap-3 px-3 py-1", active === s.name && "bg-surface-hover")}>
                  <span className={cn("rounded-md border px-1.5 font-mono text-caption", KIND_CLASS[k])}>{s.name}</span>
                  <Mono className="text-tertiary">{sp.px}/{sp.line} · {sp.weightValue}</Mono>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Panel>
  );
}

function FrameExplorer() {
  const t = useT();
  const { locale } = useStoryEnv();
  const [lang, setLang] = useState<Lang>(locale);
  const [show, setShow] = useState(true);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
        <div className={segmentedClass} role="group" aria-label="Language">
          {(["ar", "en"] as const).map((l) => (
            <button key={l} type="button" className={segmentClass(lang === l)} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === "ar" ? "العربية" : "English"}
            </button>
          ))}
        </div>
        <div className={segmentedClass} role="group" aria-label="Labels">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" className={segmentClass(show === v)} aria-pressed={show === v} onClick={() => setShow(v)}>
              {v ? t({ ar: "بالتسميات", en: "With labels" }) : t({ ar: "من غير", en: "Clean" })}
            </button>
          ))}
        </div>
      </div>
      {/* On a phone the labelled page scrolls inside its own box, so the tags don't pile up. */}
      <div className="overflow-x-auto">
        <div className="min-w-[44rem]">
          <TypeFrame lang={lang} show={show} />
        </div>
      </div>
    </div>
  );
}

/** The 9 styles. The switch changes the language of the examples only. */
function StyleList() {
  const { locale } = useStoryEnv();
  const [lang, setLang] = useState<Lang>(locale);
  return (
    <div>
      <div className="mb-4 flex justify-center">
        <div className={segmentedClass} role="group" aria-label="Language">
          {(["ar", "en"] as const).map((l) => (
            <button key={l} type="button" className={segmentClass(lang === l)} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === "ar" ? "العربية" : "English"}
            </button>
          ))}
        </div>
      </div>
      <Panel>
        <ul>
          {styles.map((st) => {
            const sp = specOf(st.name);
            return (
              <li key={st.name} className="grid gap-3 border-b border-subtle px-4 py-4 last:border-b-0 laptop:grid-cols-[14rem_minmax(0,1fr)] laptop:items-baseline">
                <div>
                  <span dir="ltr" className={cn("inline-block rounded-md border px-1.5 font-mono text-caption", KIND_CLASS[KIND[st.name]])}>
                    {st.token}
                  </span>
                  <p className="mt-1 text-caption text-tertiary">
                    <Mono>
                      {sp.px} / {sp.line} · {sp.weightValue}
                    </Mono>
                  </p>
                </div>
                <p lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={cn(STYLE_CLASS[st.name], "truncate")}>
                  {(st.name === "display" ? SHORT : SAMPLE)[lang]}
                </p>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

/** One semantic group: a token per style, each mode pointing it at a primitive.
 *  When both modes point at the same primitive, they share one column. */
function ModeTable({ group }: { group: Exclude<Group, "text-styles"> }) {
  const t = useT();
  const rows = semantic.find((g) => g.group === group)!.tokens;
  const same = (r: (typeof rows)[number]) => r.modes.every((m) => m.alias === r.modes[0].alias);
  const split = rows.some((r) => !same(r));
  const Cell = ({ m, span }: { m: (typeof rows)[number]["modes"][number]; span?: number }) => (
    <td colSpan={span} className={cn("px-3 py-2", span && "text-center")}>
      <Mono className="block whitespace-nowrap text-secondary">→ {m.alias}</Mono>
      <Mono className="block text-caption text-tertiary">{m.value}</Mono>
    </td>
  );
  return (
    <Panel>
      <div className="overflow-x-auto">
        <table className="w-full text-body">
          <thead className={TABLE_HEAD}>
            <tr>
              <th className="px-3 py-2 text-start">Token</th>
              {split ? (
                modes.map((m) => (
                  <th key={m.lang} className="px-3 py-2 text-start">
                    {m.mode}
                  </th>
                ))
              ) : (
                <th className="px-3 py-2 text-start">{modes.map((m) => m.mode).join(" · ")}</th>
              )}
              <th className="px-3 py-2 text-start">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.token} className="border-t border-subtle align-top">
                <td className="px-3 py-2 whitespace-nowrap">
                  <Mono>{r.token}</Mono>
                </td>
                {same(r) ? <Cell m={r.modes[0]} span={split ? modes.length : undefined} /> : r.modes.map((m) => <Cell key={m.lang} m={m} />)}
                <td className="px-3 py-2 text-secondary">
                  <UsedFor text={styles.find((st) => st.name === r.style)?.usedFor} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

const ABOUT: Record<Group, { ar: string; en: string }> = {
  "text-styles": {
    ar: "الـ text styles: كل class بيحدد الـ font-size والـ line-height والـ font-weight والـ letter-spacing مرة واحدة، زي text style في Figma. كل style بيقرا الـ semantic tokens اللي باسمه.",
    en: "The text styles: one class sets font-size, line-height, font-weight and letter-spacing together, like a Figma text style. Each reads the semantic tokens of its name.",
  },
  "font-size": {
    ar: "حجم كل style. كل mode بيشاور الـ token على primitive. نفس القيم في اللغتين.",
    en: "Each style's size. Each mode points the token at a primitive. The same in both languages.",
  },
  "line-height": {
    ar: "الـ line-height بتاع كل style. نفس القيم في اللغتين؛ لغة حروفها طويلة هتشاور على primitives تانية.",
    en: "Each style's line-height. The same in both languages; a script with tall letters would point at other primitives.",
  },
  "font-weight": {
    ar: "وزن كل style. نفس القيم في اللغتين.",
    en: "Each style's weight. The same in both languages.",
  },
  "letter-spacing": {
    ar: "الـ letter-spacing بتاع كل style. ده الـ group الوحيد اللي بيتغيّر مع اللغة: العربي بيشاور على `--letter-spacing-normal` (٠).",
    en: "Each style's letter-spacing. The only group that changes with the language: Arabic points at --letter-spacing-normal (0).",
  },
};

function TypographyPage({ group }: { group: Group }) {
  const t = useT();
  return (
    <Page
      kicker={{
        ar: "الأسس · المستوى ٢ · Typography",
        en: "Foundations · Tier 2 · Typography",
      }}
      title={{ ar: group, en: group }}
      description={ABOUT[group]}
      collection={{ name: "Typography", modes: modes.map((m) => m.mode) }}
      sources={["src/styles/tokens/semantic/typography.css", "docs/design-system/02-semantic/typography.md"]}
    >
      {group === "text-styles" ? (
        <>
          <Section
            n="01"
            title={tokensTitle(styles.length, "styles")}
            description={{
              ar: "الـ font-weight: ٤٠٠ للقراية، ٥٠٠ للتأكيد والـ labels، ٦٠٠ للعناوين، ٧٠٠ للـ display بس. أصغر نص ١٢px.",
              en: "font-weight: 400 for reading, 500 for emphasis and labels, 600 for headings, 700 for display only. 12px is the smallest text.",
            }}
          >
            <StyleList />
          </Section>

          <Section
            n="02"
            title={{ ar: "على صفحة", en: "On a page" }}
            description={{
              ar: "صفحة من مسار، وكل نص عليه اسم الـ style بتاعه، والـ font-size / line-height، والـ font-weight. عدّي على style في الـ list اللي جنب الصفحة يتعلّم عليه.",
              en: "A Masar page with every text labelled by its style, font-size / line-height and font-weight. Hover a style in the list to find it on the page.",
            }}
          >
            <FrameExplorer />
          </Section>
        </>
      ) : (
        <Section n="01" title={tokensTitle(styles.length)}>
          <ModeTable group={group} />
        </Section>
      )}

      {group === "font-weight" && (
        <Section n="02" title={{ ar: "على النص", en: "On text" }}>
          <div className="grid gap-4 tablet:grid-cols-2 laptop:grid-cols-4">
            {tokens.typography.weights.map((w) => (
              <Panel key={w.name} className="p-4">
                <div className="flex items-baseline justify-between text-caption text-tertiary">
                  <Mono>{w.token}</Mono>
                  <Mono>{w.value}</Mono>
                </div>
                <p lang="ar" dir="rtl" className={cn("mt-3 text-heading", WEIGHT_CLASS[w.name])}>
                  مسار
                </p>
                <p lang="en" dir="ltr" className={cn("text-heading", WEIGHT_CLASS[w.name])}>
                  Masar
                </p>
              </Panel>
            ))}
          </div>
        </Section>
      )}

      {group === "letter-spacing" && (
        <Section
          n="02"
          title={{ ar: "على النص", en: "On text" }}
          description={{
            ar: "نفس الـ class `text-heading` على اللغتين: الإنجليزي بيتلم شوية، والعربي بيفضل متوصّل.",
            en: "The same text-heading class in both: English sits a little tighter, Arabic stays joined.",
          }}
        >
          <div className="grid gap-4 tablet:grid-cols-2">
            {modes.map((m) => (
              <Panel key={m.lang} className="p-4">
                <div className="flex items-baseline justify-between text-caption text-tertiary">
                  <span>{m.mode}</span>
                  <Mono>
                    --letter-spacing-heading → {semantic.find((g) => g.group === "letter-spacing")!.tokens.find((x) => x.style === "heading")!.modes.find((x) => x.lang === m.lang)!.alias}
                  </Mono>
                </div>
                <p lang={m.lang} dir={m.dir} className="mt-3 text-heading">
                  {SAMPLE[m.lang as Lang]}
                </p>
              </Panel>
            ))}
          </div>
          <div className="mt-4">
            <Callout title={t({ ar: "العربي مايتباعدش", en: "Arabic is never tracked" })}>
              {t({
                ar: "الـ letter-spacing بيفصل الحروف العربية المتوصّلة، فالـ mode العربي بيشاور كل style على `--letter-spacing-normal`.",
                en: "Letter-spacing pulls joined Arabic letters apart, so the Arabic mode points every style at --letter-spacing-normal.",
              })}
            </Callout>
          </div>
        </Section>
      )}
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Typography",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Story names = the Figma groups = the ### sections in 02-semantic/typography.md.
export const TextStyles: StoryObj = {
  name: "text-styles",
  render: () => <TypographyPage group="text-styles" />,
};
export const FontSize: StoryObj = {
  name: "font-size",
  render: () => <TypographyPage group="font-size" />,
};
export const LineHeight: StoryObj = {
  name: "line-height",
  render: () => <TypographyPage group="line-height" />,
};
export const FontWeight: StoryObj = {
  name: "font-weight",
  render: () => <TypographyPage group="font-weight" />,
};
export const LetterSpacing: StoryObj = {
  name: "letter-spacing",
  render: () => <TypographyPage group="letter-spacing" />,
};
