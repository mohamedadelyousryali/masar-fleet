import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Switch, SWITCH_CONTROL_POSITIONS, SWITCH_SIZES, type SwitchControlPosition, type SwitchSize } from "@/components/atoms/switch";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › switch. Doc: docs/design-system/03-components/atoms/switch.md.
// One page: pick the properties at the top, the grid shows every state of that pick.

const DESCRIPTION = {
  ar: "بيشغّل أو بيطفي حاجة واحدة على طول، من غير زرار حفظ. لو الاختيار بيتطبق بعد Save، استخدم checkbox.",
  en: "Turns one thing on or off at once, with no Save button. When the choice applies only on submit, use a checkbox.",
};

const L = (ar: string, en: string) => ({ ar, en });

// Hover, pressed and focus drawn without the pointer or the keyboard: the
// same tokens the track uses. With text, className goes on the row, so the
// classes reach into it for the track. Written out in full so Tailwind sees them.
const DRAWN = {
  row: { off: "[&_[data-slot=switch]]:bg-neutral-solid-hover!", on: "[&_[data-slot=switch]]:bg-brand-solid-hover!", focus: "[&_[data-slot=switch]]:focus-ring" },
  track: { off: "bg-neutral-solid-hover!", on: "bg-brand-solid-hover!", focus: "focus-ring" },
};

const meta = {
  title: "Components/Atoms/switch",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function SwitchPage() {
  const [size, setSize] = useState<SwitchSize>("md");
  const [checked, setChecked] = useState(true);
  const [hasLabel, setHasLabel] = useState(true);
  const [label, setLabel] = useState("Trip alerts");
  const [hasDescription, setHasDescription] = useState(false);
  const [description, setDescription] = useState("Tell me when a trip runs late");
  const [hasCount, setHasCount] = useState(false);
  const [count, setCount] = useState("12");
  const [position, setPosition] = useState<SwitchControlPosition>("leading");

  const p = {
    size,
    checked,
    ...(hasLabel
      ? {
          label,
          description: hasDescription ? description : undefined,
          count: hasCount ? count : undefined,
          controlPosition: position,
        }
      : { "aria-label": label }),
  };
  const d = DRAWN[hasLabel ? "row" : "track"];
  const hover = checked ? d.on : d.off;
  return (
    <ComponentPage name="switch" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والحالات كلها تتغير. hover و pressed و focused مرسومين بنفس الـ tokens.",
          "Change the properties and every state follows. Hover, pressed and focused are drawn with the same tokens."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: SWITCH_SIZES, value: size, onChange: (v) => setSize(v as SwitchSize) },
              { name: "checked", kind: "boolean", value: checked, onChange: setChecked },
              { name: "label", kind: "boolean", value: hasLabel, onChange: setHasLabel },
              ...(hasLabel ? [{ name: "text", kind: "text" as const, value: label, onChange: setLabel, nested: true }] : []),
              { name: "description", kind: "boolean", value: hasDescription, onChange: setHasDescription, disabled: !hasLabel },
              ...(hasLabel && hasDescription
                ? [{ name: "text", kind: "text" as const, value: description, onChange: setDescription, nested: true }]
                : []),
              { name: "count", kind: "boolean", value: hasCount, onChange: setHasCount, disabled: !hasLabel },
              ...(hasLabel && hasCount ? [{ name: "number", kind: "text" as const, value: count, onChange: setCount, nested: true }] : []),
              {
                name: "controlPosition",
                kind: "select",
                options: SWITCH_CONTROL_POSITIONS,
                value: position,
                onChange: (v) => setPosition(v as SwitchControlPosition),
                disabled: !hasLabel,
              },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            <Specimen caption="default">
              <Switch {...p} />
            </Specimen>
            <Specimen caption="hover">
              <Switch {...p} className={hover} />
            </Specimen>
            <Specimen caption="pressed">
              <Switch {...p} className={hover} />
            </Specimen>
            <Specimen caption="focused">
              <Switch {...p} className={d.focus} />
            </Specimen>
            <Specimen caption="disabled">
              <Switch {...p} disabled />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "switch" entry, not a group.
export const Switch_: StoryObj = { name: "switch", render: () => <SwitchPage /> };
