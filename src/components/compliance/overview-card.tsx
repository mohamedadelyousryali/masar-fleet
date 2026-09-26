import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { blockingCount, complianceSnapshot } from "@/db/queries/compliance";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { pct } from "./describe";

// Overview tile: the compliance score and how many things block work now.
export async function ComplianceOverviewCard({ t, locale }: { t: Dictionary; locale: Locale }) {
  const snap = await complianceSnapshot(new Date(requestNow()));
  const blocked = snap.vehicles.filter((r) => r.reasons.length > 0 && r.vehicle.status !== "retired").length;
  const n = (x: number) => formatNumber(x, locale);
  return (
    <Link href={`/${locale}/compliance`}>
      <Card size="sm" className="h-full transition hover:ring-foreground/20">
        <CardContent>
          <p className="text-xs text-muted-foreground">{t.compliance.overviewTitle}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className={cn("text-2xl font-semibold tabular-nums", snap.score.score > SCORE_TARGET ? "text-status-ok" : "text-status-warn-foreground")}>
              {pct(snap.score.score, locale)}
            </span>
            <span className={cn("text-xs", blockingCount(snap) > 0 ? "text-status-danger" : "text-muted-foreground")}>
              {blocked > 0 ? fill(t.compliance.overviewBlocked, { n: n(blocked) }) : t.compliance.overviewOk}
            </span>
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
