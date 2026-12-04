import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Progress, PROGRESS_SIZES, type ProgressSize } from "@/components/atoms/progress";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › progress. Doc: docs/design-system/03-components/atoms/progress.md.
// One page: pick the properties, the row shows a single bar and a split bar.

const DESCRIPTION = {
  ar: "نسبة من كل، مرسومة pill: جزء واحد (الوقود الباقي، نصيب من المصاريف) أو كذا جزء جنب بعض (المركبات حسب الحالة، الوقود مقابل الصيانة).",
  en: "A share of a whole, drawn as a pill: one part (fuel left, a share of the spend) or several parts side by side (vehicles by state, fuel vs maintenance).",
};
const L = (ar: string, en: string) => ({ ar, en });
const VALUES = ["12", "45", "64", "90"] as const;

const meta = {
  title: "Components/Atoms/progress",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ProgressPage() {
  const [size, setSize] = useState<ProgressSize>("sm");
  const [value, setValue] = useState<(typeof VALUES)[number]>("64");
  const [track, setTrack] = useState(true);
  const [gap, setGap] = useState(true);
  const v = Number(value);
  const single = v < 30 ? "bg-warning-solid" : "bg-success-solid";
  return (
    <ComponentPage name="progress" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("جزء واحد وكذا جزء", "One part and several")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. track بيوري الجزء الفاضي على الـ neutral fill؛ gap مسافة 2px بين الأجزاء عشان الألوان القريبة تبان منفصلة. من غير label الشريط decorative والرقم اللي جنبه بيقول نفس الكلام.",
          "Change the properties and the whole row follows. track shows the empty part on the neutral fill; gap is a 2px gap between parts, so close colours stay apart. Without a label the bar is decorative and the number beside it says the same."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: PROGRESS_SIZES, value: size, onChange: (x) => setSize(x as ProgressSize) },
              { name: "value", kind: "select", options: VALUES, value, onChange: (x) => setValue(x as (typeof VALUES)[number]) },
              { name: "track", kind: "boolean", value: track, onChange: setTrack },
              { name: "gap", kind: "boolean", value: gap, onChange: setGap },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 content-center gap-y-10 tablet:grid-cols-2">
            <Specimen caption="one part">
              <Progress className="w-56" size={size} track={track} gap={gap} label={`Fuel ${v}%`} parts={[{ value: v, className: `rounded-full ${single}` }]} />
            </Specimen>
            <Specimen caption="several parts">
              <Progress
                className="w-56"
                size={size}
                track={track}
                gap={gap}
                max={40}
                parts={[
                  { value: 35, className: "bg-success-solid" },
                  { value: 3, className: "bg-info-solid" },
                  { value: 1, className: "bg-danger-solid" },
                  { value: 1, className: "bg-neutral-solid" },
                ]}
              />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Progress_: StoryObj = { name: "progress", render: () => <ProgressPage /> };
