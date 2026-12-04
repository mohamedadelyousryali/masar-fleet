import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Figure } from "@/components/atoms/figure";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › figure. Doc: docs/design-system/03-components/atoms/figure.md.

const DESCRIPTION = {
  ar: "رقم كبير والوحدة اللي حواليه أصغر وأخف: «١٢٬٠٦٩ ر.س»، «0.34 SAR/km». الكلام اللي مفيهوش أرقام («—»، «لا يوجد») بيفضل زي ما هو.",
  en: "A headline value where only the number is big: \"12,069 SAR\", \"0.34 SAR/km\". The unit, symbol or suffix around it drops to a smaller, lighter size. Text without digits (\"—\", \"None\") stays as it is.",
};
const L = (ar: string, en: string) => ({ ar, en });
const STYLES = ["text-heading", "text-display", "text-title"] as const;

const meta = {
  title: "Components/Atoms/figure",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function FigurePage() {
  const [value, setValue] = useState("12,069 SAR");
  const [style, setStyle] = useState<(typeof STYLES)[number]>("text-heading");
  return (
    <ComponentPage name="figure" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الأشكال", "Every form")}
        description={L(
          "اكتب أي قيمة والصف كله يتغير. الرقم بياخد حجم النص اللي حواليه، والوحدة بتصغر لـ 60% وبتخف.",
          "Type any value and the whole row follows. The number takes the size of the text around it; the unit drops to 60% and gets lighter."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "value", kind: "text", value, onChange: setValue },
              { name: "text style", kind: "select", options: STYLES, value: style, onChange: (v) => setStyle(v as (typeof STYLES)[number]) },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-2 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-4">
            {[value, "١٢٬٠٦٩ ر.س", "0.34 SAR/km", "—"].map((v, i) => (
              <Specimen key={i} caption={i === 0 ? "your value" : v}>
                <p className={`${style} font-medium tabular-nums`}>
                  <Figure value={v} />
                </p>
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Figure_: StoryObj = { name: "figure", render: () => <FigurePage /> };
