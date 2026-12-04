import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Clock, Fuel, MapPin, TriangleAlert, Wrench } from "lucide-react";
import { FilterChip } from "@/components/atoms/filter-chip";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › filter-chip. Doc: docs/design-system/03-components/atoms/filter-chip.md.
// One page: pick the properties, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "Pill بيشغّل أو بيطفي فلتر واحد: «صيانة وقائية»، «الخريطة الحية». كذا chip جنب بعض بيفلتروا نفس اللستة. للتبديل بين views استخدم `segmented`.",
  en: "A pill that turns one filter on or off: \"Preventive maintenance\", \"Live map\". Several chips side by side filter one list. To switch views, use `segmented`.",
};

const L = (ar: string, en: string) => ({ ar, en });

// The icons to pick from, like Figma's instance swap. None point a direction.
const ICONS = { wrench: <Wrench />, fuel: <Fuel />, clock: <Clock />, alert: <TriangleAlert />, pin: <MapPin /> };
type IconName = keyof typeof ICONS;
const ICON_NAMES = Object.keys(ICONS) as IconName[];

// Hover and pressed drawn without the pointer: the same tokens the chip uses
// under :hover and :active. An active chip keeps its tint.
const DRAWN = {
  off: { hover: "bg-surface-hover text-default", pressed: "bg-surface-pressed text-default" },
  on: { hover: "", pressed: "" },
};

const meta = {
  title: "Components/Atoms/filter-chip",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function FilterChipPage() {
  const [active, setActive] = useState(false);
  const [icon, setIcon] = useState(true);
  const [iconName, setIconName] = useState<IconName>("wrench");
  const [label, setLabel] = useState("Preventive");

  const d = DRAWN[active ? "on" : "off"];
  const children = (
    <>
      {icon && ICONS[iconName]}
      {label}
    </>
  );
  return (
    <ComponentPage name="filter-chip" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. hover و pressed مرسومين بنفس الـ tokens. اضغط على أي chip في الصف وهيتقلب on أو off.",
          "Change the properties and the whole row follows. Hover and pressed are drawn with the same tokens. Press any chip in the row and it turns on or off."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "active", kind: "boolean", value: active, onChange: setActive },
              { name: "leadingIcon", kind: "boolean", value: icon, onChange: setIcon },
              ...(icon
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: iconName, onChange: (v: string) => setIconName(v as IconName), nested: true }]
                : []),
              { name: "label", kind: "text", value: label, onChange: setLabel },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-2 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-3">
            <Specimen caption="default">
              <FilterChip active={active} onClick={() => setActive(!active)}>{children}</FilterChip>
            </Specimen>
            <Specimen caption="hover">
              <FilterChip active={active} className={d.hover} onClick={() => setActive(!active)}>{children}</FilterChip>
            </Specimen>
            <Specimen caption="pressed">
              <FilterChip active={active} className={d.pressed} onClick={() => setActive(!active)}>{children}</FilterChip>
            </Specimen>
            <Specimen caption="focused">
              <FilterChip active={active} className="focus-ring!" onClick={() => setActive(!active)}>{children}</FilterChip>
            </Specimen>
            <Specimen caption="disabled">
              <FilterChip active={active} disabled>{children}</FilterChip>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "filter-chip" entry, not a group.
export const FilterChip_: StoryObj = { name: "filter-chip", render: () => <FilterChipPage /> };
