import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Textarea, TEXTAREA_SIZES, type TextareaSize } from "@/components/atoms/textarea";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Atoms › textarea. Doc: docs/design-system/03-components/atoms/textarea.md.
// One page: pick the properties, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "خانة كتابة أكتر من سطر: ملاحظة، وصف حادثة، سبب. نفس شكل الـ `input`، وبتكبر مع الكلام لو حددت maxRows.",
  en: "A multi-line text box: a note, an incident description, a reason. Same look as `input`, and it grows with the text when maxRows is set.",
};

const L = (ar: string, en: string) => ({ ar, en });
const ROWS = ["2", "3", "4", "6"] as const;
const MAX_ROWS = ["none", "4", "6", "8"] as const;

// Hover and focused drawn without the pointer or the keyboard: the same
// tokens the field uses under :hover and :focus-visible.
const DRAWN = { hover: "border-control-hover", focused: "border-focus focus-ring" };

const meta = {
  title: "Components/Atoms/textarea",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function TextareaPage() {
  const [size, setSize] = useState<TextareaSize>("md");
  const [rows, setRows] = useState<(typeof ROWS)[number]>("3");
  const [maxRows, setMaxRows] = useState<(typeof MAX_ROWS)[number]>("none");
  const [placeholder, setPlaceholder] = useState("What happened?");
  const [value, setValue] = useState("");

  const p = {
    size,
    rows: Number(rows),
    maxRows: maxRows === "none" ? undefined : Number(maxRows),
    placeholder,
    value,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setValue(e.target.value),
    "aria-label": placeholder || "Textarea",
  };
  const w = "w-56";
  return (
    <ComponentPage name="textarea" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. hover و focused مرسومين بنفس الـ tokens. اكتب في value وشوف maxRows: الخانة بتكبر لحد العدد ده وبعدين بتعمل scroll.",
          "Change the properties and the whole row follows. Hover and focused are drawn with the same tokens. Type in value and try maxRows: the box grows up to that many lines, then scrolls."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: TEXTAREA_SIZES, value: size, onChange: (v) => setSize(v as TextareaSize) },
              { name: "rows", kind: "select", options: ROWS, value: rows, onChange: (v) => setRows(v as (typeof ROWS)[number]) },
              { name: "maxRows", kind: "select", options: MAX_ROWS, value: maxRows, onChange: (v) => setMaxRows(v as (typeof MAX_ROWS)[number]) },
              { name: "placeholder", kind: "text", value: placeholder, onChange: setPlaceholder },
              { name: "value", kind: "text", value, onChange: setValue },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-2 laptop:grid-cols-3">
            <Specimen caption="default">
              <Textarea {...p} className={w} />
            </Specimen>
            <Specimen caption="hover">
              <Textarea {...p} className={cn(w, DRAWN.hover)} />
            </Specimen>
            <Specimen caption="focused">
              <Textarea {...p} className={cn(w, DRAWN.focused)} />
            </Specimen>
            <Specimen caption="error">
              <Textarea {...p} invalid className={w} />
            </Specimen>
            <Specimen caption="read-only">
              <Textarea {...p} readOnly className={w} />
            </Specimen>
            <Specimen caption="disabled">
              <Textarea {...p} disabled className={w} />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "textarea" entry, not a group.
export const Textarea_: StoryObj = { name: "textarea", render: () => <TextareaPage /> };
