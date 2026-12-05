import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Download, Plus } from "lucide-react";
import { Badge } from "@/components/atoms/badge";
import { Button } from "@/components/atoms/button";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Table, TableBody, TableHeader } from "@/components/molecules/table";
import { DataTable, type DataTableFilter } from "@/components/organisms/data-table";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › data-table. Doc: docs/design-system/03-components/organisms/data-table.md.
// The list layout every table page uses: toolbar, table, pagination.

const DESCRIPTION = {
  ar: "الشكل الواحد لكل صفحات الجداول: بحث وفلاتر وأزرار فوق، الجدول في النص، والـ pagination تحت. كل حاجة في الـ URL، والجدول بس هو اللي بيعمل scroll وصف العناوين ثابت.",
  en: "The one layout for every list page: search, filters and actions on top, the table in the middle, pagination below. Everything lives in the URL; only the table scrolls and its header row sticks.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Organisms/data-table",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

const LABELS = {
  search: "Plate, driver or route",
  all: "All",
  clear: "Clear",
  noResults: "No vehicles match these filters.",
  rows: "Rows",
  prev: "Previous page",
  next: "Next page",
  page: "Page {page}",
  pagination: "Pages",
};

const FILTERS: DataTableFilter[] = [
  { key: "status", label: "Status", options: [{ value: "moving", label: "Moving" }, { value: "idle", label: "Idle" }] },
  { key: "branch", label: "Branch", options: [{ value: "ruh", label: "Riyadh" }, { value: "dmm", label: "Dammam" }] },
  { key: "attention", label: "Needs attention", toggle: true, count: "3" },
];

const ROWS = [
  { plate: ["6032", "ى ص ط"], driver: "Khalid Al-Ghamdi", branch: "Riyadh", status: ["Moving", "success"] },
  { plate: ["9224", "س ك ق"], driver: "Ahmed Abdelfattah", branch: "Dammam", status: ["Idle", "neutral"] },
  { plate: ["8749", "هـ ل ا"], driver: "Manoj Yadav", branch: "Riyadh", status: ["In workshop", "warning"] },
  { plate: ["1518", "ص ن ك"], driver: "Muhammad Imran", branch: "Riyadh", status: ["Moving", "success"] },
] as const;

function DataTablePage() {
  const [filters, setFilters] = useState(true);
  const [actions, setActions] = useState(true);
  const [empty, setEmpty] = useState(false);
  return (
    <ComponentPage name="data-table" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("صفحة جدول", "A list page")}
        description={L(
          "الفلاتر dropdowns أو switch، و«مسح» بيظهر بس لما فيه فلتر شغال. الأزرار (تحميل، إضافة) على الـ end. لما مفيش نتايج بيظهر سطر واحد مكان الصفوف.",
          "Filters are dropdowns or a switch; Clear shows only while one is on. Actions (download, add) sit at the end. With no results, one line replaces the rows."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "filters", kind: "boolean", value: filters, onChange: setFilters },
              { name: "actions", kind: "boolean", value: actions, onChange: setActions },
              { name: "empty", kind: "boolean", value: empty, onChange: setEmpty },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1 flex-col items-stretch">
            <Specimen caption="DataTable">
              <div className="flex h-[30rem] w-[44rem] max-w-full flex-col">
                <DataTable
                  filters={filters ? FILTERS : []}
                  actions={
                    actions && (
                      <>
                        <Button size="sm" variant="secondary" leadingIcon={<Download />}>Download</Button>
                        <Button size="sm" leadingIcon={<Plus />}>Add vehicle</Button>
                      </>
                    )
                  }
                  summary={empty ? "0 of 0" : "1–4 of 4"}
                  page={1}
                  pages={1}
                  size={20}
                  empty={empty}
                  labels={LABELS}
                >
                  <Table>
                    <TableHeader>
                      <tr>
                        <th>Vehicle</th>
                        <th>Driver</th>
                        <th>Branch</th>
                        <th>Status</th>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {ROWS.map((r) => (
                        <tr key={r.plate[0]}>
                          <td>
                            <PlateNumber row="en" number={r.plate[0]} letters={r.plate[1]} />
                          </td>
                          <td>{r.driver}</td>
                          <td>{r.branch}</td>
                          <td>
                            <Badge dot tone={r.status[1]}>{r.status[0]}</Badge>
                          </td>
                        </tr>
                      ))}
                    </TableBody>
                  </Table>
                </DataTable>
              </div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const DataTable_: StoryObj = { name: "data-table", render: () => <DataTablePage /> };
