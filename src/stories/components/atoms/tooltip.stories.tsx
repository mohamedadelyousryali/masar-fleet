import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Download } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/atoms/tooltip";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › tooltip. Doc: docs/design-system/03-components/atoms/tooltip.md.

const DESCRIPTION = {
  ar: "اسم أو شرح قصير بيظهر لما الماوس يقف أو الكيبورد يوصل لحاجة: اسم زرار أيقونة، أو إزاي رقم اتحسب. مش لحاجة مهمة: اللي لازم يتشاف يتكتب في الصفحة.",
  en: "A name or a short explanation that shows on hover or keyboard focus: an icon button's name, how a number is worked out. Never for something essential: what must be seen is written on the page.",
};
const L = (ar: string, en: string) => ({ ar, en });
const SIDES = ["top", "bottom", "left", "right"] as const;

const meta = {
  title: "Components/Atoms/tooltip",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function TooltipPage() {
  const [side, setSide] = useState<(typeof SIDES)[number]>("top");
  const [text, setText] = useState("Download the report as PDF");
  return (
    <ComponentPage name="tooltip" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("مفتوح", "Open")}
        description={L("التولتيب هنا مفتوح على طول عشان تشوفه؛ في الأبلكيشن بيفتح مع hover أو focus.", "The tooltip is held open here so you can see it; in the app it opens on hover or focus.")}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "side", kind: "select", options: SIDES, value: side, onChange: (v) => setSide(v as (typeof SIDES)[number]) },
              { name: "text", kind: "text", value: text, onChange: setText },
            ]}
          />
          <Stage className="min-h-64 min-w-0 flex-1 items-center justify-center">
            <Specimen caption={`side="${side}"`}>
              <TooltipProvider>
                <Tooltip open>
                  <TooltipTrigger render={<Button variant="secondary" iconOnly aria-label={text} />}>
                    <Download />
                  </TooltipTrigger>
                  <TooltipContent side={side}>{text}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Tooltip_: StoryObj = { name: "tooltip", render: () => <TooltipPage /> };
