import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState, type ReactNode } from "react";
import { segmentClass, segmentedClass } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { Callout, Mono, Page, Panel, Section } from "@/stories/kit/docs";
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
const WEIGHT_VALUE: Record<string, number> = { normal: 400, medium: 500, semibold: 600, bold: 700 };
const USED_FOR: Record<string, { ar: string; en: string }> = {
  display: { ar: "الأرقام الكبيرة وسطور الـ hero", en: "Big numbers and hero lines" },
  heading: { ar: "عنوان الصفحة", en: "The page title" },
  title: { ar: "عنوان قسم أو dialog", en: "A section or dialog title" },
  subtitle: { ar: "عنوان كارت أو panel، قيمة KPI", en: "A card or panel title, a KPI value" },
  "body-large": { ar: "نص محتاج مساحة: عناوين الكروت، تطبيق السائق", en: "Reading text that needs room: card titles, driver app" },
  body: { ar: "الافتراضي: الفقرات، خلايا الجداول، الحقول", en: "The default: paragraphs, table cells, form fields" },
  "body-strong": { ar: "نص لازم يبان: الأسماء، الأزرار، عناصر القوايم", en: "Body text that stands out: names, buttons, menu items" },
  label: { ar: "labels، badges، رؤوس الجداول، tabs", en: "Labels, badges, table heads, tabs" },
  caption: { ar: "التلميحات، الأوقات، التفاصيل الثانوية", en: "Hints, timestamps, secondary details" },
};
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
const PARAGRAPH = {
  ar: "تتبّع مسار كل مركبة لحظة بلحظة، وراقب استهلاك الوقود ومواعيد الصيانة من لوحة واحدة.",
  en: "Follow every vehicle as it moves, and keep fuel use and service dates on a single board.",
};

const scripts = tokens.typography.scripts;
const main = scripts.filter((s) => s.lang === "ar" || s.lang === "en");

type Group = "text" | "family" | "weight";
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
          <span lang="en" dir="ltr" className={cn("block rounded-md border px-1.5 font-mono text-caption whitespace-nowrap", KIND_CLASS[kind], lit && "shadow-md")}>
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
      <TypeFrame lang={lang} show={show} />
    </div>
  );
}

function RunningText() {
  return (
    <div className="grid gap-4 tablet:grid-cols-2">
      {main.map((s) => (
        <Panel key={s.lang} className="p-5">
          <p lang={s.lang} dir={s.dir} className="text-subtitle">
            {SAMPLE[s.lang as "ar" | "en"]}
          </p>
          <p lang={s.lang} dir={s.dir} className="mt-2 text-body text-secondary">
            {PARAGRAPH[s.lang as "ar" | "en"]}
          </p>
          <p dir="ltr" className="mt-3 font-mono text-body text-tertiary tabular-nums">
            ABC-1234 · 0123456789 · 12:45
          </p>
        </Panel>
      ))}
    </div>
  );
}

