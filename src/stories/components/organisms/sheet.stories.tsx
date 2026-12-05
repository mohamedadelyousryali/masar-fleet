import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/atoms/input";
import { Field } from "@/components/molecules/field";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/organisms/sheet";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › sheet. Doc: docs/design-system/03-components/organisms/sheet.md.
// Pick the side, then open it from the button.

const DESCRIPTION = {
  ar: "لوح بيطلع فوق الصفحة من الجنب وفيه form كامل: إضافة يوزر، ورشة، حفظ تقرير، قفل أمر شغل. زي الـ modal: الصفحة وراه بتغمق، وEsc أو X بيقفله.",
  en: "A panel that slides over the page from a side and holds a whole form: add a user, a workshop, save a report, close a work order. Like a modal: the page behind dims, and Esc or the X closes it.",
};
const L = (ar: string, en: string) => ({ ar, en });
const SIDES = ["right", "left", "bottom", "top"] as const;
type Side = (typeof SIDES)[number];

const meta = {
  title: "Components/Organisms/sheet",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

function SheetPage() {
  const [side, setSide] = useState<Side>("right");
  const [close, setClose] = useState(true);
  const [title, setTitle] = useState("New workshop");
  return (
    <ComponentPage name="sheet" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("افتحه", "Open it")}
        description={L(
          "في المكتب بيطلع من الـ end (يمين في الإنجليزي، شمال في العربي). Header فيه العنوان والوصف، والـ form في النص، والأزرار في الـ footer.",
          "In the office it comes from the end (right in English, left in Arabic). The header holds the title and a line, the form sits in the middle, the buttons in the footer."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "side", kind: "select", options: SIDES, value: side, onChange: (v) => setSide(v as Side) },
              { name: "showCloseButton", kind: "boolean", value: close, onChange: setClose },
              { name: "title", kind: "text", value: title, onChange: setTitle },
            ]}
          />
          <Stage className="min-w-0 flex-1">
            <Specimen caption={`side ${side}`}>
              <Sheet>
                <SheetTrigger render={<Button>Open sheet</Button>} />
                <SheetContent side={side} showCloseButton={close}>
                  <SheetHeader>
                    <SheetTitle>{title}</SheetTitle>
                    <SheetDescription>Work orders can be sent to it once it is saved.</SheetDescription>
                  </SheetHeader>
                  <div className="flex flex-col gap-4 px-4">
                    <Field label="Name">
                      <Input defaultValue="Al-Malqa Motors" />
                    </Field>
                    <Field label="Phone">
                      <Input dir="ltr" defaultValue="+966 11 000 0000" />
                    </Field>
                  </div>
                  <SheetFooter>
                    <Button>Save</Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Sheet_: StoryObj = { name: "sheet", render: () => <SheetPage /> };
