import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SelectMenu } from "@/components/molecules/select-menu";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › select-menu. Doc: docs/design-system/03-components/molecules/select-menu.md.

const DESCRIPTION = {
  ar: "Select بيفتح قايمة الأبلكيشن بدل قايمة المتصفح: [الحالة: الكل ⌄]. الـ label بيتكتب قبل القيمة، و active بيعلّم فلتر شغال (حافة brand).",
  en: "A select that opens the app's own menu instead of the browser's list: [Status: All ⌄]. label prefixes the value; active marks a filter that narrows the data (brand edge).",
};
const L = (ar: string, en: string) => ({ ar, en });
const OPTIONS = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "maintenance", label: "In maintenance" },
  { value: "blocked", label: "Blocked" },
];

const meta = {
  title: "Components/Molecules/select-menu",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function SelectMenuPage() {
  const [value, setValue] = useState("all");
  const [hasLabel, setHasLabel] = useState(true);
  const [label, setLabel] = useState("Status");
  const p = { value, options: OPTIONS, onChange: setValue, label: hasLabel ? label : undefined, ariaLabel: label };
  return (
    <ComponentPage name="select-menu" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L("غيّر الـ properties، والصف كله يتغير. اختار قيمة من أي واحد والباقي يتغير معاه. active بيتشغل لوحده لما القيمة مش «الكل».", "Change the properties and the whole row follows. Pick a value in any of them and the rest follow. active turns on by itself when the value isn't \"All\".")}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "value", kind: "select", options: OPTIONS.map((o) => o.value), value, onChange: setValue },
              { name: "label", kind: "boolean", value: hasLabel, onChange: setHasLabel },
              ...(hasLabel ? [{ name: "text", kind: "text" as const, value: label, onChange: setLabel, nested: true }] : []),
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-2 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-4">
            <Specimen caption="default"><SelectMenu {...p} active={value !== "all"} /></Specimen>
            <Specimen caption="hover"><SelectMenu {...p} active={value !== "all"} className="border-strong bg-surface-hover" /></Specimen>
            <Specimen caption="focused"><SelectMenu {...p} active={value !== "all"} className="border-focus focus-ring" /></Specimen>
            <Specimen caption="disabled"><SelectMenu {...p} disabled /></Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const SelectMenu_: StoryObj = { name: "select-menu", render: () => <SelectMenuPage /> };
