"use client";

import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { buildCsv, saveBlob, type Cell } from "@/lib/xlsx";
import { cn } from "@/lib/utils";

// Saves the rows on screen as CSV (docs/ux/compliance.md, "Download").
export function CsvDownload({ rows, fileName, label }: { rows: Cell[][]; fileName: string; label: string }) {
  return (
    <button
      type="button"
      className={cn(buttonVariants({ size: "sm", variant: "outline" }), "gap-1.5")}
      onClick={() => saveBlob(buildCsv(rows), `${fileName}.csv`)}
      data-testid="tracker-download"
    >
      <Download className="size-4" />
      {label}
    </button>
  );
}
