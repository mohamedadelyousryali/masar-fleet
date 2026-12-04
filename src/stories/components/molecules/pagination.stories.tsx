import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Pagination } from "@/components/molecules/pagination";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";

// Components › Molecules › pagination. Doc: docs/design-system/03-components/molecules/pagination.md.

const DESCRIPTION = {
  ar: "شريط الصفحات الواحد لكل لستة: «صفوف [20] ······ ١–٢٠ من ١٤٧  ‹ ١ ٢ … ٨ ›». بيعرض الحالة وبيبلغ بالضغطات بس، فالصفحة تحفظ الصفحة في الـ URL أو في state.",
  en: "The one pagination bar for every list: Rows [20] ······ 1–20 of 147  ‹ 1 2 … 8 ›. It only shows state and reports clicks, so a page can keep its paging in the URL or in local state.",
};
const L = (ar: string, en: string) => ({ ar, en });
const TOTAL = 147;
const SIZES = [10, 20, 50] as const;

const meta = {
  title: "Components/Molecules/pagination",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PaginationPage() {
  const { locale } = useStoryEnv();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [disabled, setDisabled] = useState(false);
  const pages = Math.ceil(TOTAL / size);
  const from = (page - 1) * size + 1;
  const to = Math.min(TOTAL, page * size);
  return (
    <ComponentPage name="pagination" level="molecules" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الشريط", "The bar")} description={L("اضغط على الصفحات وغيّر عدد الصفوف. disabled بيقفل الشريط وهو بيحمّل.", "Press the pages and change the row count. disabled locks the bar while the next page loads.")}>
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls controls={[{ name: "disabled", kind: "boolean", value: disabled, onChange: setDisabled }]} />
          <Stage className="min-w-0 flex-1">
            <Specimen caption={`page ${page} of ${pages}`}>
              <Pagination
                className="w-[36rem] max-w-full"
                page={page}
                pages={pages}
                size={size}
                sizes={SIZES}
                summary={`${from}–${to} of ${TOTAL}`}
                locale={locale}
                labels={{ rows: "Rows", prev: "Previous page", next: "Next page", page: "Page {page}", pagination: "Pagination" }}
                disabled={disabled}
                onPage={setPage}
                onSize={(s) => (setSize(s), setPage(1))}
              />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Pagination_: StoryObj = { name: "pagination", render: () => <PaginationPage /> };