/** Per-script values for one group: the Typography modes, one row per script. */
function Modes({ group }: { group: Group }) {
  const t = useT();
  return (
    <Panel>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-subtle text-xs text-tertiary">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{t({ ar: "الوضع", en: "Mode" })}</th>
              <th className="px-3 py-2 text-start font-medium">{group === "family" ? "--font-script" : group === "weight" ? t({ ar: "الأوزان", en: "Weights" }) : t({ ar: "ارتفاع السطر", en: "Line height" })}</th>
            </tr>
          </thead>
          <tbody>
            {scripts.map((s) => {
              const lh = s.sizes.filter((z) => z.overridden);
              return (
                <tr key={s.lang} className="border-t border-subtle align-top">
                  <td className="px-3 py-2">
                    <span className="font-medium">{s.mode}</span> <Mono className="text-tertiary">{s.lang}</Mono>
                  </td>
                  <td className="px-3 py-2 text-secondary">
                    {group === "family" ? (
                      <Mono>{s.fontScript}</Mono>
                    ) : group === "weight" ? (
                      <Mono>{s.weights.map((w) => `${w.name} ${w.value}${w.overridden ? "*" : ""}`).join(" · ")}</Mono>
                    ) : lh.length ? (
                      <Mono>{lh.map((z) => `${z.step} ${z.lineHeightPx}px`).join(" · ")}</Mono>
                    ) : (
                      <span className="text-tertiary">{t({ ar: "الافتراضي", en: "default" })}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {group === "weight" && (
        <p className="px-3 pb-2 text-xs text-tertiary">
          {t({
            ar: "* قيمة معدّلة لهذه اللغة.",
            en: "* overridden for this language.",
          })}
        </p>
      )}
    </Panel>
  );
}

const ABOUT: Record<Group, { ar: string; en: string }> = {
  text: {
    ar: "الـ text styles: كل class بيحدد الحجم وارتفاع السطر والوزن مرة واحدة، زي text style في Figma. نفس المقاس لكل الكتابات، والأوردو بس بتطوّل السطر.",
    en: "The text styles: one class sets the size, line height and weight together, like a Figma text style. One size for every script; only Urdu makes the lines taller.",
  },
  family: {
    ar: "خط IBM Plex Sans Arabic للعربية واللاتينية، وGeist Mono للأرقام والرموز. كل كتابة تانية ليها خطها في ‎--font-script‎.",
    en: "IBM Plex Sans Arabic carries Arabic and Latin; Geist Mono carries codes and figures. Every other script has its own family.",
  },
  weight: {
    ar: "الأوزان. الكتابة اللي مالهاش وزن بتاخد أقرب وزن عندها.",
    en: "Weights. A script without a weight falls back to the nearest one it has.",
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
      collection={{ name: "Typography", modes: scripts.map((s) => s.mode) }}
      sources={["src/styles/tokens/semantic/typography.css", "src/app/globals.css"]}
    >
      {group === "text" && (
        <>
          <Section
            n="01"
            title={{ ar: "على صفحة", en: "On a page" }}
            description={{
              ar: "صفحة من مسار، وكل نص عليه اسم الـ style بتاعه، والحجم / ارتفاع السطر، والوزن. عدّي على style في الجدول اللي جنب الصفحة يتعلّم عليه.",
              en: "A Masar page with every text labelled by its style, size / line height and weight. Hover a style in the list to find it on the page.",
            }}
          >
            <FrameExplorer />
          </Section>

          <Section
            n="02"
            title={{ ar: "الـ styles", en: "The styles" }}
            count={styles.length}
            description={{
              ar: "كل style بالعربي واللاتيني. الوزن: ٤٠٠ للقراية، ٥٠٠ للتأكيد والـ labels، ٦٠٠ للعناوين، ٧٠٠ للـ display بس. أصغر نص ١٢px.",
              en: "Each style in Arabic and Latin. Weight: 400 for reading, 500 for emphasis and labels, 600 for headings, 700 for display only. 12px is the smallest text.",
            }}
          >
            <Panel>
              <ul>
                {styles.map((st) => {
                  const sp = specOf(st.name);
                  return (
                    <li key={st.name} className="grid gap-3 border-b border-subtle px-4 py-4 last:border-b-0 laptop:grid-cols-[14rem_minmax(0,1fr)_minmax(0,1fr)] laptop:items-baseline">
                      <div>
                        <span className={cn("rounded-md border px-1.5 font-mono text-caption", KIND_CLASS[KIND[st.name]])}>{st.utility}</span>
                        <p className="mt-1 text-caption text-tertiary">
                          <Mono>
                            {st.figma} · {sp.px}/{sp.line} · {sp.weightValue}
                          </Mono>
                        </p>
                        <p className="text-caption text-tertiary">{t(USED_FOR[st.name])}</p>
                      </div>
                      {main.map((s) => (
                        <p key={s.lang} lang={s.lang} dir={s.dir} className={cn(STYLE_CLASS[st.name], "truncate")}>
                          {(st.name === "display" ? SHORT : SAMPLE)[s.lang as Lang]}
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </Section>

          <Section
            n="03"
            title={{ ar: "نص متصل", en: "Running text" }}
            description={{
              ar: "‎text-subtitle‎ فوق ‎text-body‎، والأرقام بـ ‎font-mono‎.",
              en: "text-subtitle over text-body, with figures in font-mono.",
            }}
          >
            <RunningText />
          </Section>
          <Section n="04" title={{ ar: "حسب اللغة", en: "Per script" }}>
            <Modes group="text" />
          </Section>
        </>
      )}

      {group === "weight" && (
        <>
          <Section n="01" title={{ ar: "الأوزان", en: "Weights" }}>
            <div className="grid gap-4 tablet:grid-cols-2 laptop:grid-cols-4">
              {main[0].weights.map((w) => (
                <Panel key={w.name} className="p-4">
                  <div className="flex items-baseline justify-between text-xs text-tertiary">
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

          <Section n="02" title={{ ar: "حسب اللغة", en: "Per script" }}>
            <Modes group="weight" />
          </Section>
        </>
      )}

      {group === "family" && (
        <>
          <Section n="01" title={{ ar: "العائلات", en: "Families" }}>
            <Panel className="p-4">
              <dl className="space-y-2 text-xs">
                {Object.entries(tokens.typography.family).map(([k, f]) => (
                  <div key={k}>
                    <dt>
                      <Mono className="font-medium">{f.token}</Mono>
                    </dt>
                    <dd className="text-tertiary">
                      <Mono>{f.value}</Mono>
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <div className="mt-4">
              <Callout
                title={t({
                  ar: "الحروف العربية لا تُتبَّع",
                  en: "Arabic is never tracked",
                })}
              >
                {t({
                  ar: "التتبع يكسر وصل الحروف العربية؛ استخدم ‎tracking-*‎ للنص اللاتيني فقط.",
                  en: "Letter-spacing breaks Arabic joins; keep tracking-* to Latin text.",
                })}
              </Callout>
            </div>
          </Section>
          <Section n="02" title={{ ar: "حسب اللغة", en: "Per script" }}>
            <Modes group="family" />
          </Section>
        </>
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
export const Text: StoryObj = {
  name: "text",
  render: () => <TypographyPage group="text" />,
};
export const Family: StoryObj = {
  name: "family",
  render: () => <TypographyPage group="family" />,
};
export const Weight: StoryObj = {
  name: "weight",
  render: () => <TypographyPage group="weight" />,
};
