import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, Plus } from "lucide-react";
import { Button, BUTTON_SIZES, BUTTON_VARIANTS, type ButtonSize, type ButtonVariant } from "@/components/atoms/button";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › button. Doc: docs/design-system/03-components/atoms/button.md.
// One page: pick the properties in Controls, the row shows every state of that pick.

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
};

type Args = {
  variant: ButtonVariant;
  size: ButtonSize;
  iconOnly: boolean;
  leadingIcon: boolean;
  trailingIcon: boolean;
  label: string;
};

const meta = {
  title: "Components/Atoms/button",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Button_: StoryObj<Args> = {
  name: "Button",
  args: { variant: "primary", size: "md", iconOnly: false, leadingIcon: true, trailingIcon: false, label: "Save" },
  argTypes: {
    variant: { control: "select", options: BUTTON_VARIANTS },
    size: { control: "inline-radio", options: BUTTON_SIZES },
    iconOnly: { control: "boolean", description: "Square, the label becomes the aria-label" },
    leadingIcon: { control: "boolean" },
    trailingIcon: { control: "boolean" },
    label: { control: "text" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => {
    const p = {
      variant: a.variant,
      size: a.size,
      ...(a.iconOnly
        ? { iconOnly: true as const, "aria-label": a.label, children: <Plus /> }
        : {
            leadingIcon: a.leadingIcon ? <Plus /> : undefined,
            trailingIcon: a.trailingIcon ? <ArrowRight className="rtl:-scale-x-100" /> : undefined,
            children: a.label,
          }),
    };
    const d = DRAWN[a.variant];
    return (
      <ComponentPage name="button" level="atoms" status="beta" description={DESCRIPTION}>
        <Section
          n="01"
          title={L("كل الحالات", "Every state")}
          description={L(
            "غيّر الـ properties من Controls تحت، والصف كله يتغير. hover و pressed مرسومين بنفس الـ tokens.",
            "Change the properties in Controls below and the whole row follows. Hover and pressed are drawn with the same tokens."
          )}
        >
          <Stage>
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
        </Section>
      </ComponentPage>
    );
  },
};
