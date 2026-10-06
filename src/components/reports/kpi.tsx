import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { fill } from "@/i18n/fill";
import { formatPct } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

export type KpiLabels = { change: string; changeHint: string; better: string; worse: string };

// A headline number for a report tab, with its change against the previous
// period of the same length when we have one.
export function Kpi({
  label,
  value,
  hint,
  change,
  goodWhenDown,
  locale,
  labels,
}: {
  label: string;
  value: string;
  hint?: string;
  change?: number | null;
  goodWhenDown?: boolean;
  locale: Locale;
  labels?: KpiLabels;
}) {
  const good = change != null && (goodWhenDown ? change < 0 : change > 0);
  const Icon = change != null && change < 0 ? TrendingDown : TrendingUp;
  return (
    <Card size="sm" className="break-inside-avoid">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
        {labels && change != null && change !== 0 ? (
          <div className="mt-1.5" title={labels.changeHint}>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                good ? "bg-status-ok/12 text-status-ok" : "bg-status-danger/12 text-status-danger"
              )}
            >
              <Icon className="size-3.5 rtl:-scale-x-100" aria-hidden />
              {fill(labels.change, { pct: formatPct(change, locale, true) })}
              <span className="sr-only">({good ? labels.better : labels.worse})</span>
            </span>
          </div>
        ) : (
          hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}
