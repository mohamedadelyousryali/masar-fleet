import { cn } from "@/lib/utils";
import { ReportFilters } from "@/components/reports/report-filters";
import type { InsightsDictionary } from "@/i18n/insights-dictionary";
import { dayString, lastDay, REPORT_DAY, type Period } from "@/lib/report-period";

// Period + branch, the same on every report tab and in the builder.
export function PeriodBar({
  period,
  branch,
  branches,
  earliest,
  now,
  tr,
  children,
  only,
  className,
}: {
  period: Period;
  branch: string | null;
  branches: { value: string; label: string }[];
  earliest: Date | null;
  now: Date;
  tr: InsightsDictionary["reports"];
  children?: React.ReactNode;
  only?: "period" | "branch";
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden", className)}>
      <ReportFilters
        range={period.range}
        branch={branch ?? "all"}
        from={dayString(period.from)}
        to={lastDay(period)}
        min={earliest ? dayString(earliest) : dayString(new Date(now.getTime() - 84 * REPORT_DAY))}
        max={dayString(now)}
        branches={branches.map((b) => ({ id: b.value, name: b.label }))}
        only={only}
        labels={{
          period: tr.period,
          weeks4: tr.weeks4,
          weeks8: tr.weeks8,
          weeks12: tr.weeks12,
          custom: tr.custom,
          from: tr.from,
          to: tr.to,
          apply: tr.apply,
          branch: tr.branch,
          allBranches: tr.allBranches,
        }}
      />
      {children}
    </div>
  );
}
