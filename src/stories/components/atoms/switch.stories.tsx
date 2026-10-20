import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Switch, SWITCH_CONTROL_POSITIONS, SWITCH_SIZES, type SwitchControlPosition, type SwitchSize } from "@/components/atoms/switch";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › switch. Doc: docs/design-system/03-components/atoms/switch.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "بيشغّل أو بيطفي حاجة واحدة على طول، من غير زرار حفظ. لو الاختيار بيتطبق بعد Save، استخدم checkbox.",
  en: "Turns one thing on or off at once, with no Save button. When the choice applies only on submit, use a checkbox.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="switch" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const PX: Record<SwitchSize, string> = { sm: "16 × 28", md: "20 × 36 · 24 × 44", lg: "28 × 52" };

type PlaygroundArgs = {
  size: SwitchSize;
  label: string;
  description: string;
  count: string;
  controlPosition: SwitchControlPosition;
  disabled: boolean;
  defaultChecked: boolean;
};

const meta = {
  title: "Components/Atoms/switch",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", label: "Live tracking", description: "", count: "", controlPosition: "leading", disabled: false, defaultChecked: true },
  argTypes: {
    size: { control: "inline-radio", options: SWITCH_SIZES },
    label: { control: "text", description: "The visible text. From the dictionary" },
    description: { control: "text", description: "A line under the label: what on does" },
    count: { control: "text", description: "A number after the label" },
    controlPosition: { control: "inline-radio", options: SWITCH_CONTROL_POSITIONS },
    disabled: { control: "boolean" },
    defaultChecked: { control: "boolean" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="justify-center">
          <Switch
            key={String(a.defaultChecked)}
            size={a.size}
            label={a.label || undefined}
            aria-label={a.label ? undefined : "Live tracking"}
            description={a.description || undefined}
            count={a.count || undefined}
            controlPosition={a.controlPosition}
            disabled={a.disabled}
            defaultChecked={a.defaultChecked}
            className={a.controlPosition === "trailing" ? "w-72" : undefined}
          />
        </Stage>
      </Section>
    </Frame>
  ),
};

function VariantsPage() {
  const t = useT();
  const label = t({ ar: "إظهار السليم", en: "Show OK" });
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Checked", en: "Checked" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: الـ switch شكل واحد. مطفي: track `bg-neutral-solid`. شغال: `bg-brand-solid` والـ thumb بيروح ناحية النهاية.",
          en: "No `variant` or `tone`: the switch has one look. Off: a `bg-neutral-solid` track. On: `bg-brand-solid`, and the thumb moves to the end side.",
        }}
      >
        <Stage>
          <Specimen caption="checked={false}">
            <Switch defaultChecked={false} label={label} />
          </Specimen>
          <Specimen caption="checked={true}">
            <Switch defaultChecked label={label} />
          </Specimen>
          <Specimen caption={`count="12"`}>
            <Switch size="sm" defaultChecked label={label} count="12" />
          </Specimen>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "مكان الـ switch", en: "Control position" }}
        description={{
          ar: "`leading`: الـ switch قبل الكلام (toolbar، form). `trailing`: في آخر الصف (قايمة settings). مع `description` السطر التاني بيشرح الـ on بيعمل إيه.",
          en: "`leading`: the switch before the text (a toolbar, a form). `trailing`: at the row's end (a settings list). With a `description` the second line says what on does.",
        }}
      >
        <div className="grid gap-4 tablet:grid-cols-2">
          <Stage>
            <Switch
              defaultChecked
              label={t({ ar: "إشعارات الموبايل", en: "Push notifications" })}
              description={t({ ar: "تنبيه على موبايلك لما مستند يقرب يخلص.", en: "An alert on your phone when a document is about to expire." })}
            />
          </Stage>
          <Stage>
            <Switch
              defaultChecked
              controlPosition="trailing"
              className="flex w-full"
              label={t({ ar: "إشعارات الموبايل", en: "Push notifications" })}
              description={t({ ar: "تنبيه على موبايلك لما مستند يقرب يخلص.", en: "An alert on your phone when a document is about to expire." })}
            />
          </Stage>
        </div>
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
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "الـ thumb هو المقاس، والـ track ضعفه وحواليه 2px. `md` هو `--control-icon-size`: أكبر على التابلت والموبايل لوحده. `sm` للـ toolbars، `lg` لتطبيق السواق.",
          en: "The thumb sets the size; the track is two thumbs wide with a 2px rim. `md` is `--control-icon-size`, so it grows on tablet and mobile on its own. `sm` for toolbars, `lg` for the driver app.",
        }}
      >
        <Stage>
          {SWITCH_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${PX[size]} px`, en: `${PX[size]} px` }}>
              <Switch size={size} defaultChecked label={t({ ar: "تتبع مباشر", en: "Live tracking" })} />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  );
}

export const Sizes: StoryObj = { name: "Sizes", render: () => <SizesPage /> };

// Hover, pressed and focused are drawn by forcing the track's state classes
// from outside, so they show without a pointer or a keyboard.
const FORCE = {
  hoverOff: "[&_[data-slot=switch]]:bg-neutral-solid-hover",
  hoverOn: "[&_[data-slot=switch]]:bg-brand-solid-hover",
  focused: "[&_[data-slot=switch]]:focus-ring",
};

function StatesPage() {
  const t = useT();
  const label = t({ ar: "تتبع مباشر", en: "Live tracking" });
  const rows: { caption: string; note?: { ar: string; en: string }; force?: string; checked: boolean; disabled?: boolean }[] = [
    { caption: "default", checked: false },
    { caption: "default", note: { ar: "شغال", en: "on" }, checked: true },
    { caption: "hover · pressed", force: FORCE.hoverOff, checked: false },
    { caption: "hover · pressed", note: { ar: "شغال", en: "on" }, force: FORCE.hoverOn, checked: true },
    { caption: "focused", force: FORCE.focused, checked: true },
    { caption: "disabled", checked: false, disabled: true },
    { caption: "disabled", note: { ar: "شغال", en: "on" }, checked: true, disabled: true },
  ];
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "الـ hover والضغط على أي حتة في الصف بيغمّق الـ track درجة. الـ focus ring بيظهر من الكيبورد بس. مفيش `loading` ولا `error`: الـ switch بيشتغل على طول.",
          en: "Hovering or pressing anywhere on the row darkens the track one step. The focus ring shows on keyboard focus only. No `loading` or `error`: a switch acts at once.",
        }}
      >
        <Stage>
          {rows.map((r, i) => (
            <Specimen key={i} caption={r.caption} note={r.note}>
              <div className={r.force}>
                <Switch defaultChecked={r.checked} disabled={r.disabled} label={label} />
              </div>
            </Specimen>
          ))}
        </Stage>
      </Section>
      <Callout title={t({ ar: "Switch ولا checkbox؟", en: "Switch or checkbox?" })}>
        {t({
          ar: "الـ switch بيغيّر الإعداد في نفس اللحظة. لو فيه زرار Save بعده، أو الاختيار جزء من form بيتبعت، استخدم checkbox.",
          en: "A switch changes the setting the moment it flips. When a Save button follows, or the choice is part of a form that gets submitted, use a checkbox.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  const [all, setAll] = useState(false);
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "في toolbar جدول", en: "In a table toolbar" }}
        description={{
          ar: "`size=\"sm\"` جنب الفلاتر، و`count` بيقول هيظهر كام صف. بيغيّر الـ URL على طول (`?all=1`).",
          en: "`size=\"sm\"` beside the filters, with a `count` of the rows it adds. It changes the URL at once (`?all=1`).",
        }}
      >
        <Stage className="items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-lg border border-default px-2.5 text-caption">{t({ ar: "الفرع", en: "Branch" })}</span>
          <Switch size="sm" checked={all} onCheckedChange={setAll} label={t({ ar: "إظهار السليم", en: "Show OK" })} count={t({ ar: "١٢", en: "12" })} className="px-1" />
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "قايمة إعدادات", en: "A settings list" }}
        description={{
          ar: "`controlPosition=\"trailing\"` والصف كله card. الضغط على أي حتة في الكارت بيقلب الـ switch.",
          en: "`controlPosition=\"trailing\"` with the row as a card. A click anywhere on the card flips the switch.",
        }}
      >
        <div className="flex max-w-lg flex-col gap-3">
          <Switch
            defaultChecked
            controlPosition="trailing"
            label={<span className="font-medium">{t({ ar: "إشعارات الموبايل", en: "Push notifications" })}</span>}
            description={t({ ar: "تنبيه على موبايلك لما مستند يقرب يخلص.", en: "An alert on your phone when a document is about to expire." })}
            className="flex rounded-lg border border-default p-3 transition-colors hover:bg-neutral-subtle/50 has-[[data-checked]]:border-brand/40"
          />
          <Switch
            controlPosition="trailing"
            label={<span className="font-medium">{t({ ar: "جوه التطبيق", en: "In the app" })}</span>}
            description={t({ ar: "الجرس فوق في الشريط.", en: "The bell in the top bar." })}
            className="flex rounded-lg border border-default p-3 transition-colors hover:bg-neutral-subtle/50 has-[[data-checked]]:border-brand/40"
          />
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
