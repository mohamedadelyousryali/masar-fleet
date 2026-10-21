import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Checkbox, CHECKBOX_SIZES, type CheckboxChecked, type CheckboxSize } from "@/components/atoms/checkbox";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › checkbox. Doc: docs/design-system/03-components/atoms/checkbox.md.
// One page: pick the properties at the top, the grid shows every state of that pick.

const DESCRIPTION = {
  ar: "بيشغّل أو بيطفي اختيار واحد مستقل، أو يختار كذا حاجة من لستة. الصف كله (المربع والكلام) بيتضغط، والقيمة بتتبعت مع الفورم.",
  en: "Turns one independent option on or off, or picks several items from a list. The whole row (box and text) is the hit area, and the value is sent with the form.",
};

const L = (ar: string, en: string) => ({ ar, en });
const CHECKED = ["false", "true", "indeterminate"] as const;

// Hover and focus drawn without the pointer or the keyboard: the same tokens
// the box uses under :hover and :focus-visible. With a label, className goes
// on the row, so the classes reach into it for the box.
const DRAWN = {
  row: { off: "[&_[data-slot=checkbox]]:border-brand!", on: "[&_[data-slot=checkbox]]:bg-brand-solid-hover!", focus: "[&_[data-slot=checkbox]]:focus-ring" },
  box: { off: "border-brand!", on: "bg-brand-solid-hover!", focus: "focus-ring" },
};

const meta = {
  title: "Components/Atoms/checkbox",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function CheckboxPage() {
  const [size, setSize] = useState<CheckboxSize>("md");
  const [checked, setChecked] = useState<(typeof CHECKED)[number]>("true");
  const [hasLabel, setHasLabel] = useState(true);
  const [label, setLabel] = useState("Internal workshop");
  const [hasDescription, setHasDescription] = useState(false);
  const [description, setDescription] = useState("Our own garage, not a vendor");

  const value: CheckboxChecked = checked === "indeterminate" ? "indeterminate" : checked === "true";
  const p = {
    size,
    checked: value,
    ...(hasLabel ? { label } : { "aria-label": label }),
    description: hasLabel && hasDescription ? description : undefined,
  };
  const d = DRAWN[hasLabel ? "row" : "box"];
  const hover = value === false ? d.off : d.on;
  return (
    <ComponentPage name="checkbox" level="atoms" status="beta" description={DESCRIPTION}>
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
              { name: "size", kind: "select", options: CHECKBOX_SIZES, value: size, onChange: (v) => setSize(v as CheckboxSize) },
              { name: "checked", kind: "select", options: CHECKED, value: checked, onChange: (v) => setChecked(v as (typeof CHECKED)[number]) },
              { name: "label", kind: "boolean", value: hasLabel, onChange: setHasLabel },
              ...(hasLabel ? [{ name: "text", kind: "text" as const, value: label, onChange: setLabel, nested: true }] : []),
              { name: "description", kind: "boolean", value: hasDescription, onChange: setHasDescription, disabled: !hasLabel },
              ...(hasLabel && hasDescription
                ? [{ name: "text", kind: "text" as const, value: description, onChange: setDescription, nested: true }]
                : []),
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            <Specimen caption="default">
              <Checkbox {...p} />
            </Specimen>
            <Specimen caption="hover">
              <Checkbox {...p} className={hover} />
            </Specimen>
            <Specimen caption="focused">
              <Checkbox {...p} className={d.focus} />
            </Specimen>
            <Specimen caption="disabled">
              <Checkbox {...p} disabled />
            </Specimen>
            <Specimen caption="error">
              <Checkbox {...p} invalid />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "checkbox" entry, not a group.
export const Checkbox_: StoryObj = { name: "checkbox", render: () => <CheckboxPage /> };
