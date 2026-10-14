import Link from "next/link";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Figure } from "@/components/ui/figure";
import { formatPct } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

// A period number for the Overview: the value, its change against the
// previous period, and the weekly line under it. The whole tile opens the
// matching Reports tab, where the full chart lives.
export function PeriodTile({
  icon: Icon,
  label,
  value,
  change,
  goodWhenDown,
  weeks,
  href,
  locale,
  testId,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  change: number | null;
  goodWhenDown?: boolean;
  weeks: (number | null)[];
  href: string;
  locale: Locale;
  testId?: string;
}) {
  const shown = change != null && Math.abs(change) >= 0.05;
  const good = shown && (goodWhenDown ? change! < 0 : change! > 0);
  const Trend = change != null && change < 0 ? TrendingDown : TrendingUp;
  return (
    <Card size="sm" className="transition-colors hover:bg-muted/50" data-testid={testId}>
      <Link prefetch={false} href={href} className="flex h-full flex-col gap-2 px-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Icon className="size-3.5" aria-hidden />
          <span className="truncate">{label}</span>
        </p>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-2xl leading-tight font-semibold tabular-nums">
              <Figure value={value} />
            </p>
            <p className="h-4 text-xs">
              {shown && (
                <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", good ? "text-success" : "text-danger")}>
                  <Trend className="size-3.5 rtl:-scale-x-100" aria-hidden />
                  {formatPct(change!, locale, true)}
                </span>
              )}
            </p>
          </div>
          <Sparkline values={weeks} />
        </div>
      </Link>
    </Card>
  );
}

// One line, week by week, no axes: the shape only. Time runs with the
// reading direction, like the Reports charts.
function Sparkline({ values }: { values: (number | null)[] }) {
  const W = 96;
  const H = 32;
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return null;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * (W - 4) + 2 : W / 2);
  const y = (v: number) => (max === min ? H / 2 : H - 3 - ((v - min) / (max - min)) * (H - 6));
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0 overflow-visible text-primary rtl:-scale-x-100" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last.i)} cy={y(last.v)} r={2.5} fill="currentColor" />
    </svg>
  );
}
