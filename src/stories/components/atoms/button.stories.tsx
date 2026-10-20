import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, Camera, Download, MoreHorizontal, Play, Plus, Trash } from "lucide-react";
import {
  Button,
  BUTTON_MATRIX,
  BUTTON_SIZES,
  BUTTON_TONES,
  BUTTON_VARIANTS,
  type ButtonSize,
  type ButtonTone,
  type ButtonVariant,
} from "@/components/atoms/button";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Mono, Panel, Section, TABLE_HEAD } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › button. Doc: docs/design-system/03-components/atoms/button.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "بيعمل action: يحفظ، يبعت، يفتح، يمسح. `variant` بيقول قد إيه هو عالي، `tone` بيقول معناه. للتنقل لصفحة تانية استخدم `buttonVariants` على `<Link>`.",
  en: "Runs an action: save, send, open, delete. `variant` says how loud it is, `tone` says what it means. To go to another page, put `buttonVariants` on a `<Link>`.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="button" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const PX: Record<ButtonSize, string> = { xs: "24", sm: "28", md: "32 · 40 · 44", lg: "40 · 44 · 48", xl: "56" };
const L = (ar: string, en: string) => ({ ar, en });

type PlaygroundArgs = {
  variant: ButtonVariant;
  tone: ButtonTone;
  size: ButtonSize;
  iconOnly: boolean;
  leadingIcon: boolean;
  trailingIcon: boolean;
  loading: boolean;
  disabled: boolean;
  label: string;
};

