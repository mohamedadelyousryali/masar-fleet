import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner, SPINNER_SIZES, SPINNER_TONES, type SpinnerSize, type SpinnerTone } from "@/components/atoms/spinner";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › spinner. Doc: docs/design-system/03-components/atoms/spinner.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "بيقول إن حاجة شغالة ومش معروف هتاخد قد إيه. جوه زرار بياخد لون الزرار؛ لوحده بيعلن عن نفسه لقارئ الشاشة.",
  en: "Says something is working and how long is unknown. Inside a button it takes the button's color; on its own it announces itself to screen readers.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="spinner" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const PX: Record<SpinnerSize, string> = { sm: "14", md: "16 · 20", lg: "20", xl: "24" };

type PlaygroundArgs = { size: SpinnerSize; tone: SpinnerTone; decorative: boolean; label: string };

const meta = {
  title: "Components/Atoms/spinner",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", tone: "current", decorative: false, label: "Loading drivers" },
  argTypes: {
    size: { control: "inline-radio", options: SPINNER_SIZES },
    tone: { control: "inline-radio", options: SPINNER_TONES },
    decorative: { control: "boolean", description: "Hide from screen readers when the parent already says it is busy" },
    label: { control: "text", description: "What is loading. Read by screen readers, never shown" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="justify-center">
          {a.decorative ? <Spinner size={a.size} tone={a.tone} decorative /> : <Spinner size={a.size} tone={a.tone} label={a.label} />}
        </Stage>
      </Section>
    </Frame>
  ),
};

export const Variants: StoryObj = {
  name: "Variants",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Tones", en: "Tones" }}
        description={{
          ar: "مفيش `variant`: الـ spinner شكل واحد. الـ `tone` بيختار اللون: `current` بياخد لون النص اللي حواليه، `brand` و`neutral` للـ spinner لوحده على سطح.",
          en: "No `variant`: the spinner has one look. `tone` picks the color: `current` takes the text color around it, `brand` and `neutral` are for a spinner on its own on a surface.",
        }}
      >
        <div className="grid gap-4 tablet:grid-cols-2">
          <Stage>
            {SPINNER_TONES.map((tone) => (
              <Specimen key={tone} caption={`tone="${tone}"`}>
                <Spinner size="xl" tone={tone} decorative />
              </Specimen>
            ))}
          </Stage>
          <Stage fill="brand">
            <Specimen caption={`tone="current"`} note={{ ar: "على bg-brand-solid", en: "on bg-brand-solid" }}>
              <Spinner size="xl" decorative />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </Frame>
  ),
};

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "من الـ `icon-size` scale. `md` هو `--control-icon-size`: 16 على الديسكتوب و20 على التابلت والموبايل، زي أيقونة الزرار.",
          en: "From the `icon-size` scale. `md` is `--control-icon-size`: 16 on desktop and 20 on tablet and mobile, like a button's icon.",
        }}
      >
        <Stage>
          {SPINNER_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${PX[size]} px`, en: `${PX[size]} px` }}>
              <Spinner size={size} tone="brand" decorative />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

function StatesPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "الـ spinner مش بيتضغط ومش بياخد focus، فمالوش hover ولا pressed ولا focused. حالاته هي إزاي بيلف وإزاي بيتقري.",
          en: "The spinner can't be pressed or focused, so it has no hover, pressed or focused. Its states are how it moves and how it is read.",
        }}
      >
        <Stage>
          <Specimen caption="default" note={{ ar: "بيلف، ثانية للفة", en: "spins, 1s a turn" }}>
            <Spinner size="xl" tone="brand" decorative />
          </Specimen>
          <Specimen caption="motion-reduce" note={{ ar: "بيلف ببطء، ٣ ثواني للفة", en: "turns slowly, 3s a turn" }}>
            {/* Drawn slow here; in the app the OS setting does this. */}
            <Spinner size="xl" tone="brand" decorative className="animate-[spin_3s_linear_infinite]" />
          </Specimen>
          <Specimen caption={`label="…"`} note={{ ar: `بيقول: "${t({ ar: "جاري تحميل السواقين", en: "Loading drivers" })}"`, en: `reads "${t({ ar: "جاري تحميل السواقين", en: "Loading drivers" })}"` }}>
            <Spinner size="xl" tone="brand" label={t({ ar: "جاري تحميل السواقين", en: "Loading drivers" })} />
          </Specimen>
          <Specimen caption="decorative" note={{ ar: "مخفي عن قارئ الشاشة", en: "hidden from screen readers" }}>
            <Spinner size="xl" tone="brand" decorative />
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "`label` ولا `decorative`؟", en: "`label` or `decorative`?" })}>
        {t({
          ar: "لو الـ spinner هو العلامة الوحيدة إن فيه تحميل، ادّيله `label`. لو الأب بيقولها خلاص (زرار عليه `aria-busy`، أو نص ظاهر زي «بيبعت…»)، خليه `decorative` عشان مايتقريش مرتين.",
          en: "When the spinner is the only sign of loading, give it a `label`. When the parent already says it (a button with `aria-busy`, visible text like \"Sending…\"), make it `decorative` so it isn't read twice.",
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
        title={{ ar: "جوه زرار", en: "Inside a button" }}
        description={{
          ar: "مكان أيقونة الزرار، `decorative`، والزرار عليه `aria-busy` و`disabled`. الكلام بيفضل (أو بيتغير لفعل شغال: «بيحجز…»).",
          en: "In the button's icon slot, `decorative`, with `aria-busy` and `disabled` on the button. The label stays (or turns into the running verb: \"Booking…\").",
        }}
      >
        <Stage>
          <Button size="lg" disabled aria-busy>
            <Spinner decorative />
            {t({ ar: "تسجيل الدخول", en: "Sign in" })}
          </Button>
          <Button variant="secondary" disabled aria-busy>
            <Spinner decorative />
            {t({ ar: "بيرفع…", en: "Uploading…" })}
          </Button>
          <Button size="sm" disabled aria-busy>
            <Spinner size="sm" decorative />
            {t({ ar: "بيحجز…", en: "Booking…" })}
          </Button>
          <Button size="sm">
            <CalendarCheck className="icon-size-sm" />
            {t({ ar: "احجز", en: "Book" })}
          </Button>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "Panel بيحمّل", en: "A loading panel" }}
        description={{
          ar: "لما الشكل مش معروف قبل ما ييجي. لو معروف، استخدم `skeleton`.",
          en: "When the shape isn't known before it arrives. When it is, use `skeleton`.",
        }}
      >
        <div className="grid gap-4 tablet:grid-cols-2">
          <div aria-busy className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-default bg-surface p-6">
            <Spinner size="xl" tone="brand" decorative />
            <p className="text-body text-secondary">{t({ ar: "جاري قراءة المستند…", en: "Reading the document…" })}</p>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-default bg-surface p-4">
            <span className="min-w-0 flex-1 truncate text-body">{t({ ar: "رخصة-السواقة.pdf", en: "driving-licence.pdf" })}</span>
            <Spinner tone="neutral" label={t({ ar: "جاري قراءة المستند", en: "Reading the document" })} />
          </div>
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
