import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Eye, Mail, Phone, Search } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Input, INPUT_SIZES, type InputSize } from "@/components/atoms/input";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › input. Doc: docs/design-system/03-components/atoms/input.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "خانة نص سطر واحد. الـ label والـ hint ونص الخطأ بتوع الـ Field molecule؛ الـ input بيرسم الخانة بس وبيقول `aria-invalid`.",
  en: "A single-line text field. The label, hint and error text belong to the Field molecule; the input only draws the box and says `aria-invalid`.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="input" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const PX: Record<InputSize, string> = { sm: "28", md: "32 · 40 · 44", lg: "40 · 48 · 52", xl: "56" };
const ICONS = { none: null, search: <Search />, mail: <Mail />, phone: <Phone /> };
type IconName = keyof typeof ICONS;

type PlaygroundArgs = {
  size: InputSize;
  type: string;
  placeholder: string;
  leadingIcon: IconName;
  trailingIcon: IconName;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
};

const meta = {
  title: "Components/Atoms/input",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { size: "md", type: "text", placeholder: "Search plates", leadingIcon: "search", trailingIcon: "none", invalid: false, disabled: false, readOnly: false },
  argTypes: {
    size: { control: "inline-radio", options: INPUT_SIZES },
    type: { control: "inline-radio", options: ["text", "email", "tel", "number", "password", "search", "date"], description: "email, tel, url and number get dir=\"ltr\" on their own" },
    placeholder: { control: "text" },
    leadingIcon: { control: "inline-radio", options: Object.keys(ICONS) },
    trailingIcon: { control: "inline-radio", options: Object.keys(ICONS) },
    invalid: { control: "boolean", description: "Sets aria-invalid; the error text goes in the Field molecule" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="justify-center">
          <Input
            size={a.size}
            type={a.type}
            placeholder={a.placeholder}
            leadingIcon={ICONS[a.leadingIcon]}
            trailingIcon={ICONS[a.trailingIcon]}
            invalid={a.invalid}
            disabled={a.disabled}
            readOnly={a.readOnly}
            aria-label="Playground"
            className="max-w-sm"
          />
        </Stage>
      </Section>
    </Frame>
  ),
};

function VariantsPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Variants", en: "Variants" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: الخانة شكل واحد. اللي بيتغير هو الأيقونات: `leadingIcon` في أول الخانة (يمين في العربي) و`trailingIcon` في آخرها، وممكن يبقى زرار أيقونة واحد.",
          en: "No `variant` or `tone`: a field has one look. What changes is the icons: `leadingIcon` at the start (the right in Arabic) and `trailingIcon` at the end, which can hold one icon button.",
        }}
      >
        <Stage>
          <Specimen caption="—">
            <Input aria-label="Plain" placeholder={t({ ar: "اسم العميل", en: "Customer name" })} className="w-60" />
          </Specimen>
          <Specimen caption="leadingIcon">
            <Input aria-label="Search" type="search" leadingIcon={<Search />} placeholder={t({ ar: "دوّر بالنمرة", en: "Search plates" })} className="w-60" />
          </Specimen>
          <Specimen caption="trailingIcon">
            <Input aria-label="Email" type="email" trailingIcon={<Mail />} placeholder="name@company.sa" className="w-60" />
          </Specimen>
          <Specimen caption="trailingIcon={<button>}">
            <Input
              aria-label="Password"
              type="password"
              defaultValue="secret-pass"
              trailingIcon={
                <button type="button" aria-label={t({ ar: "اظهر كلمة السر", en: "Show password" })} className="-me-2 grid size-(--control-touch-target) place-items-center rounded-md text-tertiary outline-none hover:text-default focus-visible:focus-ring">
                  <Eye />
                </button>
              }
              className="w-60"
            />
          </Specimen>
        </Stage>
      </Section>
    </Frame>
  );
}

export const Variants: StoryObj = { name: "Variants", render: () => <VariantsPage /> };

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Sizes", en: "Sizes" }}
        description={{
          ar: "`md` بيقرا `--control-height`: ‏32 ديسكتوب، 40 تابلت، 44 موبايل. `lg` = `md` + 8 لصفحات الدخول. `xl` = 56 لتطبيق السواق. `sm` = 28 جنب الـ selects الصغيرة في الجداول والفلاتر.",
          en: "`md` reads `--control-height`: 32 desktop, 40 tablet, 44 mobile. `lg` is `md` + 8, for the sign-in pages. `xl` is 56, for the driver app. `sm` is 28, next to the small selects in tables and filters.",
        }}
      >
        <Stage className="items-start">
          {INPUT_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `\u2066${PX[size]} px\u2069`, en: `${PX[size]} px` }}>
              <Input size={size} aria-label={size} leadingIcon={<Search />} placeholder="Search" className="w-56" />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

