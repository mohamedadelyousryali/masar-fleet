import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "@/components/atoms/badge";
import { PlateNumber } from "@/components/atoms/plate-number";
import {
  Table,
  TableBody,
  TableHeader,
  TABLE_HEADER_VARIANTS,
  TABLE_INSETS,
  TABLE_SIZES,
  tableRowLinkClass,
  type TableHeaderVariant,
  type TableInset,
  type TableSize,
} from "@/components/molecules/table";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";
import { cn } from "@/lib/utils";

// Components › Molecules › table. Doc: docs/design-system/03-components/molecules/table.md.
// One page: pick the properties, the stage shows a table with them.

const DESCRIPTION = {
  ar: "الجدول الواحد: `<table>` بيظبط خلايا الـ header والـ body بتوعه، والصفحة بتكتب `<tr>` و`<th>` و`<td>` عادي. صفوفه فيها badges و plates و buttons، عشان كده molecule. الجدول بالبحث والفلاتر هو `data-table`.",
  en: "The one table: a `<table>` that styles its own header and body cells, so a page keeps writing native `<tr>`, `<th>` and `<td>`. Its rows hold badges, plates and buttons, so it is a molecule. The table with search and filters is `data-table`.",
};
const L = (ar: string, en: string) => ({ ar, en });
const ROWS = [
  { letters: "ن و و", number: "2121", vehicle: "Hino 300", status: "Available", tone: "success" as const, driver: "Abdullah Al-Qahtani", km: "633,965 km" },
  { letters: "ر ل ع", number: "7404", vehicle: "Hyundai H100", status: "In maintenance", tone: "info" as const, driver: "Fahad Al-Otaibi", km: "515,290 km" },
  { letters: "ط د ن", number: "9618", vehicle: "Mitsubishi Fuso Canter", status: "Blocked", tone: "danger" as const, driver: "Saad Al-Shehri", km: "84,812 km" },
];

const meta = {
  title: "Components/Molecules/table",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function TablePage() {
  const { locale } = useStoryEnv();
  const [size, setSize] = useState<TableSize>("md");
  const [inset, setInset] = useState<TableInset>("md");
  const [header, setHeader] = useState<TableHeaderVariant>("tinted");
  const [nowrap, setNowrap] = useState(true);
  const [rowLink, setRowLink] = useState(true);
  return (
    <ComponentPage name="table" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("الجدول", "The table")}
        description={L(
          "غيّر الـ properties والجدول يتغير. size ارتفاع الصف: md للقوايم، sm للـ boards والـ panels، xs لمعاينة ملف مستورد. inset المسافة الجانبية: md لما الأعمدة كتير، lg لما قليلة. row link بيخلي الصف كله يفتح.",
          "Change the properties and the table follows. size is the row height: md for lists, sm for boards and panels, xs for an imported file's preview. inset is the side padding: md for many columns, lg for few. row link makes the whole row open."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: TABLE_SIZES, value: size, onChange: (v) => setSize(v as TableSize) },
              { name: "inset", kind: "select", options: TABLE_INSETS, value: inset, onChange: (v) => setInset(v as TableInset), disabled: size === "xs" },
              { name: "header", kind: "select", options: TABLE_HEADER_VARIANTS, value: header, onChange: (v) => setHeader(v as TableHeaderVariant) },
              { name: "nowrap", kind: "boolean", value: nowrap, onChange: setNowrap },
              { name: "row link", kind: "boolean", value: rowLink, onChange: setRowLink },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1">
            <Specimen caption={`size="${size}" inset="${inset}"`}>
              <div className="w-full overflow-x-auto rounded-xl border border-default bg-surface">
                <Table size={size} inset={inset} nowrap={nowrap}>
                  <TableHeader variant={header}>
                    <tr>
                      <th>Plate</th>
                      <th>Vehicle</th>
                      <th>Status</th>
                      <th>Driver</th>
                      <th className="text-end!">Odometer</th>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {ROWS.map((r) => (
                      <tr key={r.number} className={cn(rowLink && tableRowLinkClass)}>
                        <td><PlateNumber letters={r.letters} number={r.number} row={locale} /></td>
                        <td className="font-medium">{r.vehicle}</td>
                        <td><Badge dot tone={r.tone}>{r.status}</Badge></td>
                        <td>{r.driver}</td>
                        <td className="text-end tabular-nums">{r.km}</td>
                      </tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Table_: StoryObj = { name: "table", render: () => <TablePage /> };
