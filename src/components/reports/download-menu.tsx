"use client";

import { ChevronDown, Download, FileSpreadsheet, Printer } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/molecules/dropdown-menu";
import { buildXlsx, saveBlob, type Sheet } from "@/lib/xlsx";
import { cn } from "@/lib/utils";

// One menu for every way out of a report (docs/ux/reports.md, "Downloads"):
// Excel with every table on the page, or the page as PDF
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
  labels: { download: string; excel: string; excelHint: string; pdf: string; pdfHint: string };
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "print:hidden")} data-testid="report-download">
        <Download className="icon-size-md" />
        {labels.download}
        <ChevronDown data-icon="inline-end" className="icon-size-sm icon-tertiary" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-64">
        {sheets.length > 0 && (
          <DropdownMenuItem onClick={() => saveBlob(buildXlsx(sheets, { rtl }), `${fileBase}.xlsx`)} className="items-start py-1.5">
            <FileSpreadsheet className="mt-0.5 icon-size-md" />
            <span>
              <span className="block">{labels.excel}</span>
              <span className="block text-caption text-tertiary">{labels.excelHint}</span>
            </span>
          </DropdownMenuItem>
        )}
        {sheets.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onClick={() => setTimeout(() => window.print(), 50)} className="items-start py-1.5">
          <Printer className="mt-0.5 icon-size-md" />
          <span>
            <span className="block">{labels.pdf}</span>
            <span className="block text-caption text-tertiary">{labels.pdfHint}</span>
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
      <p className="text-caption font-semibold [&:lang(en)]:tracking-wide text-tertiary uppercase">{appName}</p>
      <p className="mt-1 text-title">{title}</p>
      <p className="mt-1 text-caption text-tertiary">{lines.filter(Boolean).join(" · ")}</p>
    </div>
  );
}
