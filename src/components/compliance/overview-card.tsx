import Link from "next/link";
import { blockingCount, complianceSnapshot } from "@/db/queries/compliance";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { pct } from "./describe";
import { Figure } from "@/components/ui/figure";

// Overview stat: the compliance score and how many things block work now.
export async function ComplianceOverviewStat({ t, locale, className }: { t: Dictionary; locale: Locale; className?: string }) {
  const snap = await complianceSnapshot(new Date(requestNow()));
  const blocked = snap.vehicles.filter((r) => r.reasons.length > 0 && r.vehicle.status !== "retired").length;
  const n = (x: number) => formatNumber(x, locale);
  return (
    <Link prefetch={false} href={`/${locale}/compliance`} className={className}>
      <p className="text-xs text-muted-foreground">{t.compliance.overviewTitle}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", snap.score.score > SCORE_TARGET ? "text-success" : "text-warning-text")}>
        <Figure value={pct(snap.score.score, locale)} />
      </p>
      <p className={cn("mt-0.5 text-xs", blockingCount(snap) > 0 ? "text-danger" : "text-muted-foreground")}>
        {blocked > 0 ? fill(t.compliance.overviewBlocked, { n: n(blocked) }) : t.compliance.overviewOk}
      </p>
    </Link>
  );
}
