import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { cn } from "@/lib/utils";
import { Callout, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// Literal class names so Tailwind's scanner sees every one of them.
const SIZE_CLASS: Record<string, string> = {
  "2xs": "text-2xs",
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "4xl": "text-4xl",
  "5xl": "text-5xl",
  "6xl": "text-6xl",
};
const WEIGHT_CLASS: Record<string, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};
// Role names from docs/design-system/02-semantic/typography.md.
const ROLE: Record<string, { ar: string; en: string }> = {
  xs: { ar: "تسمية توضيحية", en: "Caption" },
  sm: { ar: "النص الأساسي", en: "Body" },
  base: { ar: "نص كبير", en: "Body large" },
  lg: { ar: "تمهيد", en: "Lead" },
  xl: { ar: "عنوان", en: "Title" },
  "2xl": { ar: "عنوان رئيسي", en: "Heading" },
};
const SAMPLE = {
  ar: "شاحنة ٤٢ وصلت إلى مستودع الدمام",
  en: "Truck 42 arrived at the Dammam depot",
};
// Display steps get a short sample so the full glyph run stays visible.
const SHORT = { ar: "مسار الأسطول", en: "Fleet route" };
const DISPLAY = new Set(["4xl", "5xl", "6xl"]);
const PARAGRAPH = {
  ar: "تتبّع مسار كل مركبة لحظة بلحظة، وراقب استهلاك الوقود ومواعيد الصيانة من لوحة واحدة.",
  en: "Follow every vehicle as it moves, and keep fuel use and service dates on a single board.",
};

const scripts = tokens.typography.scripts;
const main = scripts.filter((s) => s.lang === "ar" || s.lang === "en");

type Group = "role" | "family" | "weight";

function RunningText() {
  return (
    <div className="grid gap-4 tablet:grid-cols-2">
      {main.map((s) => (
        <Panel key={s.lang} className="p-5">
          <p lang={s.lang} dir={s.dir} className="text-base font-semibold">
            {SAMPLE[s.lang as "ar" | "en"]}
          </p>
          <p lang={s.lang} dir={s.dir} className="mt-2 text-sm text-secondary">
            {PARAGRAPH[s.lang as "ar" | "en"]}
          </p>
          <p dir="ltr" className="mt-3 font-mono text-sm text-tertiary tabular-nums">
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
  role: {
    ar: "أدوار النص: نفس المقاس لكل الكتابات، والأوردو بس بتطوّل السطر.",
    en: "Text roles: one size for every script; only Urdu makes the lines taller.",
  },
  family: {
    ar: "خط IBM Plex Sans Arabic للعربية واللاتينية، وGeist Mono للأرقام والرموز. كل كتابة تانية ليها خطها.",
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
      {group === "role" && (
        <>
          <Section
            n="01"
            title={{ ar: "السلّم حسب الكتابة", en: "Scale per script" }}
            description={{
              ar: "كل خطوة معروضة بالعربية واللاتينية، مع الحجم وارتفاع السطر بالبكسل.",
              en: "Each step set in Arabic and Latin, with size and line-height in px.",
            }}
          >
            <div className="grid gap-6 laptop:grid-cols-2">
              {main.map((s) => (
                <Panel key={s.lang}>
                  <div className="flex items-center justify-between border-b border-default bg-neutral-subtle px-4 py-2 text-xs">
                    <span className="font-semibold">{s.mode}</span>
                    <Mono className="text-tertiary">
                      lang=&quot;{s.lang}&quot; · dir=&quot;{s.dir}&quot;
                    </Mono>
                  </div>
                  <ul lang={s.lang} dir={s.dir}>
                    {s.sizes.map((z) => (
                      <li key={z.step} className="border-b border-subtle px-4 py-3 last:border-b-0">
                        <div lang="en" dir="ltr" className="mb-1 flex items-center justify-between gap-3 text-2xs text-tertiary">
                          <Mono>
                            {z.token} · {z.sizePx}/{Math.round(z.lineHeightPx)}
                          </Mono>
                          {ROLE[z.step] && <span>{t(ROLE[z.step])}</span>}
                        </div>
                        <p className={cn(SIZE_CLASS[z.step], "truncate")}>{(DISPLAY.has(z.step) ? SHORT : SAMPLE)[s.lang as "ar" | "en"]}</p>
                      </li>
                    ))}
                  </ul>
                </Panel>
              ))}
            </div>
          </Section>

          <Section
            n="02"
            title={{ ar: "نص متصل", en: "Running text" }}
            description={{
              ar: "النص الأساسي ‎text-sm‎ مع ارتفاع السطر الافتراضي.",
              en: "Body text-sm with its default line-height.",
            }}
          >
            <RunningText />
          </Section>
          <Section n="03" title={{ ar: "حسب اللغة", en: "Per script" }}>
            <Modes group="role" />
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
                  <p lang="ar" dir="rtl" className={cn("mt-3 text-2xl", WEIGHT_CLASS[w.name])}>
                    مسار
                  </p>
                  <p lang="en" dir="ltr" className={cn("text-2xl", WEIGHT_CLASS[w.name])}>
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
export const Role: StoryObj = {
  name: "role",
  render: () => <TypographyPage group="role" />,
};
export const Family: StoryObj = {
  name: "family",
  render: () => <TypographyPage group="family" />,
};
export const Weight: StoryObj = {
  name: "weight",
  render: () => <TypographyPage group="weight" />,
};
