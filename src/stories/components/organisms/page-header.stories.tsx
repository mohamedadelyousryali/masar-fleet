import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { HEADER_ACTIONS_ID, HEADER_TITLE_ID } from "@/components/atoms/header-actions";
import { PageHeader } from "@/components/organisms/page-header";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › page-header. Doc: docs/design-system/03-components/organisms/page-header.md.
// A top bar with the layout's two empty slots; the header fills them.

const DESCRIPTION = {
  ar: "عنوان الصفحة وأزرارها، بيظهروا في الـ top bar مش فوق المحتوى. صفحة التفاصيل بتدّي `parent`، فالعنوان يبقى breadcrumb: الأب › العنوان، وده بدل زرار «رجوع» لوحده.",
  en: "The page's title and its page-level actions, shown in the top bar rather than above the content. A detail page passes `parent` and the title becomes a breadcrumb: Parent › Title, in place of a separate Back link.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Organisms/page-header",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

function PageHeaderPage() {
  const [title, setTitle] = useState("Reports");
  const [parent, setParent] = useState(false);
  const [actions, setActions] = useState(true);
  return (
    <ComponentPage name="page-header" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("في الـ top bar", "In the top bar")}
        description={L(
          "الـ layout بيرسم مكانين فاضيين في الـ bar، والـ page-header بيملاهم. كل صفحة فيها h1 واحد بس؛ صفحة التفاصيل اللي بترسم عنوانها الكبير بتدّي ownHeading.",
          "The layout draws two empty slots in the bar and page-header fills them. A page has one h1; a detail page that draws its own big title passes ownHeading."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "title", kind: "text", value: title, onChange: setTitle },
              { name: "parent", kind: "boolean", value: parent, onChange: setParent },
              { name: "actions", kind: "boolean", value: actions, onChange: setActions },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1 flex-col items-stretch">
            <Specimen caption="top bar">
              <div className="flex h-12 w-[36rem] max-w-full items-center justify-between gap-3 rounded-lg border border-default bg-surface px-3">
                <div id={HEADER_TITLE_ID} className="flex min-w-0 items-center" />
                <div id={HEADER_ACTIONS_ID} className="flex items-center gap-2" />
              </div>
            </Specimen>
            <PageHeader key={`${parent}`} title={title} parent={parent ? { label: "Vehicles", href: "#" } : undefined}>
              {actions && (
                <>
                  <Button size="sm" variant="secondary" leadingIcon={<Download />}>Download</Button>
                  <Button size="sm" leadingIcon={<Plus />}>New report</Button>
                </>
              )}
            </PageHeader>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const PageHeader_: StoryObj = { name: "page-header", render: () => <PageHeaderPage /> };
