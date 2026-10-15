import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mono, Page, Section, inkFor } from "@/stories/kit/docs";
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
    { n: "01", title: { ar: "العلامة والمحايد", en: "Brand and neutral" }, hues: ["brand", "neutral", "base"], description: { ar: "البترولي للعلامة، والأردوازي البارد لكل الأسطح والنصوص والخطوط.", en: "Petrol carries the brand; cool slate builds every surface, text and line." } },
    { n: "02", title: { ar: "ألوان الحالة", en: "Status ramps" }, hues: ["green", "blue", "amber", "red"], description: { ar: "محجوزة للمعنى: نجاح، معلومة، تحذير، خطر. لا تُستخدم للزينة.", en: "Reserved for meaning: success, info, warning, danger. Never decoration." } },
    { n: "03", title: { ar: "ألوان البيانات", en: "Data hues" }, hues: ["orange", "violet", "gold", "magenta"], description: { ar: "للرسوم البيانية التصنيفية فقط، ولا تعني حالة أبداً.", en: "Categorical charts only; they never signal status." } },
  ];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "colors", en: "colors" }}
      description={{
        ar: "القيم الخام بصيغة oklch. لا تستخدمها المكونات مباشرة، بل عبر الرموز الدلالية. كل درجة تظهر هنا بقيمتها الست عشرية في sRGB.",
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
                    <h3 className="text-sm font-semibold">{t(HUE_LABEL[hue] ?? { ar: hue, en: hue })}</h3>
                    <Mono className="text-xs text-tertiary">{hue === "base" ? "--colors-white · --colors-black" : `--colors-${hue}-*`}</Mono>
                  </div>
                  <ol className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] overflow-hidden rounded-xl border border-default">
                    {ramp.steps.map((s) => (
                      <li key={s.name} title={`${s.name}: ${s.value}`} className="flex min-h-24 flex-col justify-between p-2.5" style={{ background: s.hex, color: inkFor(s.luminance) }}>
                        <Mono className="text-sm font-semibold">{s.step}</Mono>
                        <span className="space-y-0.5">
                          <Mono className="block text-xs uppercase opacity-90">{s.hex}</Mono>
                          {!s.inGamut && <span className="block text-2xs opacity-80">{t({ ar: "خارج sRGB", en: "outside sRGB" })}</span>}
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
          <table className="w-full text-sm">
            <thead className="bg-neutral-subtle text-xs text-tertiary">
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
                    <span className="text-sm font-semibold">{t(HUE_LABEL[r.hue] ?? { ar: r.hue, en: r.hue })}</span>
                    <Mono className="ms-2 text-xs font-normal text-tertiary">{r.steps.length} {t({ ar: "درجة", en: "steps" })}</Mono>
                  </th>
                </tr>
                {r.steps.map((s) => (
                  <tr key={s.name} className="border-t border-subtle">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <span aria-hidden className="size-7 shrink-0 rounded-md ring-1 ring-default ring-inset" style={{ background: s.hex }} />
                        <Mono className="whitespace-nowrap">{s.name}</Mono>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-secondary">
                      <Mono className="block whitespace-nowrap">{s.value}</Mono>
                      <Mono className="block text-xs uppercase text-tertiary">{s.hex}</Mono>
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

// Where each opacity step is used today, so the list reads as decisions, not numbers.
const OPACITY_USE: Record<number, { ar: string; en: string }> = {
  0: { ar: "مخفي (يظهر مع hover أو focus)", en: "Hidden (revealed on hover or focus)" },
  5: { ar: "لمسة hover خفيفة جداً", en: "Faintest hover wash" },
  10: { ar: "خلفية ملوّنة خفيفة (badge، أيقونة)", en: "Light tint behind a badge or icon" },
  20: { ar: "خلفية حالة أوضح، حدود خفيفة", en: "Stronger status tint, soft borders" },
  30: { ar: "حدود ملوّنة", en: "Colored borders" },
  40: { ar: "حدود ملوّنة ناعمة، hover على سطح محايد", en: "Soft colored borders, hover on a neutral surface" },
  50: { ar: "العناصر المعطّلة، الـ overlay", en: "Disabled controls, overlays" },
  60: { ar: "صفوف منتهية، نص باهت", en: "Done rows, faded text" },
  80: { ar: "نص ثانوي فوق لون", en: "Secondary text on color" },
  90: { ar: "hover على زر ممتلئ، سطح شبه مُعتم", en: "Hover on a solid button, near-solid surface" },
  100: { ar: "مُعتم بالكامل", en: "Fully solid" },
};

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
      <Section n="01" title={{ ar: "القائمة", en: "The list" }} description={{ ar: "على الأبيض وعلى سطح غامق، بلون الـ primary.", en: "On white and on a dark surface, in the primary color." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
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
                    <td className="px-3 py-3 text-tertiary">{t(OPACITY_USE[o.percent] ?? { ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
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

function BorderWidthPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "border-width", en: "border-width" }}
      description={{
        ar: "سُمك الخطوط: البوردر والفواصل والـ rings. بالـ px عشان الخط الرفيع يفضل رفيع مع أي حجم خط. التحقق بيمنع أي سُمك برّه القايمة.",
        en: "Line widths: borders, dividers and rings. In px, so a hairline stays a hairline at any font size. The off-scale check blocks any other width.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/border-width.css"]}
    >
      <Section n="01" title={{ ar: `${tokens.dimension.borderWidth.length} tokens`, en: `${tokens.dimension.borderWidth.length} tokens` }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr>
                <th className="px-3 py-2 text-start font-medium">Token</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "معاينة", en: "Preview" })}</th>
                <th className="px-3 py-2 text-start font-medium">Value</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
              </tr>
            </thead>
            <tbody>
              {tokens.dimension.borderWidth.map((b) => (
                <tr key={b.token} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{b.token}</Mono></td>
                  <td className="px-3 py-3"><div className="h-8 w-24 rounded-md border-default bg-surface" style={{ borderWidth: `var(${b.token})`, borderStyle: "solid", borderColor: "var(--color-border-strong)" }} /></td>
                  <td className="px-3 py-3"><Mono className="text-tertiary">{b.value}</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{b.usedFor ? b.usedFor.charAt(0).toUpperCase() + b.usedFor.slice(1) : t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Page>
  );
}

// Which spacing and radius steps alias each number (the "Used for" column).
const NUMBER_USE: Record<string, string[]> = {};
for (const s of tokens.dimension.spacing.steps) if (s.alias) (NUMBER_USE[s.alias] ??= []).push(s.utility);
for (const r of tokens.dimension.radius.steps) if (r.alias) (NUMBER_USE[r.alias] ??= []).push(r.utility);
const maxNumber = Math.max(...tokens.dimension.number.filter((n) => (n.px ?? 0) < 9999).map((n) => n.px ?? 0));

function NumberPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "number", en: "number" }}
      description={{
        ar: "الأحجام الخام. الـ spacing والـ radius بيعملوا alias ليها، ومحدش تاني بيستخدمها مباشرة.",
        en: "The raw sizes. Spacing and radius alias them; nothing else uses them directly.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/number.css"]}
    >
      <Section n="01" title={{ ar: "السلّم", en: "The scale" }} description={{ ar: "الاسم هو القيمة بالـ px، والقيمة نفسها بالـ rem.", en: "The name is the px value; the value itself is rem." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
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

// Same "Used for" as docs/design-system/01-primitives/typography.md.
const TYPE_USE: Record<string, { ar: string; en: string }> = {
  "--text-2xs": { ar: "عناوين مجموعات الـ sidebar، العدّادات، اللوحة", en: "Sidebar group labels, counts, plate" },
  "--text-xs": { ar: "توضيحات، badges، أوقات", en: "Captions, badges, timestamps" },
  "--text-sm": { ar: "نص المكتب الأساسي، الجداول", en: "Body text in the office app, tables" },
  "--text-base": { ar: "عناوين الكروت، نص كبير", en: "Card titles, large body" },
  "--text-lg": { ar: "نص تطبيق السائق", en: "Body text in the driver app" },
  "--text-xl": { ar: "عناوين الأقسام", en: "Section titles" },
  "--text-2xl": { ar: "عناوين الصفحات، أرقام KPI", en: "Page titles, KPI numbers" },
  "--text-4xl": { ar: "Display: واجهة السائق، الصفحة الرئيسية", en: "Display: driver hero, landing" },
  "--text-5xl": { ar: "Display: الصفحة الرئيسية", en: "Display: landing" },
  "--text-6xl": { ar: "Display: بداية الصفحة الرئيسية", en: "Display: landing hero" },
  "--font-weight-normal": { ar: "النص", en: "Body text" },
  "--font-weight-medium": { ar: "labels، رؤوس الجداول، الأزرار", en: "Labels, table heads, buttons" },
  "--font-weight-semibold": { ar: "العناوين، الأرقام", en: "Titles, numbers" },
  "--font-weight-bold": { ar: "تسميات الطوارئ", en: "Emergency labels" },
  "--leading-none": { ar: "اللوحات، badges", en: "Plates, badges" },
  "--leading-tight": { ar: "العناوين، عناوين الكروت", en: "Headings, card titles" },
  "--leading-relaxed": { ar: "النص الطويل", en: "Long text" },
  "--leading-loose": { ar: "الأردو (نستعليق)", en: "Urdu (Nastaliq)" },
  "--tracking-tight": { ar: "عناوين اللاتيني", en: "Latin headings" },
  "--tracking-normal": { ar: "كل حاجة تانية", en: "Everything else" },
  "--tracking-wide": { ar: "labels لاتيني صغيرة", en: "Latin small labels" },
  "--font-sans": { ar: "كل النص العربي واللاتيني", en: "All Arabic and Latin text" },
  "--font-mono": { ar: "الأرقام التعريفية، سطر اللوحة اللاتيني", en: "IDs, the Latin row of a plate" },
  "--font-heading": { ar: "العناوين", en: "Headings" },
};

const TYPE_SAMPLE = { ar: "المركبة ١٢٣٤ في الطريق إلى الرياض", en: "Vehicle 1234 is on the way to Riyadh" };
const LEADING_SAMPLE = {
  ar: "السائق وصل المستودع واستلم الشحنة، والرحلة التالية تبدأ بعد نصف ساعة من الفرع الرئيسي.",
  en: "The driver reached the warehouse and picked up the load; the next trip starts in thirty minutes from the main branch.",
};

function TypographyPrimitivesPage() {
  const t = useT();
  const { sizes, weights, leading, tracking, family } = tokens.typography;
  const use = (token: string) => t(TYPE_USE[token] ?? { ar: "مش مستخدم لسه", en: "Not used yet" });
  const head = (cols: string[]) => (
    <thead className="bg-neutral-subtle text-tertiary">
      <tr>{cols.map((c, i) => <th key={i} className="px-3 py-2 text-start font-medium">{c}</th>)}</tr>
    </thead>
  );
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ١", en: "Foundations · Tier 1" }}
      title={{ ar: "typography", en: "typography" }}
      description={{
        ar: "القيم الخام للخط: الحجم، والوزن، وارتفاع السطر، والمسافة بين الحروف. الـ scale مقفول: أي حجم مش هنا مالهوش class.",
        en: "The raw type values: size, weight, line height and letter spacing. The scale is closed: a size that isn't here has no class.",
      }}
      collection={{ name: "Primitives", modes: ["Value"] }}
      sources={["src/styles/tokens/primitives/typography.css"]}
    >
      <Section n="01" title={{ ar: "size", en: "size" }} description={{ ar: "كل حجم معاه ارتفاع السطر بتاعه. 4xl وما فوق للـ display بس.", en: "Each size carries its own line height. 4xl and up are display only." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            {head(["Token", "Value", t({ ar: "بيُستخدم في", en: "Used for" }), t({ ar: "عيّنة", en: "Sample" })])}
            <tbody>
              {sizes.map((s) => (
                <tr key={s.token} className="border-t align-middle">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{s.token}</Mono></td>
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="text-tertiary">{s.sizePx}px · {t({ ar: "سطر", en: "line" })} {s.lineHeightPx}px</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{use(s.token)}</td>
                  <td className="px-3 py-3"><span className="block truncate" style={{ fontSize: `var(${s.token})`, lineHeight: `var(${s.token}--line-height)` }}>{t(TYPE_SAMPLE)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="02" title={{ ar: "weight", en: "weight" }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            {head(["Token", "Value", t({ ar: "بيُستخدم في", en: "Used for" }), t({ ar: "عيّنة", en: "Sample" })])}
            <tbody>
              {weights.map((w) => (
                <tr key={w.token} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{w.token}</Mono></td>
                  <td className="px-3 py-3"><Mono className="text-tertiary">{w.value}</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{use(w.token)}</td>
                  <td className="px-3 py-3 text-lg" style={{ fontWeight: `var(${w.token})` }}>{t(TYPE_SAMPLE)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="03" title={{ ar: "line-height", en: "line-height" }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            {head(["Token", "Value", t({ ar: "بيُستخدم في", en: "Used for" }), t({ ar: "عيّنة", en: "Sample" })])}
            <tbody>
              {leading.map((l) => (
                <tr key={l.token} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{l.token}</Mono></td>
                  <td className="px-3 py-3"><Mono className="text-tertiary">{l.value}</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{use(l.token)}</td>
                  <td className="px-3 py-3"><p className="max-w-80 text-sm" style={{ lineHeight: `var(${l.token})` }}>{t(LEADING_SAMPLE)}</p></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="04" title={{ ar: "letter-spacing", en: "letter-spacing" }} description={{ ar: "للاتيني بس. في العربي بتبقى صفر، لأنها بتفصل الحروف الموصولة.", en: "Latin only. It resolves to 0 in Arabic, where it would pull joined letters apart." }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            {head(["Token", "Value", t({ ar: "بيُستخدم في", en: "Used for" }), "Latin", "عربي"])}
            <tbody>
              {tracking.map((x) => (
                <tr key={x.token} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{x.token}</Mono></td>
                  <td className="px-3 py-3"><Mono className="text-tertiary">{x.value}</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{use(x.token)}</td>
                  <td className="px-3 py-3 text-lg" lang="en" dir="ltr" style={{ letterSpacing: `var(${x.token})` }}>Vehicle 1234</td>
                  <td className="px-3 py-3 text-lg" lang="ar" dir="rtl" style={{ letterSpacing: `var(${x.token})` }}>المركبة ١٢٣٤</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="05" title={{ ar: "family", en: "family" }}>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-start text-xs">
            {head(["Token", "Value", t({ ar: "بيُستخدم في", en: "Used for" })])}
            <tbody>
              {Object.values(family).map((f) => (
                <tr key={f.token} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{f.token}</Mono></td>
                  <td className="px-3 py-3"><Mono className="text-tertiary">{f.value}</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{use(f.token)}</td>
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
  title: "Foundations/Primitives",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Sidebar order matches docs/design-system/01-primitives/: color, number, opacity, typography.
// Story names = the Figma groups = the files in primitives/ and 01-primitives/.
export const BorderWidth: StoryObj = { name: "border-width", render: () => <BorderWidthPage /> };
export const Colors: StoryObj = { name: "colors", render: () => <Ramps /> };
// Number_ so the global Number isn't shadowed; the id is still "number".
export const Number_: StoryObj = { name: "number", render: () => <NumberPage /> };
export const Opacity: StoryObj = { name: "opacity", render: () => <OpacityPage /> };
export const Typography: StoryObj = { name: "typography", render: () => <TypographyPrimitivesPage /> };
