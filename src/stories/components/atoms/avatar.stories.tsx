import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar, AVATAR_SIZES, AVATAR_VARIANTS, type AvatarVariant } from "@/components/atoms/avatar";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › avatar. Doc: docs/design-system/03-components/atoms/avatar.md.
// One page: pick the properties, the row shows the pick in every size.

const DESCRIPTION = {
  ar: "شخص في دايرة: صورته، أو أول حروف اسمه على لون الـ brand. decorative جنب الاسم: الاسم نفسه دايماً مكتوب جنبه.",
  en: "A person as a circle: their photo, or the first letters of their name on the brand color. Decorative next to the name: the name itself is always written beside it.",
};
const L = (ar: string, en: string) => ({ ar, en });
const LETTERS = ["1", "2"] as const;

const meta = {
  title: "Components/Atoms/avatar",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function AvatarPage() {
  const [variant, setVariant] = useState<AvatarVariant>("subtle");
  const [letters, setLetters] = useState<(typeof LETTERS)[number]>("2");
  const [name, setName] = useState("Abdullah Al-Qahtani");
  return (
    <ComponentPage name="avatar" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل المقاسات", "Every size")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. subtle لقوايم الناس (الرسايل)، و solid لليوزر اللي داخل (الـ sidebar). اكتب الاسم بالعربي وهتطلع الحروف العربي.",
          "Change the properties and the whole row follows. subtle for lists of people (messages), solid for the signed-in user (the sidebar). Type the name in Arabic and the Arabic letters show."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "variant", kind: "select", options: AVATAR_VARIANTS, value: variant, onChange: (v) => setVariant(v as AvatarVariant) },
              { name: "letters", kind: "select", options: LETTERS, value: letters, onChange: (v) => setLetters(v as (typeof LETTERS)[number]) },
              { name: "name", kind: "text", value: name, onChange: setName },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            {AVATAR_SIZES.map((size) => (
              <Specimen key={size} caption={size}>
                <Avatar name={name} size={size} variant={variant} letters={Number(letters) as 1 | 2} />
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Avatar_: StoryObj = { name: "avatar", render: () => <AvatarPage /> };
