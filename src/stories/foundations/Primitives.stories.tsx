import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mono, Page, Section, inkFor } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "./tokens";

const HUE_LABEL: Record<string, { ar: string; en: string }> = {
  base: { ar: "الأساس", en: "Base" },
  brand: { ar: "العلامة · بترولي", en: "Brand · Petrol" },
  neutral: { ar: "المحايد · أردوازي بارد", en: "Neutral · cool slate" },
  green: { ar: "أخضر · نجاح", en: "Green · success" },
  blue: { ar: "أزرق · معلومة", en: "Blue · info" },
  amber: { ar: "كهرماني · تحذير", en: "Amber · warning" },
  red: { ar: "أحمر · خطر", en: "Red · danger" },
  orange: { ar: "برتقالي · بيانات", en: "Orange · data" },
  violet: { ar: "بنفسجي · بيانات", en: "Violet · data" },
  gold: { ar: "ذهبي · بيانات", en: "Gold · data" },
  magenta: { ar: "أرجواني · بيانات", en: "Magenta · data" },
};

function Ramps() {
  const t = useT();
  const groups = [
    { n: "01", title: { ar: "العلامة والمحايد", en: "Brand and neutral" }, hues: ["brand", "neutral", "base"], description: { ar: "البترولي للعلامة، والأردوازي البارد لكل الأسطح والنصوص والخطوط.", en: "Petrol carries the brand; cool slate builds every surface, text and line." } },
    { n: "02", title: { ar: "ألوان الحالة", en: "Status ramps" }, hues: ["green", "blue", "amber", "red"], description: { ar: "محجوزة للمعنى: نجاح، معلومة، تحذير، خطر. لا تُستخدم للزينة.", en: "Reserved for meaning: success, info, warning, danger. Never decoration." } },
    { n: "03", title: { ar: "ألوان البيانات", en: "Data hues" }, hues: ["orange", "violet", "gold", "magenta"], description: { ar: "للرسوم البيانية التصنيفية فقط، ولا تعني حالة أبداً.", en: "Categorical charts only; they never signal status." } },
  ];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "الألوان الأولية", en: "Primitives" }}
      description={{
        ar: "القيم الخام بصيغة oklch. لا تستخدمها المكونات مباشرة، بل عبر الرموز الدلالية. كل درجة تظهر هنا بقيمتها الست عشرية في sRGB.",
        en: "Raw oklch values. Components never use them directly; they go through the semantic tokens. Each step shows its sRGB hex.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives.css"]}
    >
      {groups.map((g) => (
        <Section key={g.n} n={g.n} title={g.title} description={g.description}>
          <div className="space-y-8">
            {g.hues.map((hue) => {
              const ramp = tokens.primitives.find((r) => r.hue === hue);
              if (!ramp) return null;
              return (
                <div key={hue}>
                  <div className="mb-2 flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold">{t(HUE_LABEL[hue] ?? { ar: hue, en: hue })}</h3>
                    <Mono className="text-xs text-muted-foreground">{hue === "base" ? "--color-white · --color-black" : `--color-${hue}-*`}</Mono>
                  </div>
                  <ol className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] overflow-hidden rounded-xl border border-border">
                    {ramp.steps.map((s) => (
                      <li key={s.name} title={`${s.name}: ${s.value}`} className="flex min-h-24 flex-col justify-between p-2.5" style={{ background: s.hex, color: inkFor(s.luminance) }}>
                        <Mono className="text-sm font-semibold">{s.step}</Mono>
                        <span className="space-y-0.5">
                          <Mono className="block text-xs uppercase opacity-90">{s.hex}</Mono>
                          {!s.inGamut && <span className="block text-[10px] opacity-75">{t({ ar: "خارج sRGB", en: "outside sRGB" })}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </Section>
      ))}
      <Section n="04" title={{ ar: "كل الدرجات", en: "Every step" }} description={{ ar: "الاسم في Figma ‎color/<hue>/<step>‎ يساوي ‎--color-<hue>-<step>‎ في الكود.", en: "Figma color/<hue>/<step> equals CSS --color-<hue>-<step>." }}>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "الرمز", en: "Token" })}</th>
                <th className="px-3 py-2 text-start font-medium">Figma</th>
                <th className="px-3 py-2 text-start font-medium">oklch</th>
                <th className="px-3 py-2 text-start font-medium">hex</th>
              </tr>
            </thead>
            <tbody>
              {tokens.primitives.flatMap((r) =>
                r.steps.map((s) => (
                  <tr key={s.name} className="border-t border-border-subtle">
                    <td className="px-3 py-1.5">
                      <span className="flex items-center gap-2">
                        <span aria-hidden className="size-4 shrink-0 rounded-sm ring-1 ring-border ring-inset" style={{ background: s.hex }} />
                        <Mono>{s.name}</Mono>
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-foreground-secondary">
                      <Mono>{r.hue === "base" ? `color/${s.step}` : `color/${r.hue}/${s.step}`}</Mono>
                    </td>
                    <td className="px-3 py-1.5 text-foreground-secondary">
                      <Mono>{s.value}</Mono>
                    </td>
                    <td className="px-3 py-1.5">
                      <Mono className="uppercase">{s.hex}</Mono>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Primitives",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const ColorRamps: StoryObj = { name: "Color ramps", render: () => <Ramps /> };
