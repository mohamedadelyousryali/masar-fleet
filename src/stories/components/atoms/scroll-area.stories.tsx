import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ScrollArea } from "@/components/atoms/scroll-area";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › scroll-area. Doc: docs/design-system/03-components/atoms/scroll-area.md.

const DESCRIPTION = {
  ar: "صندوق بيعمل scroll بـ scrollbar رفيعة من الـ DS بدل بتاعة المتصفح. المشروع لسه بيستخدم الـ scroll العادي في كل حتة؛ ده للأماكن الصغيرة اللي الـ scrollbar العادية فيها بتبوظ الشكل (menu طويلة، panel ضيق).",
  en: "A box that scrolls with a thin design-system scrollbar instead of the browser's. The app still uses native scrolling everywhere; this is for small places where a native bar spoils the look (a long menu, a narrow panel).",
};
const L = (ar: string, en: string) => ({ ar, en });
const ITEMS = Array.from({ length: 24 }, (_, i) => `Vehicle ${String(i + 1).padStart(2, "0")}`);
const HEIGHTS = ["h-40", "h-56", "h-72"] as const;

const meta = {
  title: "Components/Atoms/scroll-area",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ScrollAreaPage() {
  const [height, setHeight] = useState<(typeof HEIGHTS)[number]>("h-56");
  return (
    <ComponentPage name="scroll-area" level="atoms" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الصندوق", "The box")} description={L("اعمل scroll جوه الصندوق.", "Scroll inside the box.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls controls={[{ name: "height", kind: "select", options: HEIGHTS, value: height, onChange: (v) => setHeight(v as (typeof HEIGHTS)[number]) }]} />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption="vertical">
              <ScrollArea className={`${height} w-56 rounded-lg border border-default`}>
                <ul className="divide-y divide-subtle text-body">
                  {ITEMS.map((v) => (
                    <li key={v} className="px-3 py-2">{v}</li>
                  ))}
                </ul>
              </ScrollArea>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const ScrollArea_: StoryObj = { name: "scroll-area", render: () => <ScrollAreaPage /> };
