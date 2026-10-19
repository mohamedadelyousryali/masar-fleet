import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bell, Sparkles, TriangleAlert } from "lucide-react";
import { Badge, BADGE_SIZES, BADGE_TONES, BADGE_VARIANTS, type BadgeSize, type BadgeTone, type BadgeVariant } from "@/components/atoms/badge";
import { Button } from "@/components/atoms/button";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";

// Components › Atoms › badge. Doc: docs/design-system/03-components/atoms/badge.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "كلمة قصيرة للقراية بس، بتقول الحاجة في أنهي حالة («شغالة»، «متأخرة») أو عددها كام. مش بتتضغط: الـ pill اللي بيتضغط هو `filter-chip`.",
  en: "A short, read-only label that says what state something is in (\"Active\", \"Overdue\") or how many there are. It can't be clicked: a pill you can press is a `filter-chip`.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="badge" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const TONE_LABEL: Record<BadgeTone, { ar: string; en: string }> = {
  neutral: { ar: "متوقفة", en: "Retired" },
  brand: { ar: "مقترح", en: "Suggested" },
  info: { ar: "في الصيانة", en: "In maintenance" },
  success: { ar: "شغالة", en: "Active" },
  warning: { ar: "قربت تخلص", en: "Expiring" },
  danger: { ar: "محظورة", en: "Blocked" },
};

type PlaygroundArgs = {
  label: string;
  tone: BadgeTone;
  variant: BadgeVariant;
  size: BadgeSize;
  dot: boolean;
  pulse: boolean;
  icon: boolean;
  count: boolean;
  value: number;
  max: number;
};

const meta = {
  title: "Components/Atoms/badge",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PlaygroundPage(a: PlaygroundArgs) {
  const { locale } = useStoryEnv();
  return (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="justify-center">
          {a.count ? (
            <Badge tone={a.tone} variant={a.variant} size={a.size} count={a.value} max={a.max} locale={locale} />
          ) : (
            <Badge tone={a.tone} variant={a.variant} size={a.size} dot={a.dot} pulse={a.pulse} leadingIcon={a.icon ? <TriangleAlert /> : undefined}>
              {a.label}
            </Badge>
          )}
        </Stage>
      </Section>
    </Frame>
  );
}

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { label: "Active", tone: "success", variant: "subtle", size: "md", dot: true, pulse: false, icon: false, count: false, value: 12, max: 99 },
  argTypes: {
    label: { control: "text", description: "The label (children). From the dictionary in the app" },
    tone: { control: "inline-radio", options: BADGE_TONES },
    variant: { control: "inline-radio", options: BADGE_VARIANTS },
    size: { control: "inline-radio", options: BADGE_SIZES },
    dot: { control: "boolean", description: "A leading status dot" },
    pulse: { control: "boolean", description: "The dot pulses: a live value" },
    icon: { control: "boolean", description: "Show a leadingIcon (TriangleAlert here)" },
    count: { control: "boolean", description: "Count mode: show value instead of the label" },
    value: { control: { type: "number", min: 0 }, description: "count" },
    max: { control: { type: "number", min: 1 }, description: "Above this it shows max+" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => <PlaygroundPage {...a} />,
};

function VariantsPage() {
  const t = useT();
  const { locale } = useStoryEnv();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Variants × tones", en: "Variants × tones" }}
        description={{
          ar: "الـ `tone` بيقول المعنى، والـ `variant` بيقول قد إيه قوية. `subtle` هو الأساسي؛ `solid` للبادج الوحيدة اللي لازم تكسب؛ `outline` لتاج هادي جنب بادجات تانية.",
          en: "`tone` says what it means, `variant` how strong it looks. `subtle` is the default; `solid` is for the one badge that must win; `outline` is a quiet tag beside other badges.",
        }}
      >
        <div className="grid gap-4">
          {BADGE_VARIANTS.map((variant) => (
            <Stage key={variant}>
              {BADGE_TONES.map((tone) => (
                <Specimen key={tone} caption={`${variant} · ${tone}`}>
                  <Badge tone={tone} variant={variant} dot>
                    {t(TONE_LABEL[tone])}
                  </Badge>
                </Specimen>
              ))}
            </Stage>
          ))}
        </div>
      </Section>
      <Section
        n="02"
        title={{ ar: "Count", en: "Count" }}
        description={{
          ar: "`count` بدل الكلام: رقم بأرقام الصفحة (١٢ / 12)، وفوق `max` بيبقى «٩٩+». نفس الـ tones والـ variants، شكل أضيق ومدوّر.",
          en: "`count` instead of a label: a number in the page's digits (١٢ / 12), and \"99+\" past `max`. Same tones and variants, a tighter, round shape.",
        }}
      >
        <div className="grid gap-4">
          {BADGE_VARIANTS.map((variant) => (
            <Stage key={variant}>
              {BADGE_TONES.map((tone, i) => (
                <Specimen key={tone} caption={`${variant} · ${tone}`}>
                  <Badge tone={tone} variant={variant} count={[3, 12, 7, 128, 1, 42][i]} locale={locale} />
                </Specimen>
              ))}
            </Stage>
          ))}
        </div>
      </Section>
    </Frame>
  );
}

export const Variants: StoryObj = { name: "Variants", render: () => <VariantsPage /> };

function SizesPage() {
  const t = useT();
  const { locale } = useStoryEnv();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "`md` ‏(20) في الجداول وجنب العناوين، `sm` ‏(16) جنب نص صغير أو على أيقونة. البادج جوه سطر نص، فمابتكبرش مع `--control-height` على التاتش.",
          en: "`md` (20) in tables and beside headings, `sm` (16) beside small text or on an icon. A badge sits in a line of text, so it doesn't grow with `--control-height` on touch screens.",
        }}
      >
        <Stage>
          {BADGE_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: size === "md" ? "20 px · text-label" : "16 px · text-caption", en: size === "md" ? "20 px · text-label" : "16 px · text-caption" }}>
              <div className="flex items-center gap-2">
                <Badge size={size} tone="success" dot>
                  {t(TONE_LABEL.success)}
                </Badge>
                <Badge size={size} tone="info" leadingIcon={<Sparkles />}>
                  {t({ ar: "اتقرت", en: "Read" })}
                </Badge>
                <Badge size={size} tone="danger" variant="solid" count={4} locale={locale} />
              </div>
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  );
}

