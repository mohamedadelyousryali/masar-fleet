import { useId } from "react";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { formatPct } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

// A period number for the Overview, on the shared StatCard: the value, its
// change against the previous period, and the weekly shape at the end. The
// whole card opens the matching Reports tab, where the full chart lives.
export function PeriodTile({
  icon,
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
    <StatCard
      icon={icon}
      label={label}
      value={value}
      href={href}
      testId={testId}
      sub={
        shown ? (
          <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", good ? "text-success" : "text-danger")}>
            <Trend className="size-3.5 rtl:-scale-x-100" aria-hidden />
            {formatPct(change!, locale, true)}
          </span>
        ) : undefined
      }
      aside={<Sparkline values={weeks} />}
    />
  );
}

// One line, week by week, no axes: the shape only, with a soft area under it
// fading to nothing. Time runs with the reading direction, like the charts.
function Sparkline({ values }: { values: (number | null)[] }) {
  const id = useId();
  const W = 80;
  const H = 36;
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return null;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * (W - 4) + 2 : W / 2);
  const y = (v: number) => (max === min ? H / 2 : H - 3 - ((v - min) / (max - min)) * (H - 8));
  const line = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.at(-1)!.i).toFixed(1)},${H} L${x(pts[0].i).toFixed(1)},${H} Z`;
  const last = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0 overflow-visible text-brand rtl:-scale-x-100" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.28} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last.i)} cy={y(last.v)} r={2.5} fill="currentColor" stroke="var(--background-color-surface)" strokeWidth={1.5} />
    </svg>
  );
}
