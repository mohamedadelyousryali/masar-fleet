import Link from "next/link";
import { RadioTower, ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { StatusBadge } from "@/components/fleet/status-badge";
import { complianceSnapshot } from "@/db/queries/compliance";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { describeBlockReason } from "./describe";

const WASL_TONE = { transmitting: "ok", delayed: "warn", not_transmitting: "danger" } as const;

// Compliance on the vehicle profile: WASL status always, and a banner when
// the vehicle is blocked (with the reasons and the fix) or close to it.
export async function VehicleCompliance({ vehicleId, t, locale }: { vehicleId: string; t: Dictionary; locale: Locale }) {
  const snap = await complianceSnapshot(new Date(requestNow()));
  const row = snap.vehicles.find((r) => r.vehicle.id === vehicleId);
  if (!row) return null;
  const tc = t.compliance;
  const n = (x: number) => formatNumber(x, locale);
  const reasons = [...row.reasons, ...row.driverReasons];
  const soon = snap.docs.filter((d) => d.vehicleId === vehicleId && d.days >= 0 && d.days <= 30).sort((a, b) => a.days - b.days);
  const labels = { reasons: tc.reasons, documentType: t.documentType };
  const incident = row.incidents[0];
  const tone = reasons.length ? "danger" : soon.length || row.wasl.status === "delayed" ? "warn" : "ok";
  const Icon = tone === "danger" ? ShieldAlert : tone === "warn" ? Clock : ShieldCheck;

  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-start gap-3 rounded-xl border p-3 text-sm",
        tone === "danger" && "border-status-danger/40 bg-status-danger/5",
        tone === "warn" && "border-status-warn/40 bg-status-warn/5"
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "danger" ? "text-status-danger" : tone === "warn" ? "text-status-warn-foreground" : "text-status-ok"
        )}
      />
      <div className="min-w-0 flex-1">
        {reasons.length > 0 ? (
          <>
            <p className="font-medium text-status-danger">{tc.vehicleBlocked}</p>
            <ul className="mt-1 space-y-0.5">
              {reasons.map((r) => (
                <li key={r.kind === "wasl_not_transmitting" ? "wasl" : r.docId}>{describeBlockReason(r, labels, locale)}</li>
              ))}
            </ul>
          </>
        ) : soon.length > 0 ? (
          <>
            <p className="font-medium">{tc.vehicleWarn}</p>
            <ul className="mt-1 space-y-0.5 text-muted-foreground">
              {soon.map((d) => (
                <li key={d.id}>
                  {t.documentType[d.type]} · {fill(t.profile.daysLeft, { days: n(d.days) })}
                  {d.renewalStartedAt && <span className="text-status-info"> · {tc.renewalStarted}</span>}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="font-medium">{tc.categories.vehicle_docs}: {t.vehicles.allValid}</p>
        )}
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <RadioTower className="size-3.5" />
          {tc.wasl}
          <StatusBadge tone={WASL_TONE[row.wasl.status]}>{tc.waslStatus[row.wasl.status]}</StatusBadge>
          {row.wasl.silentMinutes > 0 && fill(tc.waslSilent, { min: n(row.wasl.silentMinutes) })}
          <span>· {tc.simulatedBadge}</span>
        </p>
      </div>
      <div className="flex gap-2">
        {incident && (
          <Link href={`/${locale}/incidents/${incident.id}`} className="rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-muted">
            {tc.incident}
          </Link>
        )}
        {tone !== "ok" && (
          <Link
            href={`/${locale}/compliance`}
            className={cn(
              "rounded-lg px-2.5 py-1 text-xs font-medium",
              tone === "danger" ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "border hover:bg-muted"
            )}
          >
            {tc.fixIt}
          </Link>
        )}
      </div>
    </div>
  );
}
