import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TooltipProvider } from "@/components/atoms/tooltip";
import { InfoTip, TitleWithInfo } from "@/components/molecules/info-tip";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › info-tip. Doc: docs/design-system/03-components/molecules/info-tip.md.

const DESCRIPTION = {
  ar: "حرف «i» صغير جنب عنوان بيشرح الرقم اتحسب إزاي. زرار عشان الكيبورد يوصله، ومستخبي في الطباعة. TitleWithInfo بيحط العنوان والـ i في سطر واحد.",
  en: "A small \"i\" beside a title that explains how the number is worked out. It's a button so keyboard users can reach it, and hidden on paper. TitleWithInfo puts the title and the i on one line.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/info-tip",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function InfoTipPage() {
  const [title, setTitle] = useState("Cost per km");
  const [text, setText] = useState("Fuel and maintenance spend divided by the kilometres driven in the period.");
  return (
    <ComponentPage name="info-tip" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("جنب عنوان", "Beside a title")} description={L("عدّي بالماوس أو اعمل Tab على الـ i.", "Hover or Tab to the i.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "title", kind: "text", value: title, onChange: setTitle },
              { name: "text", kind: "text", value: text, onChange: setText },
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center gap-16">
            <TooltipProvider>
              <Specimen caption="TitleWithInfo">
                <span className="text-body-large font-medium"><TitleWithInfo title={title} info={text} label="How it's worked out" /></span>
              </Specimen>
              <Specimen caption="InfoTip">
                <InfoTip text={text} label="How it's worked out" />
              </Specimen>
            </TooltipProvider>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const InfoTip_: StoryObj = { name: "info-tip", render: () => <InfoTipPage /> };
