import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChevronRight } from "lucide-react";
import { ParentLink } from "@/components/atoms/parent-link";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › parent-link. Doc: docs/design-system/03-components/atoms/parent-link.md.

const DESCRIPTION = {
  ar: "الجزء الأب في الـ breadcrumb اللي في الـ top bar («الصيانة › WO-2002»). لما تضغط عليه اسمه بيفضل في الـ bar لحد ما صفحة الأب تحمّل، فالـ bar مابيفضاش.",
  en: "The parent crumb of the top bar's breadcrumb (\"Maintenance › WO-2002\"). When pressed, its label holds the bar while the parent page loads, so the bar never goes blank.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Atoms/parent-link",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ParentLinkPage() {
  const [label, setLabel] = useState("Maintenance");
  const [current, setCurrent] = useState("WO-2002");
  return (
    <ComponentPage name="parent-link" level="atoms" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("في الـ breadcrumb", "In the breadcrumb")} description={L("الأب لينك رمادي، والصفحة الحالية بالخط العريض.", "The parent is a grey link; the current page is bold.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "label", kind: "text", value: label, onChange: setLabel },
              { name: "current page", kind: "text", value: current, onChange: setCurrent },
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption="breadcrumb">
              <span className="flex items-center gap-1.5 text-body">
                <ParentLink href="#" label={label} />
                <ChevronRight className="icon-size-sm icon-tertiary rtl:-scale-x-100" />
                <span className="font-semibold">{current}</span>
              </span>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const ParentLink_: StoryObj = { name: "parent-link", render: () => <ParentLinkPage /> };
