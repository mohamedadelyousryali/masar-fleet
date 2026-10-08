"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Labels = {
  period: string;
  weeks4: string;
  weeks8: string;
  weeks12: string;
  custom: string;
  from: string;
  to: string;
  apply: string;
  branch: string;
  allBranches: string;
};

// Filters live in the URL (?range=8&branch=ruh), so a filtered report can be
// bookmarked or shared, and the server renders exactly what was asked for.
export function ReportFilters({
  range,
  branch,
  from,
  to,
  min,
  max,
  branches,
  labels,
}: {
  range: string;
  branch: string;
  from: string;
  to: string;
  min: string;
  max: string;
  branches: { id: string; name: string }[];
  labels: Labels;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const [pending, start] = useTransition();
  const [custom, setCustom] = useState({ from, to });
  const [mode, setMode] = useState(range);

  const go = (next: Record<string, string>) => {
    // Keep everything else in the URL (the tab, the builder's settings).
    const params = new URLSearchParams(current.toString());
    for (const [k, v] of Object.entries({ range, branch, ...next })) params.set(k, v);
    if (params.get("branch") === "all") params.delete("branch");
    if (params.get("range") !== "custom") {
      params.delete("from");
      params.delete("to");
    }
    start(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  };

  // Same controls as the DataTable toolbar: muted fill, the label inside the
  // option text, and a primary border once a filter narrows the data.
  const select = "h-9 rounded-lg border bg-card px-2 text-sm shadow-xs dark:bg-muted/60 dark:shadow-none";
  const dateLabel = "flex items-center gap-1.5 text-xs text-muted-foreground";
  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={pending}>
      <label className="flex items-center">
        <span className="sr-only">{labels.period}</span>
        <select
          className={cn(select, "border-transparent")}
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            if (e.target.value !== "custom") go({ range: e.target.value });
          }}
        >
          <option value="4">{labels.period}: {labels.weeks4}</option>
          <option value="8">{labels.period}: {labels.weeks8}</option>
          <option value="12">{labels.period}: {labels.weeks12}</option>
          <option value="custom">{labels.period}: {labels.custom}</option>
        </select>
      </label>
      {mode === "custom" && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go({ range: "custom", from: custom.from, to: custom.to });
          }}
        >
          <label className={dateLabel}>
            {labels.from}
            <input
              type="date"
              required
              min={min}
              max={custom.to || max}
              value={custom.from}
              onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
              className={cn(select, "border-transparent text-foreground")}
            />
          </label>
          <label className={dateLabel}>
            {labels.to}
            <input
              type="date"
              required
              min={custom.from || min}
              max={max}
              value={custom.to}
              onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
              className={cn(select, "border-transparent text-foreground")}
            />
          </label>
          <Button type="submit" variant="outline" className="h-9" disabled={pending}>
            {labels.apply}
          </Button>
        </form>
      )}
      <label className="flex items-center">
        <span className="sr-only">{labels.branch}</span>
        <select
          className={cn(select, branch !== "all" ? "border-primary text-brand-text" : "border-transparent")}
          value={branch}
          onChange={(e) => go({ branch: e.target.value })}
        >
          <option value="all">{labels.branch}: {labels.allBranches}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {labels.branch}: {b.name}
            </option>
          ))}
        </select>
      </label>
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />}
    </div>
  );
}