const meta = {
  title: "Components/Atoms/button",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { variant: "solid", tone: "brand", size: "md", iconOnly: false, leadingIcon: true, trailingIcon: false, loading: false, disabled: false, label: "Add vehicle" },
  argTypes: {
    variant: { control: "inline-radio", options: BUTTON_VARIANTS },
    tone: { control: "inline-radio", options: BUTTON_TONES, description: "A tone the variant doesn't have falls back to its default (see Variants)" },
    size: { control: "inline-radio", options: BUTTON_SIZES },
    iconOnly: { control: "boolean", description: "Square, the label becomes the aria-label" },
    leadingIcon: { control: "boolean" },
    trailingIcon: { control: "boolean" },
    loading: { control: "boolean" },
    disabled: { control: "boolean" },
    label: { control: "text" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={L("جرّب", "Try it")} description={L("غيّر الـ props من Controls تحت.", "Change the props in Controls below.")}>
        <Stage className="justify-center">
          {a.iconOnly ? (
            <Button variant={a.variant} tone={a.tone} size={a.size} loading={a.loading} disabled={a.disabled} iconOnly aria-label={a.label}>
              <Plus />
            </Button>
          ) : (
            <Button
              variant={a.variant}
              tone={a.tone}
              size={a.size}
              loading={a.loading}
              disabled={a.disabled}
              leadingIcon={a.leadingIcon ? <Plus /> : undefined}
              trailingIcon={a.trailingIcon ? <ArrowRight className="rtl:-scale-x-100" /> : undefined}
            >
              {a.label}
            </Button>
          )}
        </Stage>
      </Section>
    </Frame>
  ),
};

const USE: Record<string, { ar: string; en: string }> = {
  "solid/brand": L("الـ action الأساسي في الشاشة، واحد بس", "The main action on the screen, only one"),
  "solid/danger": L("تأكيد حاجة مش بترجع، جوه dialog", "Confirming something that can't be undone, inside a dialog"),
  "solid/success": L("السواق: «اتسلّمت»، «استلمت العربية»", "Driver: Delivered, Collected"),
  "subtle/neutral": L("action تاني جنب الأساسي، أو اختيار مفعّل", "A second action next to the main one, or a selected choice"),
  "subtle/danger": L("مسح أو إلغاء في صف أو form", "Delete or cancel in a row or form"),
  "outline/neutral": L("actions عادية: تصدير، تعديل، رجوع", "Everyday actions: export, edit, back"),
  "ghost/neutral": L("toolbars، إغلاق، «إلغاء» جنب «حفظ»", "Toolbars, close, Cancel next to Save"),
  "link/brand": L("action جوه جملة", "An action inside a sentence"),
};

function VariantsPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={L("Variant × tone", "Variant × tone")}
        description={L(
          "كل variant ليه الـ tones اللي ليها معنى بس؛ أول tone هو الـ default. `<Button>` = solid/brand و`<Button variant=\"outline\">` = outline/neutral.",
          "Each variant has only the tones that make sense; the first is its default. `<Button>` is solid/brand and `<Button variant=\"outline\">` is outline/neutral."
        )}
      >
        <div className="space-y-4">
          {BUTTON_VARIANTS.map((v) => (
            <Stage key={v}>
              {BUTTON_MATRIX[v].map((tone) => (
                <Specimen key={tone} caption={`${v} · ${tone}`} note={USE[`${v}/${tone}`]}>
                  <Button variant={v} tone={tone} leadingIcon={v === "link" ? undefined : tone === "danger" ? <Trash /> : <Plus />}>
                    {tone === "danger" ? t(L("مسح", "Delete")) : t(L("إضافة مركبة", "Add vehicle"))}
                  </Button>
                </Specimen>
              ))}
            </Stage>
          ))}
        </div>
      </Section>
      <Section n="02" title={L("المصفوفة", "The matrix")} description={L("— يعني الـ pair دي مش موجودة: tone مش موجود بيرجع للـ default.", "— means the pair doesn't exist: a missing tone falls back to the default.")}>
        <Panel>
          <table className="w-full text-body">
            <thead className={TABLE_HEAD}>
              <tr>
                <th className="px-3 py-2 text-start">variant</th>
                {BUTTON_TONES.map((tone) => (
                  <th key={tone} className="px-3 py-2 text-start">
                    {tone}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BUTTON_VARIANTS.map((v) => (
                <tr key={v} className="border-t border-subtle">
                  <td className="px-3 py-2">
                    <Mono>{v}</Mono>
                  </td>
                  {BUTTON_TONES.map((tone) => {
                    const tones: readonly ButtonTone[] = BUTTON_MATRIX[v];
                    return (
                      <td key={tone} className="px-3 py-2 text-secondary">
                        {tones.includes(tone) ? (tones[0] === tone ? t(L("✓ default", "✓ default")) : "✓") : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </Section>
    </Frame>
  );
}

export const Variants: StoryObj = { name: "Variants", render: () => <VariantsPage /> };

function SizesPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={L("Sizes", "Sizes")}
        description={L(
          "`md` و`lg` من `--control-height` و`--control-height-lg`، فبيكبروا لوحدهم على التابلت والموبايل. `xs` و`sm` أصغر من الصباع، فمساحة اللمس بتكبر لـ `--control-touch-target` من غير ما الشكل يتغير.",
          "`md` and `lg` read `--control-height` and `--control-height-lg`, so they grow on tablets and phones on their own. `xs` and `sm` are smaller than a finger, so their hit area grows to `--control-touch-target` without changing the look."
        )}
      >
        <div className="space-y-4">
          <Stage>
            {BUTTON_SIZES.map((size) => (
              <Specimen key={size} caption={`size="${size}"`} note={L(`${PX[size]} px`, `${PX[size]} px`)}>
                <Button size={size} leadingIcon={<Download />}>
                  {t(L("تصدير", "Export"))}
                </Button>
              </Specimen>
            ))}
          </Stage>
          <Stage>
            {BUTTON_SIZES.map((size) => (
              <Specimen key={size} caption={`iconOnly · ${size}`}>
                <Button size={size} variant="outline" iconOnly aria-label={t(L("المزيد", "More"))}>
                  <MoreHorizontal />
                </Button>
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </Frame>
  );
}

export const Sizes: StoryObj = { name: "Sizes", render: () => <SizesPage /> };

// Hover and pressed drawn without the pointer: the same tokens the component
// uses under :hover and :active.
const DRAWN: Record<string, { hover: string; pressed: string }> = {
  "solid/brand": { hover: "bg-brand-solid-hover", pressed: "bg-brand-solid-hover" },
  "subtle/neutral": { hover: "bg-surface-pressed", pressed: "bg-surface-pressed" },
  "outline/neutral": { hover: "border-strong bg-surface-hover", pressed: "bg-surface-pressed" },
  "ghost/neutral": { hover: "bg-surface-hover", pressed: "bg-surface-pressed" },
  "subtle/danger": { hover: "bg-danger-subtle-hover", pressed: "bg-danger-subtle-hover" },
};

function StatesPage() {
  const t = useT();
  const label = t(L("حفظ", "Save"));
  return (
    <Frame>
      <Section
        n="01"
        title={L("States", "States")}
        description={L(
          "hover و pressed مرسومين هنا بنفس الـ tokens. focused بيظهر بالكيبورد بس. disabled بـ `--color-text-disabled` من غير opacity. loading بيحافظ على العرض وبيفضل يتعمله focus.",
          "Hover and pressed are drawn here with the same tokens. Focused shows on keyboard focus only. Disabled uses `--color-text-disabled`, no opacity. Loading keeps the width and stays focusable."
        )}
      >
        <div className="space-y-4">
          {Object.entries(DRAWN).map(([look, d]) => {
            const [variant, tone] = look.split("/") as [ButtonVariant, ButtonTone];
            const p = { variant, tone, leadingIcon: <Plus /> };
            return (
              <Stage key={look}>
                <Specimen caption={`${look} · default`}>
                  <Button {...p}>{label}</Button>
                </Specimen>
                <Specimen caption="hover">
                  <Button {...p} className={d.hover}>
                    {label}
                  </Button>
                </Specimen>
                <Specimen caption="pressed">
                  <Button {...p} className={d.pressed}>
                    {label}
                  </Button>
                </Specimen>
                <Specimen caption="focused">
                  <Button {...p} className="focus-ring!">
                    {label}
                  </Button>
                </Specimen>
                <Specimen caption="disabled">
                  <Button {...p} disabled>
                    {label}
                  </Button>
                </Specimen>
                <Specimen caption="loading">
                  <Button {...p} loading>
                    {label}
                  </Button>
                </Specimen>
                <Specimen caption="loading · no icon">
                  <Button variant={variant} tone={tone} loading>
                    {label}
                  </Button>
                </Specimen>
              </Stage>
            );
          })}
        </div>
      </Section>
      <Callout title={t(L("ليه مفيش opacity؟", "Why no opacity?"))}>
        {t(
          L(
            "`opacity-50` كان بيبهّت الـ focus ring كمان، وبيخلي التباين يعتمد على اللي ورا الزرار. الـ disabled tokens ثابتة في Light و Dark.",
            "`opacity-50` also faded the focus ring and made the contrast depend on whatever sits behind the button. The disabled tokens are fixed in Light and Dark."
          )
        )}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={L("Footer لـ form", "A form footer")}
        description={L("action أساسي واحد، و«إلغاء» ghost جنبه.", "One main action, with a ghost Cancel next to it.")}
      >
        <Stage className="justify-end">
          <Button variant="ghost">{t(L("إلغاء", "Cancel"))}</Button>
          <Button loading>{t(L("حفظ الورشة", "Save workshop"))}</Button>
        </Stage>
      </Section>
      <Section
        n="02"
        title={L("شاشة السواق", "A driver screen")}
        description={L("`xl` بعرض الشاشة للـ action الرئيسي، `lg` outline للاختيار التاني.", "`xl` at full width for the main action, `lg` outline for the second choice.")}
      >
        <div className="mx-auto flex max-w-sm flex-col gap-2 rounded-2xl border border-default bg-page p-4">
          <Button size="xl" className="w-full" leadingIcon={<Play className="rtl:-scale-x-100" />}>
            {t(L("ابدأ الرحلة", "Start trip"))}
          </Button>
          <Button size="xl" tone="success" className="w-full" leadingIcon={<Camera />}>
            {t(L("اتسلّمت", "Delivered"))}
          </Button>
          <Button variant="outline" size="lg" className="w-full">
            {t(L("مقدرتش أسلّم", "Couldn't deliver"))}
          </Button>
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
