import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Download, MoreHorizontal, Pencil, Trash } from "lucide-react";
import { Button } from "@/components/atoms/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/molecules/dropdown-menu";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › dropdown-menu. Doc: docs/design-system/03-components/molecules/dropdown-menu.md.

const DESCRIPTION = {
  ar: "قايمة أوامر بتفتح من زرار: تعديل، تحميل، حذف. لما تبقى الأوامر أكتر من اتنين أو تلاتة، بتستخبى ورا زرار `ghost` بأيقونة ⋯. الحذف بيبقى آخر واحد وبلون danger.",
  en: "A list of actions that opens from a button: edit, download, delete. When there are more than two or three, they hide behind a `ghost` icon button (⋯). Delete comes last, in danger.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Molecules/dropdown-menu",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function DropdownMenuPage() {
  const [label, setLabel] = useState(true);
  const [icons, setIcons] = useState(true);
  const [destructive, setDestructive] = useState(true);
  const [disabled, setDisabled] = useState(false);
  return (
    <ComponentPage name="dropdown-menu" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("القايمة مفتوحة", "The menu, open")}
        description={L("القايمة مفتوحة على طول هنا عشان تشوفها. عدّي بالماوس أو بالأسهم على العناصر.", "The menu is held open here so you can see it. Move over the items with the pointer or the arrow keys.")}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "group label", kind: "boolean", value: label, onChange: setLabel },
              { name: "icons", kind: "boolean", value: icons, onChange: setIcons },
              { name: "destructive item", kind: "boolean", value: destructive, onChange: setDestructive },
              { name: "disabled item", kind: "boolean", value: disabled, onChange: setDisabled },
            ]}
          />
          <Stage className="min-h-80 min-w-0 flex-1 items-start justify-center">
            <Specimen caption="open">
              <DropdownMenu open modal={false}>
                <DropdownMenuTrigger render={<Button variant="ghost" iconOnly aria-label="More" />}>
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    {label && <DropdownMenuLabel>Work order</DropdownMenuLabel>}
                    <DropdownMenuItem>{icons && <Pencil />}Edit</DropdownMenuItem>
                    <DropdownMenuItem disabled={disabled}>{icons && <Download />}Download PDF</DropdownMenuItem>
                  </DropdownMenuGroup>
                  {destructive && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive">{icons && <Trash />}Delete</DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const DropdownMenu_: StoryObj = { name: "dropdown-menu", render: () => <DropdownMenuPage /> };