function StatesPage() {
  const t = useT();
  const ph = t({ ar: "رقم المرجع", en: "Reference" });
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "hover وfocused مرسومين هنا بالـ classes بتاعتهم عشان يبانوا من غير ماوس. في الأبلكيشن بييجوا من `:hover` و`:focus-visible`.",
          en: "hover and focused are drawn here with their classes so they show without a mouse. In the app they come from `:hover` and `:focus-visible`.",
        }}
      >
        <Stage className="items-start">
          <Specimen caption="default">
            <Input aria-label="default" placeholder={ph} className="w-52" />
          </Specimen>
          <Specimen caption="filled">
            <Input aria-label="filled" defaultValue="SHP-20418" dir="ltr" className="w-52" />
          </Specimen>
          <Specimen caption="hover" note={{ ar: "border-strong", en: "border-strong" }}>
            <Input aria-label="hover" placeholder={ph} className="w-52 border-strong" />
          </Specimen>
          <Specimen caption="focused" note={{ ar: "focus-ring + border-focus", en: "focus-ring + border-focus" }}>
            <Input aria-label="focused" placeholder={ph} className="w-52 border-focus outline-solid focus-ring" />
          </Specimen>
          <Specimen caption="invalid" note={{ ar: "aria-invalid → border-danger", en: "aria-invalid → border-danger" }}>
            <Input aria-label="invalid" invalid defaultValue="SHP-" dir="ltr" className="w-52" />
          </Specimen>
          <Specimen caption="invalid + focused">
            <Input aria-label="invalid focused" invalid defaultValue="SHP-" dir="ltr" className="w-52 outline-solid focus-ring" />
          </Specimen>
          <Specimen caption="readOnly" note={{ ar: "bg-sunken، بيتنسخ وبياخد focus", en: "bg-sunken, copyable and focusable" }}>
            <Input aria-label="readOnly" readOnly defaultValue="ops@masar.sa" type="email" className="w-52" />
          </Specimen>
          <Specimen caption="disabled" note={{ ar: "bg-sunken + text-disabled", en: "bg-sunken + text-disabled" }}>
            <Input aria-label="disabled" disabled defaultValue="SHP-20418" leadingIcon={<Search />} className="w-52" />
          </Specimen>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "أرقام جوه العربي", en: "Numbers inside Arabic" }}
        description={{
          ar: "التليفون والإيميل والأرقام والأكواد والنمر بتتكتب من الشمال لليمين (`dir=\"ltr\"`)، بس بتقف على يمين الخانة تحت الـ label العربي. `email` و`tel` و`url` و`number` بياخدوها لوحدهم.",
          en: "Phone numbers, emails, numbers, codes and plates run left to right (`dir=\"ltr\"`) but sit at the field's start edge, under the label. `email`, `tel`, `url` and `number` get it on their own.",
        }}
      >
        <Stage className="items-start">
          <Specimen caption={`type="tel"`}>
            <Input aria-label="tel" type="tel" defaultValue="+966 50 123 4567" leadingIcon={<Phone />} className="w-60" />
          </Specimen>
          <Specimen caption={`type="number"`}>
            <Input aria-label="number" type="number" defaultValue={128450} className="w-60 tabular-nums" />
          </Specimen>
          <Specimen caption={`dir="ltr"`} note={{ ar: "كود، مرجع", en: "a code, a reference" }}>
            <Input aria-label="code" dir="ltr" defaultValue="WO-2026-0042" className="w-60" />
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "الخطأ مش هنا", en: "The error isn't here" })}>
        {t({
          ar: "`invalid` بيلوّن الحافة بس. نص الخطأ (اللي بيقول إيه الغلط) بيكتبه الـ Field molecule تحت الخانة ويربطه بـ `aria-describedby`. اللون لوحده عمره ما يكفي.",
          en: "`invalid` only colors the edge. The error text (what is wrong) is written by the Field molecule under the field and linked with `aria-describedby`. Color alone is never enough.",
        })}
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
        title={{ ar: "Form في المكتب", en: "An office form" }}
        description={{ ar: "`md` جوه Field: label فوق، hint أو خطأ تحت.", en: "`md` inside a Field: label above, hint or error below." }}
      >
        <div className="grid max-w-2xl gap-4 rounded-xl border border-default bg-surface p-6 tablet:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-body">
            <span className="font-medium">{t({ ar: "اسم العميل", en: "Customer" })}</span>
            <Input defaultValue={t({ ar: "مؤسسة الراشد", en: "Al Rashid Est." })} />
          </label>
          <label className="flex flex-col gap-1.5 text-body">
            <span className="font-medium">{t({ ar: "تليفون المستلم", en: "Recipient phone" })}</span>
            <Input type="tel" invalid defaultValue="050 123" aria-describedby="ctx-phone-error" />
            <span id="ctx-phone-error" role="alert" className="text-caption text-danger">
              {t({ ar: "الرقم ناقص. اكتبه ١٠ أرقام.", en: "The number is short. Write all 10 digits." })}
            </span>
          </label>
        </div>
      </Section>
      <Section
        n="02"
        title={{ ar: "بحث الجدول", en: "Table search" }}
        description={{ ar: "`sm` مع `leadingIcon` جنب فلاتر الجدول.", en: "`sm` with a `leadingIcon`, next to the table filters." }}
      >
        <Stage>
          <label className="w-64">
            <span className="sr-only">{t({ ar: "دوّر", en: "Search" })}</span>
            <Input size="sm" type="search" leadingIcon={<Search />} placeholder={t({ ar: "دوّر بالنمرة أو السواق", en: "Search plate or driver" })} />
          </label>
          <Button size="sm" variant="secondary">
            {t({ ar: "تصدير", en: "Export" })}
          </Button>
        </Stage>
      </Section>
      <Section
        n="03"
        title={{ ar: "تطبيق السواق", en: "Driver app" }}
        description={{ ar: "`xl` للدخول برقم التليفون: خانة 56 وأيقونة 20.", en: "`xl` for signing in with a phone number: a 56 field with a 20 icon." }}
      >
        <div className="flex max-w-sm flex-col gap-2 rounded-2xl border border-default bg-surface p-5">
          <span className="font-medium">{t({ ar: "رقم التليفون", en: "Phone number" })}</span>
          <Input size="xl" type="tel" leadingIcon={<Phone />} placeholder="05x xxx xxxx" aria-label={t({ ar: "رقم التليفون", en: "Phone number" })} className="tracking-wide" />
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
