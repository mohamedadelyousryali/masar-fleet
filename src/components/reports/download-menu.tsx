"use client";

import { ChevronDown, Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { buildCsv, buildXlsx, saveBlob, type Sheet } from "@/lib/xlsx";
import { fill } from "@/i18n/fill";
import { cn } from "@/lib/utils";

// One menu for every way out of a report (docs/ux/reports.md, "Downloads"):
// Excel with every table on the page, a CSV per table, or the page as PDF
// through the browser's print dialog. Files are built from what's on screen,
// so they always match the period, branch and settings.
export function DownloadMenu({
  sheets,
  fileBase,
  rtl,
  labels,
}: {
  sheets: Sheet[];
  fileBase: string; // "masar-fuel_2026-07-01_2026-09-29"
  rtl: boolean;
  labels: { download: string; excel: string; excelHint: string; csv: string; pdf: string; pdfHint: string };
}) {
  const slug = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(buttonVariants({ size: "sm", variant: "outline" }), "print:hidden")} data-testid="report-download">
        <Download className="size-4" />
        {labels.download}
        <ChevronDown data-icon="inline-end" className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-64">
        {sheets.length > 0 && (
          <DropdownMenuItem onClick={() => saveBlob(buildXlsx(sheets, { rtl }), `${fileBase}.xlsx`)} className="items-start py-1.5">
            <FileSpreadsheet className="mt-0.5 size-4" />
            <span>
              <span className="block">{labels.excel}</span>
              <span className="block text-xs text-muted-foreground">{labels.excelHint}</span>
            </span>
          </DropdownMenuItem>
        )}
        {sheets.map((s, i) => (
          <DropdownMenuItem key={i} onClick={() => saveBlob(buildCsv(s.rows), `${fileBase}_${slug(s.name) || i + 1}.csv`)}>
            <FileText className="size-4" />
            {fill(labels.csv, { name: s.name })}
          </DropdownMenuItem>
        ))}
        {sheets.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onClick={() => setTimeout(() => window.print(), 50)} className="items-start py-1.5">
          <Printer className="mt-0.5 size-4" />
          <span>
            <span className="block">{labels.pdf}</span>
            <span className="block text-xs text-muted-foreground">{labels.pdfHint}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Only on paper: what this is, for which period, and when it was printed.
export function PrintHeader({ appName, title, lines }: { appName: string; title: string; lines: string[] }) {
  return (
    <div className="mb-6 hidden border-b pb-3 print:block">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{appName}</p>
      <p className="mt-1 text-xl font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{lines.filter(Boolean).join(" · ")}</p>
    </div>
  );
}
