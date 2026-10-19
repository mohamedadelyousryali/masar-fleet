import { useId, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/atoms/button";
import { Textarea, TEXTAREA_SIZES, type TextareaSize } from "@/components/atoms/textarea";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › textarea. Doc: docs/design-system/03-components/atoms/textarea.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "خانة نص بأكتر من سطر: ملاحظة، سبب، رد. نفس شكل الـ input، وكل فقرة بتاخد اتجاه أول حرف فيها.",
  en: "A text field for more than one line: a note, a reason, a reply. Same look as input, and each paragraph takes the direction of its first letter.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="textarea" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

/** A fixed-width slot so specimens line up. */
function Slot({ children }: { children: ReactNode }) {
  return <div className="w-64">{children}</div>;
}

type PlaygroundArgs = {
  size: TextareaSize;
  rows: number;
  maxRows: number;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
  placeholder: string;
};

const meta = {
  title: "Components/Atoms/textarea",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", rows: 3, maxRows: 0, invalid: false, disabled: false, readOnly: false, placeholder: "Write what happened" },
  argTypes: {
    size: { control: "inline-radio", options: TEXTAREA_SIZES },
    rows: { control: { type: "number", min: 1, max: 10 }, description: "Lines it shows when empty" },
    maxRows: { control: { type: "number", min: 0, max: 12 }, description: "Grow up to this many lines (0 = fixed, drag to resize)" },
    invalid: { control: "boolean" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    placeholder: { control: "text" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="block">
          <div className="max-w-md">
            <Textarea
              aria-label="Playground"
              size={a.size}
              rows={a.rows}
              maxRows={a.maxRows || undefined}
              invalid={a.invalid}
              disabled={a.disabled}
              readOnly={a.readOnly}
              placeholder={a.placeholder}
            />
          </div>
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
        title={{ ar: "Variants", en: "Variants" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: خانة النص شكل واحد، زي الـ input. الاختيارين هما الطول: ثابت (`rows`، والمستخدم يقدر يشده لتحت) أو بيكبر مع الكلام (`maxRows`).",
          en: "No `variant` or `tone`: a text field has one look, like input. The choice is its height: fixed (`rows`, the user can drag it taller) or growing with the text (`maxRows`).",
        }}
      >
        <Stage>
          <Specimen caption={`rows={3}`} note={{ ar: "ثابت، بيتشد لتحت", en: "fixed, drags taller" }}>
            <Slot>
              <Textarea aria-label="Fixed" rows={3} placeholder="Note" />
            </Slot>
          </Specimen>
          <Specimen caption={`rows={2} maxRows={5}`} note={{ ar: "بيكبر لحد ٥ سطور", en: "grows to 5 lines" }}>
            <Slot>
              <Textarea aria-label="Grows" rows={2} maxRows={5} defaultValue={"Front tyre worn on the inside edge.\nAlignment checked last month."} />
            </Slot>
          </Specimen>
        </Stage>
      </Section>
    </Frame>
  ),
};

const NOTE: Record<TextareaSize, { ar: string; en: string }> = {
  md: { ar: "text-body · فورمز المكتب", en: "text-body · office forms" },
  lg: { ar: "text-body-large · تطبيق السواق", en: "text-body-large · driver app" },
};

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "`md` لفورمز المكتب: `--control-padding-x` على الجناب و`--spacing-2` فوق وتحت. `lg` لتطبيق السواق: نص 16 (عشان iOS مايعملش zoom) و`--spacing-2_5`. الاتنين بـ `rows={2}`.",
          en: "`md` for office forms: `--control-padding-x` at the sides and `--spacing-2` above and below. `lg` for the driver app: 16px text (so iOS doesn't zoom) and `--spacing-2_5`. Both at `rows={2}`.",
        }}
      >
        <Stage>
          {TEXTAREA_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={NOTE[size]}>
              <Slot>
                <Textarea aria-label={size} size={size} rows={2} placeholder="Reason" />
              </Slot>
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

function StatesPage() {
  const t = useT();
  const text = t({ ar: "الكاوتش الأمامي متآكل", en: "Front tyre is worn" });
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "hover وfocused متسابين مرسومين هنا من غير ماوس. الـ focus ring بيظهر كمان مع الضغط بالماوس: خانات النص دايمًا بتطابق `:focus-visible`. مفيش pressed ولا loading.",
          en: "Hover and focused are drawn here without a pointer. The focus ring also shows on a mouse click: text fields always match `:focus-visible`. No pressed or loading state.",
        }}
      >
        <Stage>
          <Specimen caption="default">
            <Slot>
              <Textarea aria-label="default" rows={2} placeholder={t({ ar: "اكتب السبب", en: "Write the reason" })} />
            </Slot>
          </Specimen>
          <Specimen caption="hover" note={{ ar: "border-strong", en: "border-strong" }}>
            <Slot>
              <Textarea aria-label="hover" rows={2} defaultValue={text} className="border-strong" />
            </Slot>
          </Specimen>
          <Specimen caption="focused" note={{ ar: "border-focus + focus-ring", en: "border-focus + focus-ring" }}>
            <Slot>
              <Textarea aria-label="focused" rows={2} defaultValue={text} className="border-focus focus-ring" />
            </Slot>
          </Specimen>
          <Specimen caption="error" note={{ ar: "invalid → aria-invalid", en: "invalid → aria-invalid" }}>
            <Slot>
              <Textarea aria-label="error" rows={2} invalid defaultValue="" placeholder={t({ ar: "اكتب السبب", en: "Write the reason" })} />
            </Slot>
          </Specimen>
          <Specimen caption="disabled">
            <Slot>
              <Textarea aria-label="disabled" rows={2} disabled defaultValue={text} />
            </Slot>
          </Specimen>
          <Specimen caption="readOnly" note={{ ar: "bg-sunken، بيتنسخ", en: "bg-sunken, can be copied" }}>
            <Slot>
              <Textarea aria-label="readOnly" rows={2} readOnly defaultValue={text} />
            </Slot>
          </Specimen>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "اتجاه النص", en: "Text direction" }}
        description={{
          ar: "كل فقرة بتاخد اتجاه أول حرف فيها (`unicode-bidi: plaintext`)، والخانة الفاضية بتفضل على اتجاه الصفحة، فالـ placeholder والمؤشر في مكانهم.",
          en: "Each paragraph takes the direction of its first letter (`unicode-bidi: plaintext`), and an empty field keeps the page's direction, so the placeholder and caret stay where they belong.",
        }}
      >
        <Stage>
          <Specimen caption="empty" note={{ ar: "اتجاه الصفحة", en: "page direction" }}>
            <Slot>
              <Textarea aria-label="empty" rows={3} placeholder={t({ ar: "اكتب ملاحظة", en: "Write a note" })} />
            </Slot>
          </Specimen>
          <Specimen caption="mixed" note={{ ar: "عربي، ثم إنجليزي", en: "Arabic, then English" }}>
            <Slot>
              <Textarea aria-label="mixed" rows={3} defaultValue={"الفرامل بتصفر من ورا.\nBrake pads ordered, ETA 2 days."} />
            </Slot>
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "مفيش عداد حروف", en: "No character counter" })}>
        {t({
          ar: "`maxLength` بيعدّي للـ textarea عادي. العداد والـ hint ورسالة الخطأ مكانهم الـ Field molecule، مش الـ atom.",
          en: "`maxLength` passes through to the textarea. The counter, the hint and the error message belong to the Field molecule, not the atom.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  const id = useId();
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const empty = tried && !reason.trim();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "سبب في فورم المكتب", en: "A reason in an office form" }}
        description={{
          ar: "إلغاء أمر شغل: label فوق، `invalid` و`aria-describedby` لما يتساب فاضي.",
          en: "Cancelling a work order: a label above, `invalid` and `aria-describedby` when it's left empty.",
        }}
      >
        <Stage className="block">
          <form
            className="flex max-w-md flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
            }}
          >
            <label htmlFor={id} className="text-body-strong">
              {t({ ar: "سبب الإلغاء", en: "Reason for cancelling" })}
            </label>
            <Textarea
              id={id}
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              invalid={empty}
              aria-describedby={empty ? `${id}-error` : undefined}
              placeholder={t({ ar: "مثلًا: الورشة قفلت", en: "e.g. the workshop closed" })}
            />
            {empty && (
              <span id={`${id}-error`} className="text-caption text-danger">
                {t({ ar: "اكتب السبب", en: "Write the reason" })}
              </span>
            )}
            <Button type="submit" size="sm" className="self-start">
              {t({ ar: "إلغاء الأمر", en: "Cancel order" })}
            </Button>
          </form>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "ملاحظة في تطبيق السواق", en: "A note in the driver app" }}
        description={{
          ar: "`size=\"lg\"` و`maxRows`: بيكبر مع الكلام بدل ما السواق يشده بصباعه.",
          en: "`size=\"lg\"` and `maxRows`: it grows with the text instead of the driver dragging it with a finger.",
        }}
      >
        <Stage className="block">
          <div className="flex max-w-sm flex-col gap-2 rounded-xl border border-default bg-surface p-3">
            <label htmlFor={`${id}-driver`} className="text-body-large font-medium">
              {t({ ar: "إيه اللي اتعمل؟", en: "What was done?" })}
            </label>
            <Textarea id={`${id}-driver`} size="lg" rows={2} maxRows={6} maxLength={500} required />
          </div>
        </Stage>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
