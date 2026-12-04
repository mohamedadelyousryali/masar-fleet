import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { StatCard } from "@/components/molecules/stat-card";
import { fill } from "@/i18n/fill";
import { formatPct } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

export type KpiLabels = { change: string; changeHint: string; better: string; worse: string };

// A headline number for a report tab, with its change against the previous
// period of the same length when we have one (the line under the number).
export function Kpi({
  icon,
  label,
  value,
  change,
  goodWhenDown,
  info,
  locale,
  labels,
}: {
  icon?: LucideIcon;
  label: string;
  value: string;
  change?: number | null;
  goodWhenDown?: boolean;
  // How the number is worked out, behind an "i" beside the label.
  info?: { text: string; label: string };
  locale: Locale;
  labels?: KpiLabels;
}) {
  const good = change != null && (goodWhenDown ? change < 0 : change > 0);
  const Trend = change != null && change < 0 ? TrendingDown : TrendingUp;
  const sub =
    labels && change != null && Math.abs(change) >= 0.05 ? (
      <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", good ? "text-success" : "text-danger")} title={labels.changeHint}>
        <Trend className="size-3.5 rtl:-scale-x-100" aria-hidden />
        {formatPct(change, locale, true)}
        <span className="sr-only">
          {fill(labels.change, { pct: "" })} ({good ? labels.better : labels.worse})
        </span>
      </span>
    ) : undefined;
  return <StatCard icon={icon} label={label} value={value} info={info} sub={sub} />;
}
