import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { HEADER_ACTIONS_ID, HEADER_TITLE_ID, HeaderActions, HeaderTitle } from "@/components/atoms/header-actions";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › header-actions. Doc: docs/design-system/03-components/atoms/header-actions.md.
// A small top bar with the two empty slots the layout renders; the page
// below portals its title and actions into them.

const DESCRIPTION = {
  ar: "الـ top bar فيه مكانين فاضيين: عنوان الصفحة وأزرارها (تقرير جديد، تحميل، دعوة يوزر). الـ layout بيرسمهم فاضيين، والصفحة بتبعت عنوانها وأزرارها ليهم. فلاتر الجدول بتفضل جوه الصفحة.",
  en: "The top bar holds two empty slots: the page's title and its page-level actions (New report, Download, Invite user). The layout renders them empty; a page portals its title and actions into them. Table filters stay in the page body.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Atoms/header-actions",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function HeaderActionsPage() {
  return (
    <ComponentPage name="header-actions" level="atoms" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الـ bar والصفحة", "The bar and the page")} description={L("الـ bar فوق؛ الصفحة تحت بتملا المكانين.", "The bar on top; the page below fills both slots.")}>
        <Stage fill="page" className="min-w-0 flex-col items-stretch">
          <Specimen caption="top bar">
            <div className="flex h-12 w-[36rem] max-w-full items-center justify-between gap-3 rounded-lg border border-default bg-surface px-3">
              <div id={HEADER_TITLE_ID} className="min-w-0 truncate text-body font-semibold" />
              <div id={HEADER_ACTIONS_ID} className="flex items-center gap-2" />
            </div>
          </Specimen>
          <HeaderTitle>Reports</HeaderTitle>
          <HeaderActions>
            <Button size="sm" variant="secondary" leadingIcon={<Download />}>Download</Button>
            <Button size="sm" leadingIcon={<Plus />}>New report</Button>
          </HeaderActions>
        </Stage>
      </Section>
    </ComponentPage>
  );
}

export const HeaderActions_: StoryObj = { name: "header-actions", render: () => <HeaderActionsPage /> };
