import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowUpRight, Ellipsis } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, CARD_SIZES, type CardSize } from "@/components/atoms/card";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Badge } from "@/components/atoms/badge";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › card. Doc: docs/design-system/03-components/atoms/card.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "السطح اللي بنحط عليه المحتوى: حافة، ظل خفيف، وزوايا بتكبر على الموبايل. المحتوى بيدخل من الأجزاء (header، content، footer).",
  en: "The surface content sits on: an edge, a light shadow, and corners that grow on mobile. Content comes in through its parts (header, content, footer).",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="card" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const PX: Record<CardSize, string> = { sm: "12", md: "16", lg: "24" };

function Sample({ size, footer }: { size?: CardSize; footer?: boolean }) {
  const t = useT();
  return (
    <Card size={size} className="w-72">
      <CardHeader>
        <CardTitle>{t({ ar: "آخر صيانة", en: "Last service" })}</CardTitle>
        <CardDescription>{t({ ar: "من ١٢ يوم", en: "12 days ago" })}</CardDescription>
      </CardHeader>
      <CardContent className="text-secondary">{t({ ar: "تغيير زيت وفلتر في ورشة الرياض.", en: "Oil and filter change at the Riyadh workshop." })}</CardContent>
      {footer && (
        <CardFooter>
          <Button variant="secondary" size="sm">
            {t({ ar: "افتح أمر العمل", en: "Open work order" })}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

type PlaygroundArgs = { size: CardSize; element: "div" | "link" | "button"; selected: boolean; footer: boolean };

const meta = {
  title: "Components/Atoms/card",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PlaygroundPage(a: PlaygroundArgs) {
  const t = useT();
  const body = (
    <>
      <CardHeader>
        <CardTitle>{t({ ar: "تويوتا هايلكس", en: "Toyota Hilux" })}</CardTitle>
        <CardDescription>{t({ ar: "في الطريق · سالم العتيبي", en: "On the road · Salem Alotaibi" })}</CardDescription>
      </CardHeader>
      <CardContent>
        <PlateNumber letters="ر س ع" number="4821" />
      </CardContent>
      {a.footer && (
        <CardFooter>
          <span className="text-caption text-tertiary">{t({ ar: "آخر تحديث من دقيقتين", en: "Updated 2 min ago" })}</span>
        </CardFooter>
      )}
    </>
  );
  const render = a.element === "link" ? <a href="#card" /> : a.element === "button" ? <button type="button" /> : undefined;
  return (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage fill="page" className="justify-center">
          <Card size={a.size} selected={a.selected} render={render} className="w-80">
            {body}
          </Card>
        </Stage>
      </Section>
    </Frame>
  );
}

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", element: "div", selected: false, footer: false },
  argTypes: {
    size: { control: "inline-radio", options: CARD_SIZES, description: "Padding: sm 12 · md 16 · lg 24" },
    element: { control: "inline-radio", options: ["div", "link", "button"], description: "What `render` draws. A link or a button turns on hover, pressed and focus" },
    selected: { control: "boolean", description: "The chosen card in a list" },
    footer: { control: "boolean", description: "Show a CardFooter" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => <PlaygroundPage {...a} />,
};

function VariantsPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "شكل واحد", en: "One look" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: الكارت سطح، معناه من المحتوى. اللي بيتغير هو العنصر: `div` عادي، أو لينك/زرار بيبقى ليه hover وfocus.",
          en: "No `variant` and no `tone`: a card is a surface, its meaning comes from its content. What changes is the element: a plain `div`, or a link/button that gets hover and focus.",
        }}
      >
        <Stage fill="page">
          <Specimen caption="<Card>" note={{ ar: "سطح عادي", en: "plain surface" }}>
            <Sample />
          </Specimen>
          <Specimen caption="render={<Link />}" note={{ ar: "الكارت كله لينك", en: "the whole card is a link" }}>
            <Card render={<a href="#card" />} className="w-72">
              <CardContent className="flex items-start justify-between gap-4">
                <span>
                  <span className="block font-medium">{t({ ar: "مدير الأسطول", en: "Fleet manager" })}</span>
                  <span className="text-tertiary">{t({ ar: "الرحلات والصيانة والتقارير", en: "Trips, upkeep and reports" })}</span>
                </span>
                <ArrowUpRight className="icon-size-md shrink-0 icon-tertiary rtl:-scale-x-100" />
              </CardContent>
            </Card>
          </Specimen>
          <Specimen caption="with CardFooter" note={{ ar: "شريط تحت", en: "a band at the bottom" }}>
            <Sample footer />
          </Specimen>
        </Stage>
      </Section>
    </Frame>
  );
}

export const Variants: StoryObj = { name: "Variants", render: () => <VariantsPage /> };

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "الـ `size` بيغيّر الـ padding بس، من الـ spacing scale. الزوايا من `--surface-border-radius`: 14 على الديسكتوب والتابلت، 18 على الموبايل.",
          en: "`size` only changes the padding, from the spacing scale. Corners come from `--surface-border-radius`: 14 on desktop and tablet, 18 on mobile.",
        }}
      >
        <Stage fill="page">
          {CARD_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${PX[size]} px`, en: `${PX[size]} px` }}>
              <Sample size={size} />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

function StatesPage() {
  const t = useT();
  const item = (
    <CardContent>
      <span className="block font-medium">{t({ ar: "أمر عمل ٢٠٤", en: "WO-204" })}</span>
      <span className="text-caption text-tertiary">{t({ ar: "تغيير فرامل", en: "Brake change" })}</span>
    </CardContent>
  );
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "الكارت العادي مالوش states. الكارت اللي هو لينك أو زرار (`a`, `button`, `role=\"button\"`) بياخدهم لوحده من العنصر. hover وpressed مرسومين هنا بالـ classes بتاعتهم.",
          en: "A plain card has no states. A card that is a link or a button (`a`, `button`, `role=\"button\"`) gets them from the element on its own. Hover and pressed are drawn here with their classes.",
        }}
      >
        <Stage fill="page">
          <Specimen caption="default">
            <Card size="sm" render={<a href="#card" />} className="w-44">
              {item}
            </Card>
          </Specimen>
          <Specimen caption="hover" note={{ ar: "border-strong + shadow-surface-hover", en: "border-strong + shadow-surface-hover" }}>
            <Card size="sm" render={<a href="#card" />} className="w-44 border-strong shadow-surface-hover">
              {item}
            </Card>
          </Specimen>
          <Specimen caption="pressed" note={{ ar: "bg-surface-hover", en: "bg-surface-hover" }}>
            <Card size="sm" render={<a href="#card" />} className="w-44 border-strong bg-surface-hover">
              {item}
            </Card>
          </Specimen>
          <Specimen caption="focused" note={{ ar: "focus-ring", en: "focus-ring" }}>
            {/* A div, so the link's outline-none doesn't hide the drawn ring. */}
            <Card size="sm" className="w-44 focus-ring">
              {item}
            </Card>
          </Specimen>
          <Specimen caption="selected" note={{ ar: "border-brand + ring", en: "border-brand + ring" }}>
            <Card size="sm" selected render={<a href="#card" aria-current="true" />} className="w-44">
              {item}
            </Card>
          </Specimen>
          <Specimen caption="disabled" note={{ ar: "aria-disabled", en: "aria-disabled" }}>
            <Card size="sm" render={<a aria-disabled="true" />} className="w-44">
              {item}
            </Card>
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "مفيش `interactive` prop", en: "No `interactive` prop" })}>
        {t({
          ar: "الـ hover والـ focus بييجوا من العنصر نفسه. كارت `div` عمره ما يبان إنه بيتضغط، وكارت لينك عمره ما ينسى الـ focus ring.",
          en: "Hover and focus come from the element itself. A `div` card never looks clickable, and a link card never forgets its focus ring.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "كارت تفاصيل بجدول", en: "A detail card with a table" }}
        description={{
          ar: "Header فيه عنوان و`CardAction`، والجدول في `CardContent` بـ `p-0` عشان يوصل للحافة.",
          en: "A header with a title and a `CardAction`; the table sits in a `CardContent` with `p-0` so it runs to the edge.",
        }}
      >
        <Stage fill="page">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>{t({ ar: "سجل الصيانة", en: "Service history" })}</CardTitle>
              <CardDescription>{t({ ar: "آخر ٣ أوامر عمل", en: "Last 3 work orders" })}</CardDescription>
              <CardAction>
                <Button variant="ghost" size="sm" iconOnly aria-label={t({ ar: "خيارات", en: "Options" })}>
                  <Ellipsis />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-subtle border-t border-subtle text-body">
                {[
                  { ar: "تغيير فرامل", en: "Brake change", tone: "success" as const, s: { ar: "تم", en: "Done" } },
                  { ar: "تغيير زيت", en: "Oil change", tone: "success" as const, s: { ar: "تم", en: "Done" } },
                  { ar: "كاوتش", en: "Tyres", tone: "warning" as const, s: { ar: "مستني قطع", en: "Waiting for parts" } },
                ].map((r) => (
                  <li key={r.en} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    {t(r)}
                    <Badge tone={r.tone} dot>{t(r.s)}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "كارت لينك", en: "A link card" }}
        description={{
          ar: "الكارت كله بيفتح العربية: `render={<Link />}`. زي كارت العربية في صفحة البلاغ.",
          en: "The whole card opens the vehicle: `render={<Link />}`. Like the vehicle card on an incident page.",
        }}
      >
        <Stage fill="page">
          <Card size="sm" render={<a href="#vehicle" />}>
            <CardContent className="flex items-center gap-3">
              <PlateNumber letters="ر س ع" number="4821" />
              <span className="text-body">
                <span className="block font-medium">Toyota Hilux</span>
                <span className="text-tertiary">{t({ ar: "سالم العتيبي", en: "Salem Alotaibi" })}</span>
              </span>
            </CardContent>
          </Card>
        </Stage>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
