import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import type { DriverScore, ScorePart } from "@/domain/drivers/score";
import type { InsightsDictionary } from "@/i18n/insights-dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BadgeTone } from "@/components/atoms/badge";

type T = InsightsDictionary["score"];

export const bandTone: Record<DriverScore["band"], BadgeTone> = { good: "success", fair: "warning", coach: "danger" };

// Plain-language reason for one part of the score, with the numbers in it.
export function reasonText(part: ScorePart, ts: T, locale: Locale) {
  const f = Object.fromEntries(Object.entries(part.facts).map(([k, v]) => [k, formatNumber(v, locale)]));
  switch (part.key) {
    case "behaviour":
      return fill(ts.why.behaviour, f);
    case "onTime":
      return part.facts.total ? fill(ts.why.onTime, f) : ts.why.onTimeNone;
    case "fuel":
      return part.facts.count ? fill(ts.why.fuel, f) : ts.why.fuelNone;
    case "idle":
      return part.facts.count ? fill(ts.why.idle, f) : ts.why.idleNone;
    case "safety":
      return part.facts.count ? fill(ts.why.safety, f) : ts.why.safetyNone;
  }
}

export function ScoreNumber({ score, locale, className }: { score: DriverScore; locale: Locale; className?: string }) {
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        score.band === "coach" && "text-danger",
        score.band === "fair" && "text-warning",
        score.band === "good" && "text-success",
        className
      )}
    >
      {formatNumber(score.score, locale)}
    </span>
  );
}

// ▲ 4 / ▼ 3 against the previous 30 days: icon + number, never colour alone.
export function ScoreTrend({ current, previous, ts, locale }: { current: number; previous: number; ts: T; locale: Locale }) {
  const diff = current - previous;
  const label = diff > 0 ? fill(ts.up, { n: formatNumber(diff, locale) }) : diff < 0 ? fill(ts.down, { n: formatNumber(-diff, locale) }) : ts.same;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : ArrowRight;
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-0.5 text-caption tabular-nums",
        diff > 0 ? "text-success" : diff < 0 ? "text-danger" : "text-tertiary"
      )}
    >
      <Icon className="icon-size-sm rtl:-scale-x-100" aria-hidden />
      {diff !== 0 && formatNumber(Math.abs(diff), locale)}
      <span className="sr-only">{label}</span>
    </span>
  );
}

// The five parts as bars: how many points each part kept, and why it lost the rest.
export function ScoreBreakdown({ score, ts, locale }: { score: DriverScore; ts: T; locale: Locale }) {
  return (
    <ul className="space-y-4">
      {score.parts.map((p) => {
        const lost = p.max - p.points;
        return (
          <li key={p.key}>
            <div className="flex items-baseline justify-between gap-3 text-body">
              <span className="font-medium">{ts.parts[p.key]}</span>
              <span className="text-tertiary tabular-nums">
                {fill(ts.points, { points: formatNumber(p.points, locale), max: formatNumber(p.max, locale) })}
              </span>
            </div>
            <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-neutral-subtle" aria-hidden>
              <span className="bg-inverse/80" style={{ width: `${(p.points / p.max) * 100}%` }} />
              {lost > 0 && <span className="bg-danger-solid/40" style={{ width: `${(lost / p.max) * 100}%` }} />}
            </div>
            <p className={cn("mt-1 text-caption", lost > 0 ? "text-default" : "text-tertiary")}>
              {lost > 0 && (
                <span className="font-medium text-danger tabular-nums">
                  {new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en", { signDisplay: "always" }).format(-lost)} ·{" "}
                </span>
              )}
              {reasonText(p, ts, locale)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
