import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mono, Page, Section, inkFor, Panel, UsedFor, TABLE_HEAD, tokensTitle } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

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
    { n: "01", title: { ar: "العلامة والمحايد", en: "Brand and neutral" }, hues: ["brand", "neutral", "base"], description: { ar: "البترولي للـ brand، والرمادي البارد لكل الأسطح والنصوص والخطوط.", en: "Petrol carries the brand; cool slate builds every surface, text and line." } },
    { n: "02", title: { ar: "ألوان الحالة", en: "Status ramps" }, hues: ["green", "blue", "amber", "red"], description: { ar: "للمعنى بس: نجاح، معلومة، تحذير، خطر. مش للزينة.", en: "Reserved for meaning: success, info, warning, danger. Never decoration." } },
    { n: "03", title: { ar: "ألوان البيانات", en: "Data hues" }, hues: ["orange", "violet", "gold", "magenta"], description: { ar: "للـ charts اللي بتقسّم فئات بس، ومابتعنيش حالة أبدًا.", en: "Categorical charts only; they never signal status." } },
  ];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "colors", en: "colors" }}
      description={{
        ar: "القيم الخام بالـ oklch. الـ components مابتستخدمهاش مباشرة، بتعدّي على الـ semantic tokens. كل درجة معاها الـ hex بتاعها في sRGB.",
        en: "Raw oklch values. Components never use them directly; they go through the semantic tokens. Each step shows its sRGB hex.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/colors.css"]}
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
                    <h3 className="text-body font-semibold">{t(HUE_LABEL[hue] ?? { ar: hue, en: hue })}</h3>
                    <Mono className="text-caption text-tertiary">{hue === "base" ? "--colors-white · --colors-black" : `--colors-${hue}-*`}</Mono>
                  </div>
                  <ol className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] overflow-hidden rounded-xl border border-default">
                    {ramp.steps.map((s) => (
                      <li key={s.name} title={`${s.name}: ${s.value}`} className="flex min-h-24 flex-col justify-between p-2.5" style={{ background: s.hex, color: inkFor(s.luminance) }}>
                        <Mono className="text-body font-semibold">{s.step}</Mono>
                        <span className="space-y-0.5">
                          <Mono className="block text-caption uppercase opacity-90">{s.hex}</Mono>
                          {!s.inGamut && <span className="block text-caption opacity-80">{t({ ar: "خارج sRGB", en: "outside sRGB" })}</span>}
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
      <Section n="04" title={{ ar: "كل الدرجات", en: "Every step" }} description={{ ar: "كل درجة بقيمتها، وفين بتتستخدم.", en: "Every step with its value and where it's used." }}>
        <div className="overflow-x-auto rounded-xl border border-default bg-surface">
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-caption text-tertiary">
              <tr>
                <th className="w-px px-4 py-2.5 text-start font-medium">Token</th>
                <th className="w-px px-4 py-2.5 text-start font-medium">Value</th>
                <th className="px-4 py-2.5 text-start font-medium">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
              </tr>
            </thead>
            {tokens.primitives.map((r) => (
              <tbody key={r.hue}>
                <tr className="border-t border-default bg-neutral-subtle/50">
                  <th colSpan={3} className="px-4 py-2.5 text-start">
                    <span className="text-body font-semibold">{t(HUE_LABEL[r.hue] ?? { ar: r.hue, en: r.hue })}</span>
                    <Mono className="ms-2 text-caption font-normal text-tertiary">{r.steps.length} {t({ ar: "درجة", en: "steps" })}</Mono>
                  </th>
                </tr>
                {r.steps.map((s) => (
                  <tr key={s.name} className="border-t border-subtle">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <span aria-hidden className="size-7 shrink-0 rounded-md ring-thin ring-default ring-inset" style={{ background: s.hex }} />
                        <Mono className="whitespace-nowrap">{s.name}</Mono>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-secondary">
                      <Mono className="block whitespace-nowrap">{s.value}</Mono>
                      <Mono className="block text-caption uppercase text-tertiary">{s.hex}</Mono>
                    </td>
                    <td className="px-4 py-3 text-secondary">{s.usedFor?.join(", ") ?? t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </Section>
    </Page>
  );
}

function OpacityPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "opacity", en: "opacity" }}
      description={{
        ar: "القائمة المغلقة للشفافية. أي قيمة مش موجودة هنا ممنوعة، والتحقق بيمنعها.",
        en: "The closed opacity list. A value that isn't here isn't allowed; the off-scale check blocks it.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/opacity.css"]}
    >
      <Section n="01" title={tokensTitle(tokens.opacity.length)} description={{ ar: "على الأبيض وعلى سطح غامق، بلون الـ primary.", en: "On white and on a dark surface, in the primary color." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-caption">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr>
                <th className="px-3 py-2 text-start font-medium">Token</th>
                <th className="px-3 py-2 text-start font-medium">Value</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "على الأبيض", en: "On white" })}</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "على الغامق", en: "On dark" })}</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
              </tr>
            </thead>
            <tbody>
              {tokens.opacity.map((o) => {
                const fill = { backgroundColor: `color-mix(in oklch, var(--color-bg-brand-solid) ${o.value}, transparent)` };
                return (
                  <tr key={o.token} className="border-t">
                    <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{o.token}</Mono></td>
                    <td className="px-3 py-3"><Mono className="text-tertiary">{o.value}</Mono></td>
                    <td className="px-3 py-3"><div className="h-8 w-16 rounded-md border bg-white"><div className="size-full rounded-md" style={fill} /></div></td>
                    <td className="px-3 py-3"><div className="h-8 w-16 rounded-md bg-neutral-900"><div className="size-full rounded-md" style={fill} /></div></td>
                    <td className="px-3 py-3 text-tertiary"><UsedFor text={o.usedFor} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </Page>
  );
}

// Which Dimension and Responsive tokens alias each number (the "Used for" column).
const NUMBER_USE: Record<string, string[]> = {};
for (const s of tokens.dimension.spacing.steps) if (s.alias) (NUMBER_USE[s.alias] ??= []).push(s.token);
for (const r of tokens.dimension.borderRadius.steps) if (r.alias) (NUMBER_USE[r.alias] ??= []).push(r.token);
for (const b of tokens.dimension.borderWidth.steps) if (b.alias) (NUMBER_USE[b.alias] ??= []).push(b.token);
for (const i of tokens.dimension.iconSize.steps) if (i.alias) (NUMBER_USE[i.alias] ??= []).push(i.token);
for (const r of tokens.responsive) for (const m of ["desktop", "tablet", "mobile"] as const) {
  const a = r[m].value.match(/^var\((--number-[\w-]+)\)$/)?.[1];
  if (a && !NUMBER_USE[a]?.includes(r.name)) (NUMBER_USE[a] ??= []).push(r.name);
}
const maxNumber = Math.max(...tokens.dimension.number.filter((n) => (n.px ?? 0) < 9999).map((n) => n.px ?? 0));

function NumberPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "number", en: "number" }}
      description={{
        ar: "الأحجام الخام. tokens الـ Dimension والـ Responsive بيعملوا alias ليها، ومحدش تاني بيستخدمها مباشرة.",
        en: "The raw sizes. The Dimension and Responsive tokens alias them; nothing else uses them directly.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/number.css"]}
    >
      <Section n="01" title={tokensTitle(tokens.dimension.number.length)} description={{ ar: "الاسم هو القيمة بالـ px، والقيمة نفسها بالـ rem.", en: "The name is the px value; the value itself is rem." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-caption">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr>
                <th className="px-3 py-2 text-start font-medium">Token</th>
                <th className="px-3 py-2 text-start font-medium">Value</th>
                <th className="w-1/3 px-3 py-2 text-start font-medium" />
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
              </tr>
            </thead>
            <tbody>
              {tokens.dimension.number.map((n) => (
                <tr key={n.token} className="border-t">
                  <td className="px-3 py-2.5 whitespace-nowrap"><Mono className="font-medium">{n.token}</Mono></td>
                  <td className="px-3 py-2.5"><Mono className="text-tertiary">{n.px === 9999 ? "9999px" : `${n.value} · ${n.px}px`}</Mono></td>
                  <td className="px-3 py-2.5">
                    {n.px !== 9999 && <span className="block h-2 rounded-full bg-brand-solid/40" style={{ width: `${((n.px ?? 0) / maxNumber) * 100}%` }} />}
                  </td>
                  <td className="px-3 py-2.5 text-tertiary"><Mono>{NUMBER_USE[n.token]?.join(", ") ?? t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</Mono></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Page>
  );
}

const FAMILY_NAME: Record<string, string> = { "--font-family-sans": "IBM Plex Sans Arabic", "--font-family-mono": "Geist Mono" };

/** Token | Value | Used for, the same table as the doc. */
function TypeTable({ rows }: { rows: { token: string; value: string; use?: string | null }[] }) {
  const t = useT();
  return (
    <Panel>
      <div className="overflow-x-auto">
        <table className="w-full text-body">
          <thead className={TABLE_HEAD}>
            <tr>
              <th className="px-3 py-2 text-start">Token</th>
              <th className="px-3 py-2 text-start">Value</th>
              <th className="px-3 py-2 text-start">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.token} className="border-t border-subtle">
                <td className="px-3 py-2 whitespace-nowrap">
                  <Mono>{r.token}</Mono>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-secondary">
                  <Mono>{r.value}</Mono>
                </td>
                <td className="px-3 py-2 text-secondary">
                  <UsedFor text={r.use} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function TypographyPrimitivesPage() {
  const t = useT();
  const { sizes, weights, leading, tracking, family } = tokens.typography;
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "typography", en: "typography" }}
      description={{
        ar: "القيم الخام للخط: font-family، وfont-size، وfont-weight، وline-height، وletter-spacing. الـ scale مقفول: أي قيمة مش هنا مالهاش class. الـ text styles بتتشاف في Semantic › Typography.",
        en: "The raw type values: font-family, font-size, font-weight, line-height and letter-spacing. The scale is closed: a value that isn't here has no class. The text styles are shown in Semantic › Typography.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/typography.css"]}
    >
      <Section n="01" title={{ ar: "font-family", en: "font-family" }}>
        <TypeTable rows={Object.values(family).map((f) => ({ token: f.token, value: FAMILY_NAME[f.token] ?? String(f.value), use: f.usedFor }))} />
      </Section>
      <Section n="02" title={{ ar: "font-size", en: "font-size" }} description={{ ar: "الـ line-height بتاع كل حجم في الـ group بتاع line-height.", en: "Each size's line-height is in the line-height group." }}>
        <TypeTable rows={sizes.map((s) => ({ token: s.token, value: `${s.size} · ${s.sizePx}px`, use: s.usedFor }))} />
      </Section>
      <Section n="03" title={{ ar: "font-weight", en: "font-weight" }}>
        <TypeTable rows={weights.map((w) => ({ token: w.token, value: String(w.value), use: w.usedFor }))} />
      </Section>
      <Section
        n="04"
        title={{ ar: "line-height", en: "line-height" }}
        description={{
          ar: "الـ line-height بتاع النظام هو الجدول الأول: سطر ثابت لكل حجم، وكل text style بيقرا منه. الجدول التاني استثناء لمكان واحد، مش جزء من style.",
          en: "The system's line-height is the first table: one fixed line per size, and every text style reads it. The second is an exception for a single place, not part of a style.",
        }}
      >
        <p className="mb-2 text-body-strong">{t({ ar: "حسب الـ font-size (px): الـ text styles بتستخدمها", en: "Per font-size (px): the text styles use these" })}</p>
        <TypeTable rows={sizes.map((s) => ({ token: s.lineHeightToken, value: `${s.lineHeight} · ${s.lineHeightPx}px`, use: s.token }))} />
        <p className="mt-6 mb-2 text-body-strong">{t({ ar: "Overrides (× الـ font-size): لمكان واحد محتاج سطر غير الـ style بتاعه", en: "Overrides (× the font-size): for one place that needs a different line than its style" })}</p>
        <TypeTable rows={leading.map((l) => ({ token: l.token, value: `${l.value} · ${Math.round(Number(l.value) * 100)}%`, use: l.usedFor }))} />
      </Section>
      <Section n="05" title={{ ar: "letter-spacing", en: "letter-spacing" }} description={{ ar: "للاتيني بس: الـ mode العربي بيشاور كل style على `--letter-spacing-normal`.", en: "Latin only: the Arabic mode points every style at --letter-spacing-normal." }}>
        <TypeTable rows={tracking.map((x) => ({ token: x.token, value: x.value, use: x.usedFor }))} />
      </Section>
    </Page>
  );
}

function BoxShadowPrimitivesPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "box-shadow", en: "box-shadow" }}
      description={{
        ar: "الـ shadows الخام، من رفعة 1px لحد الـ dialog. الـ scale مقفول، والـ components مابتستخدمهاش مباشرة: بتستخدم أدوار Elevation (`shadow-surface`، `shadow-raised` …) اللي بتشاور عليها.",
        en: "The raw shadows, from a 1px lift to a dialog. The scale is closed, and components don't use these directly: they use the Elevation roles (shadow-surface, shadow-raised …), which alias them.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/box-shadow.css", "docs/design-system/01-primitives/box-shadow.md"]}
    >
      <Section n="01" title={tokensTitle(tokens.elevation.primitives.length)} description={{ ar: "كل خطوة على كارت أبيض فوق خلفية الصفحة.", en: "Each step on a white card over the page backdrop." }}>
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-body">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="px-3 py-2 text-start">Token</th>
                  <th className="px-3 py-2 text-start">{t({ ar: "معاينة", en: "Preview" })}</th>
                  <th className="px-3 py-2 text-start">Value</th>
                  <th className="px-3 py-2 text-start">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
                </tr>
              </thead>
              <tbody>
                {tokens.elevation.primitives.map((p) => (
                  <tr key={p.token} className="border-t border-subtle">
                    <td className="px-3 py-3 whitespace-nowrap"><Mono>{p.token}</Mono></td>
                    <td className="px-3 py-3">
                      <div className="grid h-16 w-28 place-items-center rounded-lg bg-neutral-100 p-3">
                        <div className="size-full rounded-md bg-white" style={{ boxShadow: `var(${p.token})` }} />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-secondary"><span dir="ltr" className="inline-block"><Mono>{p.value}</Mono></span></td>
                    <td className="px-3 py-3 text-secondary"><UsedFor text={p.usedFor} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Primitives",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Sidebar order matches docs/design-system/01-primitives/: colors, number, opacity, typography, box-shadow.
// Story names = the Figma groups = the files in primitives/ and 01-primitives/.
export const Colors: StoryObj = { name: "colors", render: () => <Ramps /> };
// Number_ so the global Number isn't shadowed; the id is still "number".
export const Number_: StoryObj = { name: "number", render: () => <NumberPage /> };
export const Opacity: StoryObj = { name: "opacity", render: () => <OpacityPage /> };
export const Typography: StoryObj = { name: "typography", render: () => <TypographyPrimitivesPage /> };
export const BoxShadow: StoryObj = { name: "box-shadow", render: () => <BoxShadowPrimitivesPage /> };
