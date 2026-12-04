import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Stepper } from "@/components/molecules/stepper";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › stepper. Doc: docs/design-system/03-components/molecules/stepper.md.
// One page: pick the properties, the stage shows the path.

const DESCRIPTION = {
  ar: "مسار ثابت من خطوات في صف: الخطوات اللي خلصت عليها علامة صح، والحالية عليها حلقة، والباقي رمادي. للقراية بس: الأزرار في مكان تاني.",
  en: "A fixed path of steps in a row: done steps get a check, the current one is ringed, the rest wait in grey. Read-only: the actions live elsewhere.",
};
const L = (ar: string, en: string) => ({ ar, en });
const STEPS = ["Needs workshop", "Waiting for vehicle", "Diagnosis & quote", "Repairing", "Ready for pickup", "Collected"];
const COUNT = ["3", "4", "5", "6"] as const;

const meta = {
  title: "Components/Molecules/stepper",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function StepperPage() {
  const [count, setCount] = useState<(typeof COUNT)[number]>("6");
  const [current, setCurrent] = useState(2);
  const [cancelled, setCancelled] = useState(false);
  const steps = STEPS.slice(0, Number(count));
  const cur = Math.min(current, steps.length - 1);
  return (
    <ComponentPage name="stepper" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("المسار", "The path")}
        description={L(
          "غيّر الـ properties والمسار يتغير. current بيحدد الخطوة الحالية؛ cancelled بيوقف المسار فكل الخطوات تبقى رمادي. لو العرض ضيق المسار بيعمل scroll بدل ما الكلام يتداخل.",
          "Change the properties and the path follows. current sets the step now; cancelled stops the path, so every step stays grey. When the width is narrow the path scrolls rather than letting the labels collide."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "steps", kind: "select", options: COUNT, value: count, onChange: (v) => setCount(v as (typeof COUNT)[number]) },
              { name: "current", kind: "select", options: steps, value: steps[cur], onChange: (v) => setCurrent(steps.indexOf(v)), disabled: cancelled },
              { name: "cancelled", kind: "boolean", value: cancelled, onChange: setCancelled },
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption={cancelled ? "cancelled" : `current = ${cur + 1}`}>
              <div className="w-[34rem] max-w-full">
                <Stepper steps={steps} current={cur} cancelled={cancelled} label="Work order progress" className="min-w-[26rem]" />
              </div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Stepper_: StoryObj = { name: "stepper", render: () => <StepperPage /> };
