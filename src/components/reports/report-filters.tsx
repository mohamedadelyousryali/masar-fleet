"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/atoms/button";
import { control, SelectMenu } from "@/components/molecules/select-menu";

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
  only,
}: {
  range: string;
  branch: string;
  from: string;
  to: string;
  min: string;
  max: string;
  branches: { id: string; name: string }[];
  labels: Labels;
  /** Show just one of the two controls (the overview splits them). */
  only?: "period" | "branch";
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

  // Same controls as the DataTable toolbar, with a brand border once a
  // filter narrows the data.
  const dateLabel = "flex items-center gap-1.5 text-caption text-tertiary";
  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={pending}>
      {only !== "branch" && (
        <SelectMenu
          label={labels.period}
          value={mode}
          options={[
            { value: "4", label: labels.weeks4 },
            { value: "8", label: labels.weeks8 },
            { value: "12", label: labels.weeks12 },
            { value: "custom", label: labels.custom },
          ]}
          onChange={(v) => {
            setMode(v);
            if (v !== "custom") go({ range: v });
          }}
        />
      )}
      {only !== "branch" && mode === "custom" && (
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
              className={cn(control, "px-2 text-default")}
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
              className={cn(control, "px-2 text-default")}
            />
          </label>
          <Button type="submit" variant="outline" size="sm" disabled={pending}>
            {labels.apply}
          </Button>
        </form>
      )}
      {only !== "period" && (
        <SelectMenu
          label={labels.branch}
          value={branch}
          active={branch !== "all"}
          options={[{ value: "all", label: labels.allBranches }, ...branches.map((b) => ({ value: b.id, label: b.name }))]}
          onChange={(v) => go({ branch: v })}
        />
      )}
      {pending && <LoaderCircle className="icon-size-md animate-spin icon-tertiary" aria-hidden />}
    </div>
  );
}
