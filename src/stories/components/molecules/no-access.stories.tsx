import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { House, Lock } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { Alert } from "@/components/molecules/alert";
import { EmptyState } from "@/components/molecules/empty-state";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › no-access. Doc: docs/design-system/03-components/molecules/no-access.md.
// NoAccess and ViewOnlyNote are server components (they read the signed-in
// user and the dictionary), so the page draws what they render, with the
// same components and props.

const DESCRIPTION = {
  ar: "`NoAccess`: صفحة الـ role بتاع اليوزر مايقدرش يفتحها (لينك قديم): بيقول كده بلطف وبيرجّعه للـ Home بتاعته. `ViewOnlyNote`: سطر فوق صفحة يقدر يشوفها بس مايعدلش فيها.",
  en: "`NoAccess`: a page the user's role can't open (an old link): says so kindly, with the way back to their own Home. `ViewOnlyNote`: one line above a page the role can see but not change.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/no-access",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const NoAccess_: StoryObj = {
  name: "no-access",
  render: () => (
    <ComponentPage name="no-access" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الحالتين", "Both")} description={L("NoAccess مبني على empty-state، و ViewOnlyNote على alert.", "NoAccess sits on empty-state, ViewOnlyNote on alert.")}>
        <Stage fill="page" className="min-w-0 flex-col items-stretch gap-8">
          <Specimen caption="ViewOnlyNote">
            <Alert tone="neutral" icon={<Lock />} className="w-[36rem] max-w-full">You can view this page but not change it.</Alert>
          </Specimen>
          <Specimen caption="NoAccess">
            <EmptyState
              className="w-[36rem] max-w-full"
              size="lg"
              icon={Lock}
              titleAs="h1"
              title="You can't open this page"
              description="Your role, Finance, doesn't include it. Ask an admin if you need it."
              action={
                <a href="#" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  <House className="icon-size-md" />
                  Go to your Home
                </a>
              }
            />
          </Specimen>
        </Stage>
      </Section>
    </ComponentPage>
  ),
};
