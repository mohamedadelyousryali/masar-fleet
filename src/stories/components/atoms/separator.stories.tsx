import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "@/components/atoms/separator";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › separator. Doc: docs/design-system/03-components/atoms/separator.md.

const DESCRIPTION = {
  ar: "خط رفيع بيفصل مجموعتين: أفقي بين أقسام، رأسي بين أزرار في toolbar. لون `--color-border-default`، ومش بيتقري لقارئ الشاشة غير كـ separator.",
  en: "A hairline between two groups: horizontal between sections, vertical between buttons in a toolbar. `--color-border-default`, announced only as a separator.",
};
const L = (ar: string, en: string) => ({ ar, en });
const ORIENT = ["horizontal", "vertical"] as const;

const meta = {
  title: "Components/Atoms/separator",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function SeparatorPage() {
  const [orientation, setOrientation] = useState<(typeof ORIENT)[number]>("horizontal");
  return (
    <ComponentPage name="separator" level="atoms" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الاتجاهين", "Both directions")} description={L("غيّر الاتجاه.", "Change the orientation.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls controls={[{ name: "orientation", kind: "select", options: ORIENT, value: orientation, onChange: (v) => setOrientation(v as (typeof ORIENT)[number]) }]} />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption={orientation}>
              {orientation === "horizontal" ? (
                <div className="flex w-72 flex-col gap-3 text-body">
                  <span>Vehicle details</span>
                  <Separator />
                  <span>Documents</span>
                </div>
              ) : (
                <div className="flex h-8 items-center gap-3 text-body">
                  <span>Export</span>
                  <Separator orientation="vertical" />
                  <span>Print</span>
                </div>
              )}
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Separator_: StoryObj = { name: "separator", render: () => <SeparatorPage /> };
