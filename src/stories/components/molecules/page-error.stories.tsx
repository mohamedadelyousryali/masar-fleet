import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PageError } from "@/components/molecules/page-error";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › page-error. Doc: docs/design-system/03-components/molecules/page-error.md.

const ERROR = Object.assign(new Error("Story error"), { digest: "4120983571" });

const DESCRIPTION = {
  ar: "صفحة في المكتب وقعت (من ملفات error.tsx): بيقول حصل إيه بلغة اليوزر، وفيه «حاول تاني» ورقم مرجعي للدعم. مبني على `empty-state` بالـ tone بتاع danger.",
  en: "An office page that failed (used by error.tsx files): says what happened in the user's language, with Try again and a reference code for support. Built on `empty-state` in the danger tone.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/page-error",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

export const PageError_: StoryObj = {
  name: "page-error",
  render: () => (
    <ComponentPage name="page-error" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الحالة", "The state")} description={L("الرقم المرجعي بيظهر بس لما Next يدّي digest للغلط.", "The reference code shows only when Next gives the error a digest.")}>
        <Stage fill="page" className="min-w-0 flex-col items-stretch">
          <Specimen caption="with digest">
            <div className="w-[36rem] max-w-full"><PageError error={ERROR} retry={() => {}} /></div>
          </Specimen>
        </Stage>
      </Section>
    </ComponentPage>
  ),
};
