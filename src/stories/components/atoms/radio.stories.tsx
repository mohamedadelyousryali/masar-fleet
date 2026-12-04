import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Radio, RadioGroup, RADIO_SIZES, RADIO_VARIANTS, type RadioSize, type RadioVariant } from "@/components/atoms/radio";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › radio. Doc: docs/design-system/03-components/atoms/radio.md.
// One page: pick the properties at the top, the grid shows every state of that pick.

const DESCRIPTION = {
  ar: "اختيار واحد من قايمة قصيرة. `RadioGroup` بيمسك القيمة والكيبورد، و`Radio` اختيار واحد: الدايرة والكلام، والصف كله بيتضغط.",
  en: "Pick one from a short list. `RadioGroup` holds the value and the keyboard; `Radio` is one choice: the mark and its label, and the whole row is the hit area.",
};

const L = (ar: string, en: string) => ({ ar, en });

// Hover and focus drawn without the pointer or the keyboard: the same tokens
// the row and the mark use under :hover and :focus-visible. Written out in
// full so Tailwind sees them.
const DRAWN = {
  hover: {
    off: "[&_[data-slot=radio-mark]]:bg-surface-hover!",
    on: "[&_[data-slot=radio-mark]]:bg-brand-solid-hover!",
  },
  row: "bg-surface-hover",
  focus: "[&_[data-slot=radio-mark]]:focus-ring",
};

const meta = {
  title: "Components/Atoms/radio",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function RadioPage() {
  const [variant, setVariant] = useState<RadioVariant>("ghost");
  const [size, setSize] = useState<RadioSize>("md");
  const [checked, setChecked] = useState(true);
  const [label, setLabel] = useState("Fuel card");
  const [hasDescription, setHasDescription] = useState(false);
  const [description, setDescription] = useState("Paid with the company card");

  // Each specimen is its own group of one choice, so its state stays its own.
  const one = (state: { className?: string; disabled?: boolean; invalid?: boolean }) => (
    <RadioGroup<string | null> aria-label={label} variant={variant} size={size} value={checked ? "a" : null} disabled={state.disabled} invalid={state.invalid}>
      <Radio<string | null> value="a" label={label} description={hasDescription ? description : undefined} className={state.className} />
    </RadioGroup>
  );
  const hover = `${checked ? DRAWN.hover.on : DRAWN.hover.off} ${variant === "outline" && !checked ? DRAWN.row : ""}`;
  return (
    <ComponentPage name="radio" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والحالات كلها تتغير. hover و focused مرسومين بنفس الـ tokens.",
          "Change the properties and every state follows. Hover and focused are drawn with the same tokens."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "variant", kind: "select", options: RADIO_VARIANTS, value: variant, onChange: (v) => setVariant(v as RadioVariant) },
              { name: "size", kind: "select", options: RADIO_SIZES, value: size, onChange: (v) => setSize(v as RadioSize) },
              { name: "checked", kind: "boolean", value: checked, onChange: setChecked },
              { name: "label", kind: "text", value: label, onChange: setLabel },
              { name: "description", kind: "boolean", value: hasDescription, onChange: setHasDescription },
              ...(hasDescription ? [{ name: "text", kind: "text" as const, value: description, onChange: setDescription, nested: true }] : []),
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            <Specimen caption="default">{one({})}</Specimen>
            <Specimen caption="hover">{one({ className: hover })}</Specimen>
            <Specimen caption="focused">{one({ className: DRAWN.focus })}</Specimen>
            <Specimen caption="disabled">{one({ disabled: true })}</Specimen>
            <Specimen caption="error">{one({ invalid: true })}</Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "radio" entry, not a group.
export const Radio_: StoryObj = { name: "radio", render: () => <RadioPage /> };
