"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

// Builds the CSV in the browser from the rows already on the page, so the
// file always matches what's on screen (same period, same branch).
// Numbers stay plain (Latin digits, no currency sign) so Excel can sum them;
// the BOM makes Excel read Arabic text as UTF-8.
function toCsv(rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    if (v === null) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export function ExportCsvButton({
  filename,
  rows,
  label,
  title,
}: {
  filename: string;
  rows: (string | number | null)[][];
  label: string;
  title?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      title={title}
      onClick={() => {
        const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      <Download className="size-4" />
      {label}
    </Button>
  );
}
