import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ListRow } from "@/components/molecules/list-row";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Molecules › list-row. Doc: docs/design-system/03-components/molecules/list-row.md.

const DESCRIPTION = {
  ar: "صف واحد تدوس عليه جوه list: إشعار في الجرس، عربية في الـ picker. الصف كله هو الـ target.",
  en: "One tappable row inside a list: a notification in the bell, a vehicle in a picker. The whole row is the target.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/list-row",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ListRowPage() {
  const [label, setLabel] = useState("Truck 12 · Riyadh depot");
  const row = (extra?: string, props: { selected?: boolean; unread?: boolean; disabled?: boolean } = {}) => (
    <div className="w-72 overflow-hidden rounded-lg border bg-surface">
      <ListRow {...props} className={extra}>{label}</ListRow>
    </div>
  );
  return (
    <ComponentPage name="list-row" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("كل الحالات", "Every state")} description={L("الحالة مرسومة بنفس الـ tokens.", "Each state drawn with the same tokens.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls controls={[{ name: "label", kind: "text", value: label, onChange: setLabel }]} />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 content-center justify-items-center gap-y-8 tablet:grid-cols-2">
            <Specimen caption="default">{row()}</Specimen>
            <Specimen caption="hover">{row("bg-surface-hover")}</Specimen>
            <Specimen caption="focused">{row(cn("bg-surface-hover focus-ring-inset!"))}</Specimen>
            <Specimen caption="selected">{row(undefined, { selected: true })}</Specimen>
            <Specimen caption="unread">{row(undefined, { unread: true })}</Specimen>
            <Specimen caption="disabled">{row(undefined, { disabled: true })}</Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const ListRow_: StoryObj = { name: "list-row", render: () => <ListRowPage /> };
