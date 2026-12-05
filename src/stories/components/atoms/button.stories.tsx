import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, Check, Download, Plus, Search, Trash } from "lucide-react";
import { Button, BUTTON_SIZES, BUTTON_VARIANTS, type ButtonSize, type ButtonVariant } from "@/components/atoms/button";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › button. Doc: docs/design-system/03-components/atoms/button.md.
// One page: pick the properties at the top, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "بيعمل action: يحفظ، يبعت، يفتح، يمسح. `variant` واحد بيقول قد إيه هو عالي ومعناه إيه. للتنقل لصفحة تانية استخدم `buttonVariants` على `<Link>`.",
  en: "Runs an action: save, send, open, delete. One `variant` says how loud it is and what it means. To go to another page, put `buttonVariants` on a `<Link>`.",
};

const L = (ar: string, en: string) => ({ ar, en });

// Hover and pressed drawn without the pointer: the same tokens the component
// uses under :hover and :active.
const DRAWN: Record<ButtonVariant, { hover: string; pressed: string }> = {
  primary: { hover: "bg-brand-solid-hover", pressed: "bg-brand-solid-hover" },
  secondary: { hover: "border-strong bg-surface-hover", pressed: "bg-surface-pressed" },
  ghost: { hover: "bg-surface-hover", pressed: "bg-surface-pressed" },
  danger: { hover: "bg-danger-solid-hover", pressed: "bg-danger-solid-hover" },
  info: { hover: "bg-info-solid-hover", pressed: "bg-info-solid-hover" },
  success: { hover: "bg-success-solid-hover", pressed: "bg-success-solid-hover" },
  warning: { hover: "bg-warning-solid-hover", pressed: "bg-warning-solid-hover" },
  link: { hover: "underline", pressed: "underline" },
  text: { hover: "text-default underline", pressed: "text-default underline" },
  inverse: { hover: "bg-current/10", pressed: "bg-current/20" },
};

const meta = {
  title: "Components/Atoms/button",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// The icons to pick from, like Figma's instance swap: a switch shows the
// slot, then a picker chooses its icon. ArrowRight points a direction, so it
// flips in Arabic; the others never do.
const ICONS = {
  plus: <Plus />,
  download: <Download />,
  search: <Search />,
  check: <Check />,
  trash: <Trash />,
  arrow: <ArrowRight className="rtl:-scale-x-100" />,
};
type IconName = keyof typeof ICONS;
const ICON_NAMES = Object.keys(ICONS) as IconName[];

function ButtonPage() {
  const [variant, setVariant] = useState<ButtonVariant>("primary");
  const [size, setSize] = useState<ButtonSize>("md");
  const [iconOnly, setIconOnly] = useState(false);
  const [leading, setLeading] = useState(true);
  const [leadingName, setLeadingName] = useState<IconName>("plus");
  const [trailing, setTrailing] = useState(false);
  const [trailingName, setTrailingName] = useState<IconName>("arrow");
  const [label, setLabel] = useState("Save");

  const p = {
    variant,
    size,
    ...(iconOnly
      ? { iconOnly: true as const, "aria-label": label, children: ICONS[leadingName] }
      : {
          leadingIcon: leading ? ICONS[leadingName] : undefined,
          trailingIcon: trailing ? ICONS[trailingName] : undefined,
          children: label,
        }),
  };
  const d = DRAWN[variant];
  return (
    <ComponentPage name="button" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. hover و pressed مرسومين بنفس الـ tokens. لما تفتح أيقونة بيظهر تحتها تختار أنهي أيقونة. icon only بيقفل الـ label والأيقونات وبيسألك عن أيقونة الزرار.",
          "Change the properties and the whole row follows. Hover and pressed are drawn with the same tokens. Turning an icon on shows a picker under it. Icon only turns off the label and the icons and asks for the button icon."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "variant", kind: "select", options: BUTTON_VARIANTS, value: variant, onChange: (v) => setVariant(v as ButtonVariant) },
              { name: "size", kind: "select", options: BUTTON_SIZES, value: size, onChange: (v) => setSize(v as ButtonSize) },
              { name: "iconOnly", kind: "boolean", value: iconOnly, onChange: setIconOnly },
              ...(iconOnly
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: leadingName, onChange: (v: string) => setLeadingName(v as IconName), nested: true }]
                : []),
              { name: "leadingIcon", kind: "boolean", value: leading, onChange: setLeading, disabled: iconOnly },
              ...(leading && !iconOnly
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: leadingName, onChange: (v: string) => setLeadingName(v as IconName), nested: true }]
                : []),
              { name: "trailingIcon", kind: "boolean", value: trailing, onChange: setTrailing, disabled: iconOnly },
              ...(trailing && !iconOnly
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: trailingName, onChange: (v: string) => setTrailingName(v as IconName), nested: true }]
                : []),
              { name: "label", kind: "text", value: label, onChange: setLabel, disabled: iconOnly },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            <Specimen caption="default">
              <Button {...p} />
            </Specimen>
            <Specimen caption="hover">
              <Button {...p} className={d.hover} />
            </Specimen>
            <Specimen caption="pressed">
              <Button {...p} className={d.pressed} />
            </Specimen>
            <Specimen caption="focused">
              <Button {...p} className="focus-ring!" />
            </Specimen>
            <Specimen caption="disabled">
              <Button {...p} disabled />
            </Specimen>
            <Specimen caption="loading">
              <Button {...p} loading />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "button" entry, not a group.
export const Button_: StoryObj = { name: "button", render: () => <ButtonPage /> };
