import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/atoms/button";
import {
  Radio,
  RadioGroup,
  RADIO_ORIENTATIONS,
  RADIO_SIZES,
  RADIO_VARIANTS,
  type RadioOrientation,
  type RadioSize,
  type RadioVariant,
} from "@/components/atoms/radio";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › radio. Doc: docs/design-system/03-components/atoms/radio.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "اختيار واحد من قايمة قصيرة. `RadioGroup` بيمسك القيمة والكيبورد، و`Radio` اختيار واحد: الدايرة والكلام، والصف كله بيتضغط.",
  en: "Pick one from a short list. `RadioGroup` holds the value and the keyboard; `Radio` is one choice: the mark and its label, and the whole row is the hit area.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="radio" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const REASONS = [
  { value: "duplicate", label: { ar: "مكرر", en: "Duplicate" } },
  { value: "known", label: { ar: "معروف ومتوقع", en: "Known and expected" } },
  { value: "other", label: { ar: "سبب تاني", en: "Another reason" } },
] as const;

const PX: Record<RadioSize, string> = { sm: "14", md: "16 · 20", lg: "20" };

type PlaygroundArgs = {
  size: RadioSize;
  variant: RadioVariant;
  orientation: RadioOrientation;
  invalid: boolean;
  disabled: boolean;
  description: boolean;
};

const meta = {
  title: "Components/Atoms/radio",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PlaygroundPage(a: PlaygroundArgs) {
  const t = useT();
  return (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="justify-center">
          <RadioGroup
            legend={t({ ar: "ليه مش مشكلة؟", en: "Why isn't it a problem?" })}
            defaultValue="known"
            size={a.size}
            variant={a.variant}
            orientation={a.orientation}
            invalid={a.invalid}
            disabled={a.disabled}
          >
            {REASONS.map((r) => (
              <Radio
                key={r.value}
                value={r.value}
                label={t(r.label)}
                description={a.description ? t({ ar: "بيقفل التنبيه من غير إجراء.", en: "Closes the alert with no action." }) : undefined}
              />
            ))}
          </RadioGroup>
        </Stage>
      </Section>
    </Frame>
  );
}

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", variant: "ghost", orientation: "vertical", invalid: false, disabled: false, description: false },
  argTypes: {
    size: { control: "inline-radio", options: RADIO_SIZES },
    variant: { control: "inline-radio", options: RADIO_VARIANTS },
    orientation: { control: "inline-radio", options: RADIO_ORIENTATIONS },
    invalid: { control: "boolean", description: "The group failed validation: danger edges and aria-invalid" },
    disabled: { control: "boolean" },
    description: { control: "boolean", description: "Show a second line under each label" },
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
        title={{ ar: "Variants", en: "Variants" }}
        description={{
          ar: "`ghost` الدايرة والكلام بس، للقوايم العادية. `outline` صف بإطار بيتملي `bg-brand-subtle` لما يتختار، للاختيارات اللي ليها وصف. مفيش `tone`: الاختيار دايمًا `brand`.",
          en: "`ghost` is the mark and its label, for plain lists. `outline` is a framed row that fills with `bg-brand-subtle` when chosen, for choices with a description. No `tone`: a choice is always `brand`.",
        }}
      >
        <Stage>
          {RADIO_VARIANTS.map((variant) => (
            <Specimen key={variant} caption={`variant="${variant}"`}>
              <RadioGroup variant={variant} defaultValue="known" aria-label={`variant="${variant}"`} className="w-56">
                {REASONS.map((r) => (
                  <Radio key={r.value} value={r.value} label={t(r.label)} />
                ))}
              </RadioGroup>
            </Specimen>
          ))}
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "Orientation", en: "Orientation" }}
        description={{
          ar: "`vertical` الأساسي. `horizontal` لاختيارين أو تلاتة قصيرين بس، وبيلف لسطر جديد لو المساحة ضاقت.",
          en: "`vertical` is the default. `horizontal` only for two or three short choices; it wraps when space runs out.",
        }}
      >
        <Stage>
          <RadioGroup orientation="horizontal" defaultValue="yes" aria-label={t({ ar: "العربية سليمة؟", en: "Is the vehicle OK?" })}>
            <Radio value="yes" label={t({ ar: "أيوه", en: "Yes" })} />
            <Radio value="no" label={t({ ar: "لأ", en: "No" })} />
          </RadioGroup>
        </Stage>
      </Section>
    </Frame>
  );
}

export const Variants: StoryObj = { name: "Variants", render: () => <VariantsPage /> };

function SizesPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "الدايرة من `icon-size`؛ `md` هو `--control-icon-size` (16 ديسكتوب، 20 تاتش). الصف دايمًا على الأقل `--control-touch-target`.",
          en: "The mark is on the `icon-size` scale; `md` is `--control-icon-size` (16 desktop, 20 touch). The row is always at least `--control-touch-target` tall.",
        }}
      >
        <Stage>
          {RADIO_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${PX[size]} px`, en: `${PX[size]} px` }}>
              <RadioGroup size={size} defaultValue="a" aria-label={`size="${size}"`}>
                <Radio value="a" label={t({ ar: "مختار", en: "Chosen" })} />
                <Radio value="b" label={t({ ar: "مش مختار", en: "Not chosen" })} />
              </RadioGroup>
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
  const one = (caption: string, checked: boolean, opts: { disabled?: boolean; invalid?: boolean; focus?: boolean } = {}) => (
    <Specimen caption={caption} note={{ ar: checked ? "checked" : "unchecked", en: checked ? "checked" : "unchecked" }}>
      <RadioGroup
        value={checked ? "x" : null}
        disabled={opts.disabled}
        invalid={opts.invalid}
        aria-label={caption}
        className={opts.focus ? "[&_[role=radio]]:focus-ring" : undefined}
      >
        <Radio value="x" label={t({ ar: "تسريب", en: "Leak" })} />
      </RadioGroup>
    </Specimen>
  );
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "كل حالة مرسومة مرتين: مش مختار ومختار. الـ hover والضغط بيقووا الخلفية خطوة. `loading` مش بيخص الـ radio.",
          en: "Each state drawn twice: not chosen and chosen. Hover and press take the fill one step stronger. `loading` doesn't apply to a radio.",
        }}
      >
        <Stage>
          {one("default", false)}
          {one("default", true)}
          {one("focused", false, { focus: true })}
          {one("focused", true, { focus: true })}
          {one("error", false, { invalid: true })}
          {one("disabled", false, { disabled: true })}
          {one("disabled", true, { disabled: true })}
        </Stage>
      </Section>
      <Callout title={t({ ar: "الكيبورد", en: "Keyboard" })}>
        {t({
          ar: "Tab بيدخل المجموعة على الاختيار الحالي (أو الأول). الأسهم بتنقل وبتختار. في العربي، السهم الشمال بيروح للاختيار اللي بعده، زي ما العين بتقرا. Space بيختار.",
          en: "Tab enters the group on the chosen item (or the first). Arrows move and select. In Arabic, Left goes to the next choice, the way the eye reads. Space selects.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  const [role, setRole] = useState("dispatcher");
  const [verdict, setVerdict] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "دور المستخدم", en: "A user's role" }}
        description={{ ar: "`outline` في شيت دعوة مستخدم.", en: "`outline` in the invite-user sheet." }}
      >
        <Stage className="flex-col items-stretch">
          <div className="max-w-sm">
            <RadioGroup legend={t({ ar: "الدور", en: "Role" })} name="role" variant="outline" value={role} onValueChange={setRole}>
              <Radio value="admin" label={t({ ar: "أدمن", en: "Admin" })} />
              <Radio value="dispatcher" label={t({ ar: "منسق رحلات", en: "Dispatcher" })} />
              <Radio value="viewer" label={t({ ar: "مشاهد", en: "Viewer" })} />
            </RadioGroup>
          </div>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "قرار مع وصف وخطأ", en: "A decision with descriptions and an error" }}
        description={{
          ar: "لما الحفظ يتضغط من غير اختيار: `invalid` على المجموعة و`aria-describedby` للنص اللي بيقول الغلط.",
          en: "When save is pressed with nothing chosen: `invalid` on the group and `aria-describedby` to the text that says what's wrong.",
        }}
      >
        <Stage className="flex-col items-stretch">
          <form
            className="flex max-w-md flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
            }}
          >
            <RadioGroup
              legend={t({ ar: "القرار", en: "Verdict" })}
              variant="outline"
              value={verdict}
              onValueChange={setVerdict}
              invalid={tried && !verdict}
              aria-describedby={tried && !verdict ? "verdict-error" : undefined}
            >
              <Radio value="fraud" label={t({ ar: "تلاعب", en: "Fraud" })} description={t({ ar: "السواق اتسمع والملاحظة لازمة.", en: "The driver was heard; a note is required." })} />
              <Radio value="mechanical" label={t({ ar: "عطل", en: "Mechanical" })} description={t({ ar: "بيفتح أمر صيانة.", en: "Opens a work order." })} />
              <Radio value="ok" label={t({ ar: "سليم", en: "Fine" })} description={t({ ar: "بيقفل التنبيه.", en: "Closes the alert." })} disabled />
            </RadioGroup>
            {tried && !verdict && (
              <p id="verdict-error" className="text-caption text-danger">
                {t({ ar: "اختار قرار.", en: "Pick a verdict." })}
              </p>
            )}
            <Button type="submit" className="self-start">
              {t({ ar: "احفظ", en: "Save" })}
            </Button>
          </form>
        </Stage>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
