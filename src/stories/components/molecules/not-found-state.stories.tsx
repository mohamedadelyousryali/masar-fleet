import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NotFoundState } from "@/components/molecules/not-found-state";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › not-found-state. Doc: docs/design-system/03-components/molecules/not-found-state.md.

const DESCRIPTION = {
  ar: "مركبة أو بلاغ أو أمر عمل مش موجود: بيقول كده بلغة اليوزر، جوه الأبلكيشن، وفيه رجوع (بدل صفحة 404 الإنجليزي بتاعة Next). مبني على `empty-state` بحجم lg.",
  en: "A missing vehicle, incident or work order: says so in the user's language, inside the app shell, with a way back (instead of Next's English 404). Built on `empty-state` at lg.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/not-found-state",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

export const NotFoundState_: StoryObj = {
  name: "not-found-state",
  render: () => (
    <ComponentPage name="not-found-state" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الحالة", "The state")} description={L("زرار الرجوع بيودّي للقايمة اللي فوق الصفحة.", "Back goes to the list above the page.")}>
        <Stage fill="page" className="min-w-0 flex-col items-stretch">
          <Specimen caption={`home="vehicles"`}>
            <div className="w-[36rem] max-w-full"><NotFoundState home="vehicles" /></div>
          </Specimen>
        </Stage>
      </Section>
    </ComponentPage>
  ),
};
