import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Spinner, SPINNER_SIZES, type SpinnerSize } from "@/components/atoms/spinner";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › spinner. Doc: docs/design-system/03-components/atoms/spinner.md.
// One page: pick the properties, the row shows the pick in every tone. A
// spinner isn't interactive, so it has no hover, pressed or focused state.

const DESCRIPTION = {
  ar: "بيقول إن فيه حاجة بتحمّل ومش عارفين هتاخد قد إيه. جوه زرار استخدم `loading` بتاع الـ `button`، ولو عارف شكل اللي جاي استخدم `skeleton`.",
  en: "Says something is loading and we don't know how long it takes. Inside a button use the `button`'s `loading`; when you know the shape of what is coming, use `skeleton`.",
};

const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Atoms/spinner",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function SpinnerPage() {
  const [size, setSize] = useState<SpinnerSize>("lg");
  const [hasLabel, setHasLabel] = useState(true);
  const [label, setLabel] = useState("Loading drivers");

  const a11y = hasLabel ? { label } : { decorative: true as const };
  return (
    <ComponentPage name="spinner" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الـ tones", "Every tone")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. current بياخد لون الكلام اللي حواليه، فبيبان على أي خلفية: جربه على الـ brand fill. label هو اللي بيتقري لقارئ الشاشة؛ لو اتقفل الـ spinner بيبقى decorative، ولازم الأب يقول إنه busy.",
          "Change the properties and the whole row follows. current takes the color of the text around it, so it reads on any fill: see it on the brand fill. label is what a screen reader hears; turned off, the spinner is decorative and its parent must say it is busy."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: SPINNER_SIZES, value: size, onChange: (v) => setSize(v as SpinnerSize) },
              { name: "label", kind: "boolean", value: hasLabel, onChange: setHasLabel },
              ...(hasLabel ? [{ name: "text", kind: "text" as const, value: label, onChange: setLabel, nested: true }] : []),
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-2 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-4">
            <Specimen caption="current">
              <span className="text-default">
                <Spinner size={size} {...a11y} />
              </span>
            </Specimen>
            <Specimen caption="current" note={L("على brand fill", "on brand fill")}>
              <span className="grid size-14 place-items-center rounded-lg bg-brand-solid text-on-brand">
                <Spinner size={size} {...a11y} />
              </span>
            </Specimen>
            <Specimen caption="brand">
              <Spinner size={size} tone="brand" {...a11y} />
            </Specimen>
            <Specimen caption="neutral">
              <Spinner size={size} tone="neutral" {...a11y} />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "spinner" entry, not a group.
export const Spinner_: StoryObj = { name: "spinner", render: () => <SpinnerPage /> };
