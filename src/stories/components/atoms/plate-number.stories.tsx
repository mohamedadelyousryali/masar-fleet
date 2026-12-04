import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PlateNumber, plateText } from "@/components/atoms/plate-number";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";

// Components › Atoms › plate-number. Doc: docs/design-system/03-components/atoms/plate-number.md.
// One page: type a plate, the row shows it in every way it is drawn. A plate
// isn't interactive, so it has no states.

const DESCRIPTION = {
  ar: "لوحة العربية السعودية مرسومة زي الحقيقية: الأرقام والحروف في نصين، العربي فوق واللاتيني تحت. مابتتقلبش أبداً، عشان اللوحة الحقيقية مابتتقلبش.",
  en: "A Saudi vehicle plate drawn like the real one: numbers and letters in two halves, Arabic on top and Latin below. It never mirrors, because the real plate doesn't.",
};

const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Atoms/plate-number",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PlateNumberPage() {
  const { locale } = useStoryEnv();
  const [letters, setLetters] = useState("ن و و");
  const [number, setNumber] = useState("2121");

  return (
    <ComponentPage name="plate-number" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الأشكال", "Every form")}
        description={L(
          "اكتب الحروف العربي بمسافات والرقم بالأرقام اللاتيني، والصف كله يتغير. الحروف اللاتيني بتتحسب لوحدها. plateText هو النص اللي بيتحط جوه جملة أو عنوان.",
          "Type the Arabic letters with spaces and the number in Latin digits, and the whole row follows. The Latin letters are derived. plateText is the text that goes inside a sentence or a title."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "letters", kind: "text", value: letters, onChange: setLetters },
              { name: "number", kind: "text", value: number, onChange: setNumber },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-2 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-4">
            <Specimen caption="default">
              <PlateNumber letters={letters} number={number} />
            </Specimen>
            <Specimen caption={`row="ar"`}>
              <PlateNumber letters={letters} number={number} row="ar" />
            </Specimen>
            <Specimen caption={`row="en"`}>
              <PlateNumber letters={letters} number={number} row="en" />
            </Specimen>
            <Specimen caption="plateText()">
              <span className="text-body">{plateText(letters, number, locale)}</span>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "plate-number" entry, not a group.
export const PlateNumber_: StoryObj = { name: "plate-number", render: () => <PlateNumberPage /> };
