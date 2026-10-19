import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/atoms/button";
import { Checkbox, CHECKBOX_SIZES, type CheckboxChecked, type CheckboxSize } from "@/components/atoms/checkbox";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › checkbox. Doc: docs/design-system/03-components/atoms/checkbox.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "بيشغّل أو بيطفي اختيار واحد مستقل، أو يختار كذا حاجة من لستة. الصف كله (المربع والكلام) بيتضغط، والقيمة بتتبعت مع الفورم.",
  en: "Turns one independent option on or off, or picks several items from a list. The whole row (box and text) is the hit area, and the value is sent with the form.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="checkbox" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const VALUES: CheckboxChecked[] = [false, true, "indeterminate"];
const PX: Record<CheckboxSize, string> = { sm: "14", md: "16 · 20", lg: "20" };
const show = (v: CheckboxChecked) => (typeof v === "string" ? `"${v}"` : String(v));

type CheckedArg = "false" | "true" | "indeterminate";
type PlaygroundArgs = { checked: CheckedArg; size: CheckboxSize; label: string; description: string; invalid: boolean; disabled: boolean };

const meta = {
  title: "Components/Atoms/checkbox",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PlaygroundPage(a: PlaygroundArgs) {
  const fromArg: CheckboxChecked = a.checked === "indeterminate" ? "indeterminate" : a.checked === "true";
  const [value, setValue] = useState<CheckboxChecked>(fromArg);
  const [seen, setSeen] = useState(fromArg);
  // Follow the control when it changes; a click on the box changes it too.
  if (seen !== fromArg) {
    setSeen(fromArg);
    setValue(fromArg);
  }
  return (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت، أو اضغط على الصف.", en: "Change the props in Controls below, or click the row." }}>
        <Stage className="justify-center">
          <Checkbox
            checked={value}
            onCheckedChange={setValue}
            size={a.size}
            label={a.label || undefined}
            aria-label={a.label ? undefined : "Checkbox"}
            description={a.description || undefined}
            invalid={a.invalid}
            disabled={a.disabled}
          />
        </Stage>
      </Section>
    </Frame>
  );
}

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { checked: "false", size: "md", label: "Share with the team", description: "Everyone in your branch can open it.", invalid: false, disabled: false },
  argTypes: {
    checked: { control: "inline-radio", options: ["false", "true", "indeterminate"] },
    size: { control: "inline-radio", options: CHECKBOX_SIZES },
    label: { control: "text", description: "Empty = no label (the box alone, with aria-label)" },
    description: { control: "text", description: "Helper line under the label" },
    invalid: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => <PlaygroundPage {...a} />,
};

export const Variants: StoryObj = {
  name: "Variants",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Checked", en: "Checked" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: الـ checkbox شكل واحد بلون البراند. اللي بيتغير هو `checked`: `false` · `true` · `\"indeterminate\"` (بعض اللي تحته متعلّم).",
          en: "No `variant` or `tone`: the checkbox has one look, in the brand color. What changes is `checked`: `false` · `true` · `\"indeterminate\"` (some of the items under it are on).",
        }}
      >
        <Stage>
          {VALUES.map((v) => (
            <Specimen key={String(v)} caption={`checked={${show(v)}}`}>
              <Checkbox checked={v} aria-label={String(v)} />
            </Specimen>
          ))}
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "بكلام وبدون", en: "With and without text" }}
        description={{
          ar: "`label` و`description` اختياريين. من غير `label` لازم `aria-label`، والمربع بيكبّر مساحة اللمس لوحده.",
          en: "`label` and `description` are optional. Without a `label`, give `aria-label`; the box grows its touch area on its own.",
        }}
      >
        <Stage>
          <Specimen caption="aria-label">
            <Checkbox defaultChecked aria-label="Select row" />
          </Specimen>
          <Specimen caption="label">
            <Checkbox defaultChecked label="Share with the team" />
          </Specimen>
          <Specimen caption="label + description">
            <Checkbox defaultChecked label="Dealer workshop" description="Authorised by the vehicle maker." />
          </Specimen>
        </Stage>
      </Section>
    </Frame>
  ),
};

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "المربع من الـ `icon-size` scale. `md` هو `--control-icon-size`: 16 على الديسكتوب و20 على التابلت والموبايل. الصف دايمًا على الأقل `--control-touch-target`.",
          en: "The box comes from the `icon-size` scale. `md` is `--control-icon-size`: 16 on desktop, 20 on tablet and mobile. The row is always at least `--control-touch-target` tall.",
        }}
      >
        <Stage>
          {CHECKBOX_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${PX[size]} px`, en: `${PX[size]} px` }}>
              <Checkbox size={size} defaultChecked label="Label" />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

// Hover, pressed and focused drawn with the classes the pointer and the
// keyboard would add, so the page shows them without interaction.
const DRAWN: { state: string; className?: string; invalid?: boolean; disabled?: boolean; note: { ar: string; en: string } }[] = [
  { state: "default", note: { ar: "border-strong · bg-brand-solid", en: "border-strong · bg-brand-solid" } },
  {
    state: "hover / pressed",
    className: "border-brand data-checked:bg-brand-solid-hover data-indeterminate:bg-brand-solid-hover",
    note: { ar: "border-brand · bg-brand-solid-hover", en: "border-brand · bg-brand-solid-hover" },
  },
  { state: "focused", className: "focus-ring!", note: { ar: "focus-ring", en: "focus-ring" } },
  { state: "error", invalid: true, note: { ar: "border-danger", en: "border-danger" } },
  { state: "disabled", disabled: true, note: { ar: "bg-sunken · border-subtle", en: "bg-sunken · border-subtle" } },
];

function StatesPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States × checked", en: "States × checked" }}
        description={{
          ar: "كل state مع كل قيمة. الـ hover بيشتغل على المربع أو أي حتة في الصف. مفيش `loading`: الـ checkbox بيتغير فورًا.",
          en: "Every state with every value. Hover works on the box or anywhere on its row. No `loading`: a checkbox changes at once.",
        }}
      >
        <div className="grid gap-4">
          {DRAWN.map((s) => (
            <Stage key={s.state}>
              <div className="w-32 text-label">{s.state}</div>
              {VALUES.map((v) => (
                <Specimen key={String(v)} caption={`checked={${show(v)}}`} note={s.note}>
                  <Checkbox checked={v} invalid={s.invalid} disabled={s.disabled} className={s.className} aria-label={`${s.state} ${String(v)}`} />
                </Specimen>
              ))}
            </Stage>
          ))}
        </div>
      </Section>
      <Section n="02" title={{ ar: "Disabled بكلام", en: "Disabled with text" }}>
        <Stage>
          <Checkbox disabled label={t({ ar: "مشاركة مع الفريق", en: "Share with the team" })} description={t({ ar: "مش متاح في الخطة دي.", en: "Not available on this plan." })} />
          <Checkbox disabled defaultChecked label={t({ ar: "ورشة داخلية", en: "In-house workshop" })} />
        </Stage>
      </Section>
      <Callout title={t({ ar: "الـ error مش بالألوان بس", en: "Error isn't color alone" })}>
        {t({
          ar: "`invalid` بيرسم الحافة الحمرا وبيحط `aria-invalid`. اكتب الغلط في نص جنبه واربطه بـ `aria-describedby`.",
          en: "`invalid` draws the danger edge and sets `aria-invalid`. Say what's wrong in text next to it and link it with `aria-describedby`.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

const ROWS = [
  { id: "v1", ar: "شاحنة ١٢", en: "Truck 12" },
  { id: "v2", ar: "شاحنة ١٥", en: "Truck 15" },
  { id: "v3", ar: "فان ٠٤", en: "Van 04" },
];

function InContextPage() {
  const t = useT();
  const [picked, setPicked] = useState<string[]>(["v2"]);
  const all: CheckboxChecked = picked.length === ROWS.length ? true : picked.length === 0 ? false : "indeterminate";
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "في فورم", en: "In a form" }}
        description={{
          ar: "زي شيت الورشة وحفظ التقرير: `label` و`description`، و`name` عشان القيمة تتبعت مع الفورم.",
          en: "Like the workshop sheet and Save report: `label` and `description`, and `name` so the value is sent with the form.",
        }}
      >
        <Stage className="items-start">
          <form
            className="flex w-full max-w-sm flex-col gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))));
            }}
          >
            <Checkbox name="internal" label={<span className="font-medium">{t({ ar: "ورشة داخلية", en: "In-house workshop" })}</span>} description={t({ ar: "تابعة للشركة، مش مقاول خارجي.", en: "Run by the company, not a contractor." })} />
            <Checkbox name="shared" defaultChecked label={t({ ar: "مشاركة التقرير مع الفريق", en: "Share the report with the team" })} />
            <div className="mt-3">
              <Button type="submit" size="sm">
                {t({ ar: "حفظ", en: "Save" })}
              </Button>
            </div>
            {sent && (
              <p className="mt-2 text-caption text-tertiary" dir="ltr">
                FormData: {sent}
              </p>
            )}
          </form>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "اختيار صفوف", en: "Selecting rows" }}
        description={{
          ar: "الـ checkbox اللي فوق بيبقى `\"indeterminate\"` لما بعض الصفوف متعلّمة. الضغط عليه بيعلّم الكل أو بيشيل الكل. من غير `label`، فبـ `aria-label`.",
          en: "The top checkbox is `\"indeterminate\"` when some rows are on. Clicking it turns them all on or all off. No `label`, so `aria-label`.",
        }}
      >
        <div className="max-w-sm overflow-hidden rounded-xl border border-default bg-surface">
          <div className="flex items-center gap-3 border-b border-default bg-neutral-subtle px-4 py-2 text-label text-tertiary">
            <Checkbox checked={all} onCheckedChange={(on) => setPicked(on ? ROWS.map((r) => r.id) : [])} aria-label={t({ ar: "اختيار كل العربيات", en: "Select all vehicles" })} />
            {t({ ar: "العربية", en: "Vehicle" })}
          </div>
          {ROWS.map((r) => (
            <div key={r.id} className="flex items-center gap-3 border-b border-subtle px-4 py-2 text-body last:border-b-0">
              <Checkbox
                checked={picked.includes(r.id)}
                onCheckedChange={(on) => setPicked((p) => (on ? [...p, r.id] : p.filter((x) => x !== r.id)))}
                aria-label={t({ ar: r.ar, en: r.en })}
              />
              {t({ ar: r.ar, en: r.en })}
            </div>
          ))}
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
