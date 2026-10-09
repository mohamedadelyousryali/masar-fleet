import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/info-tip";
import { fill } from "@/i18n/fill";
import { formatPct } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { Figure } from "@/components/ui/figure";

export type KpiLabels = { change: string; changeHint: string; better: string; worse: string };

// A headline number for a report tab, with its change against the previous
// period of the same length when we have one.
export function Kpi({
  label,
  value,
  change,
  goodWhenDown,
  info,
  locale,
  labels,
}: {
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
  const Icon = change != null && change < 0 ? TrendingDown : TrendingUp;
  return (
    <Card className="break-inside-avoid">
      <CardContent>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {label}
          {info && <InfoTip text={info.text} label={info.label} />}
        </p>
        {/* The number, and beside it only how much it moved (colored: green
            when it moved the right way). What it's compared with is in the title. */}
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <p className="text-2xl font-semibold tabular-nums"><Figure value={value} /></p>
          {labels && change != null && Math.abs(change) >= 0.05 && (
            <p
              className={cn("inline-flex items-center gap-1 text-xs font-medium tabular-nums", good ? "text-success" : "text-danger")}
              title={labels.changeHint}
            >
              <Icon className="size-3.5 self-center rtl:-scale-x-100" aria-hidden />
              {formatPct(change, locale, true)}
              <span className="sr-only">
                {fill(labels.change, { pct: "" })} ({good ? labels.better : labels.worse})
              </span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
