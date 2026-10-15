import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { cn } from "@/lib/utils";
import { Callout, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "./tokens";

// Literal class names so Tailwind's scanner sees every one of them.
const SIZE_CLASS: Record<string, string> = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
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
const DISPLAY = new Set(["3xl", "4xl", "5xl", "6xl"]);
const PARAGRAPH = {
  ar: "تتبّع مسار كل مركبة لحظة بلحظة، وراقب استهلاك الوقود ومواعيد الصيانة من لوحة واحدة.",
  en: "Follow every vehicle as it moves, and keep fuel use and service dates on a single board.",
};

const scripts = tokens.typography.scripts;
const main = scripts.filter((s) => s.lang === "ar" || s.lang === "en");

function Scale() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · الخط", en: "Foundations · Type" }}
      title={{ ar: "الطباعة", en: "Typography" }}
      description={{
        ar: "خط IBM Plex Sans Arabic للعربية واللاتينية، وGeist Mono للأرقام والرموز. المقاس نفسه لكل الكتابات؛ بعض اللغات تعدّل ارتفاع السطر أو الأوزان عبر ‎:lang()‎.",
        en: "IBM Plex Sans Arabic carries Arabic and Latin; Geist Mono carries codes and figures. Sizes are shared across scripts; some languages adjust line-height or weights through :lang().",
      }}
      collection={{ name: "Typography", modes: scripts.map((s) => s.mode) }}
      sources={["src/styles/tokens/typography.css", "src/app/globals.css"]}
    >
      <Section n="01" title={{ ar: "السلّم حسب الكتابة", en: "Scale per script" }} description={{ ar: "كل خطوة معروضة بالعربية واللاتينية، مع الحجم وارتفاع السطر بالبكسل.", en: "Each step set in Arabic and Latin, with size and line-height in px." }}>
        <div className="grid gap-6 lg:grid-cols-2">
          {main.map((s) => (
            <Panel key={s.lang}>
              <div className="flex items-center justify-between border-b border-border bg-muted px-4 py-2 text-xs">
                <span className="font-semibold">{s.mode}</span>
                <Mono className="text-muted-foreground">
                  lang=&quot;{s.lang}&quot; · dir=&quot;{s.dir}&quot;
                </Mono>
              </div>
              <ul lang={s.lang} dir={s.dir}>
                {s.sizes.map((z) => (
                  <li key={z.step} className="border-b border-border-subtle px-4 py-3 last:border-b-0">
                    <div lang="en" dir="ltr" className="mb-1 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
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

      <Section n="02" title={{ ar: "الأوزان", en: "Weights" }}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {main[0].weights.map((w) => (
            <Panel key={w.name} className="p-4">
              <div className="flex items-baseline justify-between text-xs text-muted-foreground">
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

      <Section n="03" title={{ ar: "نص متصل", en: "Running text" }} description={{ ar: "النص الأساسي ‎text-sm‎ مع ارتفاع السطر الافتراضي.", en: "Body text-sm with its default line-height." }}>
        <div className="grid gap-4 md:grid-cols-2">
          {main.map((s) => (
            <Panel key={s.lang} className="p-5">
              <p lang={s.lang} dir={s.dir} className="text-base font-semibold">
                {SAMPLE[s.lang as "ar" | "en"]}
              </p>
              <p lang={s.lang} dir={s.dir} className="mt-2 text-sm text-foreground-secondary">
                {PARAGRAPH[s.lang as "ar" | "en"]}
              </p>
              <p dir="ltr" className="mt-3 font-mono text-sm text-muted-foreground tabular-nums">
                ABC-1234 · 0123456789 · 12:45
              </p>
            </Panel>
          ))}
        </div>
      </Section>

      <Section n="04" title={{ ar: "تعديلات اللغات", en: "Language overrides" }} description={{ ar: "أوضاع مجموعة Typography: ما تغيّره كل لغة عن الافتراضي.", en: "Modes of the Typography collection: what each language changes from the default." }}>
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-medium">{t({ ar: "الوضع", en: "Mode" })}</th>
                  <th className="px-3 py-2 text-start font-medium">--font-script</th>
                  <th className="px-3 py-2 text-start font-medium">{t({ ar: "الأوزان", en: "Weights" })}</th>
                  <th className="px-3 py-2 text-start font-medium">{t({ ar: "ارتفاع السطر", en: "Line-height" })}</th>
                </tr>
              </thead>
              <tbody>
                {scripts.map((s) => {
                  const lh = s.sizes.filter((z) => z.overridden);
                  return (
                    <tr key={s.lang} className="border-t border-border-subtle align-top">
                      <td className="px-3 py-2">
                        <span className="font-medium">{s.mode}</span> <Mono className="text-muted-foreground">{s.lang}</Mono>
                      </td>
                      <td className="px-3 py-2 text-foreground-secondary">
                        <Mono>{s.fontScript}</Mono>
                      </td>
                      <td className="px-3 py-2">
                        <Mono className="text-foreground-secondary">{s.weights.map((w) => `${w.name} ${w.value}${w.overridden ? "*" : ""}`).join(" · ")}</Mono>
                      </td>
                      <td className="px-3 py-2 text-foreground-secondary">
                        {lh.length ? <Mono>{lh.map((z) => `${z.step} ${z.lineHeightPx}px`).join(" · ")}</Mono> : <span className="text-muted-foreground">{t({ ar: "الافتراضي", en: "default" })}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
        <p className="mt-2 text-xs text-muted-foreground">{t({ ar: "* قيمة معدّلة لهذه اللغة.", en: "* overridden for this language." })}</p>
      </Section>

      <Section n="05" title={{ ar: "العائلات والتتبع والسطر", en: "Families, tracking, leading" }}>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel className="p-4">
            <h3 className="text-sm font-semibold">{t({ ar: "العائلات", en: "Families" })}</h3>
            <dl className="mt-3 space-y-2 text-xs">
              {Object.entries(tokens.typography.family).map(([k, f]) => (
                <div key={k}>
                  <dt>
                    <Mono className="font-medium">{f.token}</Mono>
                  </dt>
                  <dd className="text-muted-foreground">
                    <Mono>{f.value}</Mono>
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel className="p-4">
            <h3 className="text-sm font-semibold">{t({ ar: "التتبع", en: "Tracking" })}</h3>
            <ul className="mt-3 space-y-1.5 text-xs">
              {tokens.typography.tracking.map((x) => (
                <li key={x.token} className="flex justify-between gap-3">
                  <Mono>{x.token}</Mono>
                  <Mono className="text-muted-foreground">{x.value}</Mono>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-4">
            <h3 className="text-sm font-semibold">{t({ ar: "ارتفاع السطر", en: "Leading" })}</h3>
            <ul className="mt-3 space-y-1.5 text-xs">
              {tokens.typography.leading.map((x) => (
                <li key={x.token} className="flex justify-between gap-3">
                  <Mono>{x.token}</Mono>
                  <Mono className="text-muted-foreground">{x.value}</Mono>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="mt-4">
          <Callout title={t({ ar: "الحروف العربية لا تُتبَّع", en: "Arabic is never tracked" })}>
            {t({
              ar: "التتبع يكسر وصل الحروف العربية؛ استخدم ‎tracking-*‎ للنص اللاتيني فقط.",
              en: "Letter-spacing breaks Arabic joins; keep tracking-* to Latin text.",
            })}
          </Callout>
        </div>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Typography",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const TypeScale: StoryObj = { name: "Type scale", render: () => <Scale /> };
