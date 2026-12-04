import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/atoms/button";
import { ConfirmDialog } from "@/components/molecules/alert-dialog";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › alert-dialog. Doc: docs/design-system/03-components/molecules/alert-dialog.md.

const DESCRIPTION = {
  ar: "تأكيد في نص الشاشة لأوامر محتاجة نظرة تانية (إيقاف يوزر، إلغاء دعوة). Esc و«إلغاء» بيقفلوه، والضغط برة مابيقفلهوش.",
  en: "A centered confirm for actions that need a second look (deactivate a user, revoke an invite). Esc and Cancel close it; it never closes on an outside click.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/alert-dialog",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function AlertDialogPage() {
  const [open, setOpen] = useState(false);
  const [destructive, setDestructive] = useState(true);
  const [title, setTitle] = useState("Deactivate Fahad Al-Otaibi?");
  const [description, setDescription] = useState("He can't sign in until you turn his account back on.");
  return (
    <ComponentPage name="alert-dialog" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("افتحه", "Open it")} description={L("اضغط الزرار عشان تفتح التأكيد.", "Press the button to open the confirm.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "destructive", kind: "boolean", value: destructive, onChange: setDestructive },
              { name: "title", kind: "text", value: title, onChange: setTitle },
              { name: "description", kind: "text", value: description, onChange: setDescription },
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption="trigger">
              <Button variant={destructive ? "danger" : "primary"} onClick={() => setOpen(true)}>
                {destructive ? "Deactivate" : "Confirm"}
              </Button>
            </Specimen>
            <ConfirmDialog
              open={open}
              onOpenChange={setOpen}
              title={title}
              description={description}
              confirmLabel={destructive ? "Deactivate" : "Confirm"}
              cancelLabel="Cancel"
              destructive={destructive}
              onConfirm={() => setOpen(false)}
            />
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const AlertDialog_: StoryObj = { name: "alert-dialog", render: () => <AlertDialogPage /> };