export const Sizes: StoryObj = { name: "Sizes", render: () => <SizesPage /> };

function StatesPage() {
  const t = useT();
  const { locale } = useStoryEnv();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "البادج مش بتتضغط ومش بتاخد focus، فمالهاش hover ولا pressed ولا focused ولا disabled. حالاتها هي محتواها: نقطة، نقطة بتنبض، أيقونة، عدد، عدد فوق الـ max، وكلام طويل.",
          en: "A badge can't be pressed or focused, so it has no hover, pressed, focused or disabled. Its states are its content: a dot, a pulsing dot, an icon, a count, a count past max, and long text.",
        }}
      >
        <Stage>
          <Specimen caption="default">
            <Badge tone="neutral">{t({ ar: "مسودة", en: "Draft" })}</Badge>
          </Specimen>
          <Specimen caption="dot">
            <Badge tone="success" dot>
              {t(TONE_LABEL.success)}
            </Badge>
          </Specimen>
          <Specimen caption="dot pulse" note={{ ar: "بتقف مع reduced motion", en: "stops under reduced motion" }}>
            <Badge tone="success" dot pulse>
              {t({ ar: "مباشر", en: "Live" })}
            </Badge>
          </Specimen>
          <Specimen caption="leadingIcon">
            <Badge tone="danger" leadingIcon={<TriangleAlert />}>
              {t({ ar: "٣ من غير فاتورة", en: "3 without invoice" })}
            </Badge>
          </Specimen>
          <Specimen caption="count">
            <Badge tone="danger" variant="solid" count={7} locale={locale} />
          </Specimen>
          <Specimen caption="count > max" note={{ ar: "قارئ الشاشة بيقول ١٢٨", en: "screen reader says 128" }}>
            <Badge tone="danger" variant="solid" count={128} locale={locale} />
          </Specimen>
          <Specimen caption="long text" note={{ ar: "مابتلفّش", en: "never wraps" }}>
            <Badge tone="warning" dot>
              {t({ ar: "مستني قطع غيار من الوكيل", en: "Waiting for parts from the dealer" })}
            </Badge>
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "اللون لوحده مش كفاية", en: "Color is never alone" })}>
        {t({
          ar: "الكلام هو اللي بيقول الحالة؛ النقطة واللون بيساعدوا بس. عدد من غير كلام لازم يبقى جنب حاجة بتقول ده عدد إيه (اسم التاب، `aria-label` الزرار).",
          en: "The words say the state; the dot and the color only help. A count without words must sit next to something that says what it counts (the tab's name, the button's `aria-label`).",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  const { locale } = useStoryEnv();
  const rows = [
    { plate: "1234 ABC", tone: "success" as const, label: TONE_LABEL.success },
    { plate: "5678 DEF", tone: "info" as const, label: TONE_LABEL.info },
    { plate: "9012 GHI", tone: "danger" as const, label: TONE_LABEL.danger },
  ];
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "في جدول", en: "In a table" }}
        description={{ ar: "حالة كل عربية: `subtle` مع `dot`، `md`.", en: "Each vehicle's status: `subtle` with `dot`, `md`." }}
      >
        <div className="overflow-hidden rounded-xl border border-default bg-surface">
          <table className="w-full text-body">
            <tbody>
              {rows.map((r) => (
                <tr key={r.plate} className="border-t border-subtle first:border-t-0">
                  <td className="px-4 py-3 tabular-nums" dir="ltr">
                    {r.plate}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Badge tone={r.tone} dot>
                      {t(r.label)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section
        n="02"
        title={{ ar: "عدد في تاب وفي الـ sidebar وعلى جرس", en: "A count in a tab, the sidebar and on a bell" }}
        description={{
          ar: "التاب: `sm`. الـ sidebar: `solid danger`. الجرس: `sm solid danger` بـ `max={9}`، والزرار عليه `aria-label` فيه العدد.",
          en: "Tab: `sm`. Sidebar: `solid danger`. Bell: `sm solid danger` with `max={9}`, and the button's `aria-label` carries the count.",
        }}
      >
        <Stage>
          <span className="border-b-medium border-brand px-3 py-2 text-body font-medium">
            {t({ ar: "الجدول", en: "Schedule" })}
            <Badge tone="warning" size="sm" count={5} locale={locale} className="ms-1.5" />
          </span>
          <span className="flex w-56 items-center gap-2 rounded-md bg-sunken px-2 py-1.5 text-body">
            {t({ ar: "الحوادث", en: "Incidents" })}
            <Badge tone="danger" variant="solid" count={3} locale={locale} className="ms-auto" />
          </span>
          <Button variant="ghost" size="icon" className="relative" aria-label={t({ ar: "الإشعارات (١٢)", en: "Notifications (12)" })}>
            <Bell />
            <Badge tone="danger" variant="solid" size="sm" count={12} max={9} locale={locale} className="absolute -end-1 -top-1 ring-medium ring-(--color-bg-surface)" />
          </Button>
        </Stage>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
