import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "@/components/atoms/input";
import { Field } from "@/components/molecules/field";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › field. Doc: docs/design-system/03-components/molecules/field.md.
// One page: pick the properties, the row shows every state of the field.

const DESCRIPTION = {
  ar: "Label فوق الخانة، وتحتها hint أو رسالة الغلط. الـ field كله `<label>`، فالضغط على الكلمة بيعمل focus على الخانة. لمجموعة اختيارات (chips، radios) استخدم `FieldGroup`.",
  en: "A label over its control, then a hint or the error. The whole field is a `<label>`, so a click on the label focuses the control. For a group of choices (chips, radios) use `FieldGroup`.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/field",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function FieldPage() {
  const [label, setLabel] = useState("Email");
  const [hint, setHint] = useState(true);
  const [hintText, setHintText] = useState("The one you sign in with");
  const [action, setAction] = useState(false);
  const [error, setError] = useState("Enter a valid email");
  const act = action ? <a href="#" className="text-caption text-brand hover:underline">Forgot?</a> : undefined;
  const h = hint ? hintText : undefined;
  return (
    <ComponentPage name="field" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. الـ hint بيستخبى لما يظهر غلط. action لينك صغير في آخر سطر الـ label.",
          "Change the properties and the whole row follows. The hint hides while there is an error. action is a small link at the end of the label row."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "label", kind: "text", value: label, onChange: setLabel },
              { name: "hint", kind: "boolean", value: hint, onChange: setHint },
              ...(hint ? [{ name: "text", kind: "text" as const, value: hintText, onChange: setHintText, nested: true }] : []),
              { name: "action", kind: "boolean", value: action, onChange: setAction },
              { name: "error text", kind: "text", value: error, onChange: setError },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 items-start gap-x-6 gap-y-8 tablet:grid-cols-2">
            <Specimen caption="default">
              <div className="w-60"><Field label={label} hint={h} action={act}><Input placeholder="name@company.sa" /></Field></div>
            </Specimen>
            <Specimen caption="focused">
              <div className="w-60"><Field label={label} hint={h} action={act}><Input placeholder="name@company.sa" className="border-focus focus-ring" /></Field></div>
            </Specimen>
            <Specimen caption="error">
              <div className="w-60"><Field label={label} hint={h} action={act} error={error}><Input defaultValue="ahmed@" invalid /></Field></div>
            </Specimen>
            <Specimen caption="disabled">
              <div className="w-60"><Field label={label} hint={h} action={act}><Input placeholder="name@company.sa" disabled /></Field></div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Field_: StoryObj = { name: "field", render: () => <FieldPage /> };
