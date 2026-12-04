import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Upload, UPLOAD_SIZES, type UploadSize } from "@/components/molecules/upload";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › upload. Doc: docs/design-system/03-components/molecules/upload.md.
// One page: pick the properties, the row shows every state of the drop zone.

const DESCRIPTION = {
  ar: "صندوق متقطع اليوزر يرمي عليه ملف أو يضغط يختار واحد. بيتلون brand وهو بيسحب ملف فوقه. lg خطوة كاملة في الاستيراد، و md جوه form.",
  en: "A dashed box the user drops a file on, or clicks to pick one. It turns brand while a file is dragged over it. lg is a whole import step; md sits inside a form.",
};
const L = (ar: string, en: string) => ({ ar, en });
const OVER: Record<UploadSize, string> = { md: "border-brand bg-brand-solid/5 text-brand", lg: "border-brand bg-brand-subtle" };
const HOVER: Record<UploadSize, string> = { md: "bg-neutral-subtle/50", lg: "bg-neutral-subtle/40" };

const meta = {
  title: "Components/Molecules/upload",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function UploadPage() {
  const [size, setSize] = useState<UploadSize>("lg");
  const [title, setTitle] = useState("Drop the CSV file here");
  const [hint, setHint] = useState("or click to choose one · up to 5 MB");
  const [picked, setPicked] = useState<string | null>(null);
  const p = { size, accept: ".csv,text/csv", title, hint, onFile: (f: File) => setPicked(f.name), className: "w-72" };
  return (
    <ComponentPage name="upload" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. hover و drag over مرسومين بنفس الـ tokens. اختار ملف من أي صندوق واسمه هيظهر تحت.",
          "Change the properties and the whole row follows. Hover and drag over are drawn with the same tokens. Pick a file in any box and its name shows below."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: UPLOAD_SIZES, value: size, onChange: (v) => setSize(v as UploadSize) },
              { name: "title", kind: "text", value: title, onChange: setTitle },
              { name: "hint", kind: "text", value: hint, onChange: setHint },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 place-items-center gap-x-6 gap-y-8 tablet:grid-cols-2">
            <Specimen caption="default"><Upload {...p} /></Specimen>
            <Specimen caption="hover"><Upload {...p} className={`w-72 ${HOVER[size]}`} /></Specimen>
            <Specimen caption="drag over"><Upload {...p} className={`w-72 ${OVER[size]}`} /></Specimen>
            <Specimen caption="focused"><Upload {...p} className="w-72 focus-ring" /></Specimen>
            <Specimen caption="error"><Upload {...p} invalid /></Specimen>
          </Stage>
        </div>
        {picked && <p className="mt-3 text-caption text-tertiary">Picked: {picked}</p>}
      </Section>
    </ComponentPage>
  );
}

export const Upload_: StoryObj = { name: "upload", render: () => <UploadPage /> };
