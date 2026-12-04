import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CalendarDays, Hash, Mail, Phone, Search, X } from "lucide-react";
import { Input, INPUT_SIZES, type InputSize } from "@/components/atoms/input";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Atoms › input. Doc: docs/design-system/03-components/atoms/input.md.
// One page: pick the properties, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "خانة كتابة سطر واحد: اسم، رقم، إيميل، بحث. الـ atom ده بيرسم الخانة بس وبيقول aria-invalid. الـ label ورسالة الغلط في الـ `field` molecule.",
  en: "A one-line text box: a name, a number, an email, a search. This atom draws the box and says aria-invalid; the label and the error text live in the `field` molecule.",
};

const L = (ar: string, en: string) => ({ ar, en });

// The icons to pick from, like Figma's instance swap. None point a direction.
const ICONS = {
  search: <Search />,
  mail: <Mail />,
  phone: <Phone />,
  hash: <Hash />,
  calendar: <CalendarDays />,
  clear: <X />,
};
type IconName = keyof typeof ICONS;
const ICON_NAMES = Object.keys(ICONS) as IconName[];

// Hover and focused drawn without the pointer or the keyboard: the same
// tokens the field uses under :hover and :focus-visible. With an icon the
// className goes on the wrapper, so the classes reach into it for the input.
const DRAWN = {
  plain: { hover: "border-control-hover", focused: "border-focus focus-ring" },
  group: { hover: "[&_input]:border-control-hover", focused: "[&_input]:border-focus [&_input]:focus-ring" },
};

const meta = {
  title: "Components/Atoms/input",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function InputPage() {
  const [size, setSize] = useState<InputSize>("md");
  const [leading, setLeading] = useState(true);
  const [leadingName, setLeadingName] = useState<IconName>("search");
  const [trailing, setTrailing] = useState(false);
  const [trailingName, setTrailingName] = useState<IconName>("clear");
  const [placeholder, setPlaceholder] = useState("Plate or driver");
  const [value, setValue] = useState("");
  const [ltr, setLtr] = useState(false);

  const p = {
    size,
    placeholder,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValue(e.target.value),
    leadingIcon: leading ? ICONS[leadingName] : undefined,
    trailingIcon: trailing ? ICONS[trailingName] : undefined,
    dir: ltr ? ("ltr" as const) : undefined,
    "aria-label": placeholder || "Input",
  };
  const d = DRAWN[leading || trailing ? "group" : "plain"];
  const w = "w-56";
  return (
    <ComponentPage name="input" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. hover و focused مرسومين بنفس الـ tokens. لما تكتب في value بيظهر في كل الحالات. dir ltr للحاجات اللي ماتتقلبش في العربي: كود، رقم تليفون، مرجع.",
          "Change the properties and the whole row follows. Hover and focused are drawn with the same tokens. Whatever you type in value shows in every state. dir ltr is for values that never mirror in Arabic: a code, a phone number, a reference."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: INPUT_SIZES, value: size, onChange: (v) => setSize(v as InputSize) },
              { name: "leadingIcon", kind: "boolean", value: leading, onChange: setLeading },
              ...(leading
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: leadingName, onChange: (v: string) => setLeadingName(v as IconName), nested: true }]
                : []),
              { name: "trailingIcon", kind: "boolean", value: trailing, onChange: setTrailing },
              ...(trailing
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: trailingName, onChange: (v: string) => setTrailingName(v as IconName), nested: true }]
                : []),
              { name: "placeholder", kind: "text", value: placeholder, onChange: setPlaceholder },
              { name: "value", kind: "text", value, onChange: setValue },
              { name: "dir ltr", kind: "boolean", value: ltr, onChange: setLtr },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-2 laptop:grid-cols-3">
            <Specimen caption="default">
              <Input {...p} className={w} />
            </Specimen>
            <Specimen caption="hover">
              <Input {...p} className={cn(w, d.hover)} />
            </Specimen>
            <Specimen caption="focused">
              <Input {...p} className={cn(w, d.focused)} />
            </Specimen>
            <Specimen caption="error">
              <Input {...p} invalid className={w} />
            </Specimen>
            <Specimen caption="read-only">
              <Input {...p} readOnly className={w} />
            </Specimen>
            <Specimen caption="disabled">
              <Input {...p} disabled className={w} />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "input" entry, not a group.
export const Input_: StoryObj = { name: "input", render: () => <InputPage /> };
