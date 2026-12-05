import Link from "next/link";
import { buttonVariants } from "@/components/atoms/button";
import { RadioTower, ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { Badge } from "@/components/atoms/badge";
import { complianceSnapshot } from "@/db/queries/compliance";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { describeBlockReason } from "./describe";

const WASL_TONE = { transmitting: "success", delayed: "warning", not_transmitting: "danger" } as const;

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
        "mb-6 flex flex-wrap items-start gap-3 rounded-xl border p-3 text-body",
        tone === "danger" && "border-danger/40 bg-danger-solid/5",
        tone === "warn" && "border-warning/40 bg-warning-solid/5"
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 icon-size-md shrink-0",
          tone === "danger" ? "icon-danger" : tone === "warn" ? "icon-warning" : "icon-success"
        )}
      />
      <div className="min-w-0 flex-1">
        {reasons.length > 0 ? (
          <>
            <p className="font-medium text-danger">{tc.vehicleBlocked}</p>
            <ul className="mt-1 space-y-0.5">
              {reasons.map((r) => (
                <li key={r.kind === "wasl_not_transmitting" ? "wasl" : r.docId}>{describeBlockReason(r, labels, locale)}</li>
              ))}
            </ul>
          </>
        ) : soon.length > 0 ? (
          <>
            <p className="font-medium">{tc.vehicleWarn}</p>
            <ul className="mt-1 space-y-0.5 text-tertiary">
              {soon.map((d) => (
                <li key={d.id}>
                  {t.documentType[d.type]} · {fill(t.profile.daysLeft, { days: n(d.days) })}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="font-medium">{tc.categories.vehicle_docs}: {t.vehicles.allValid}</p>
        )}
        <p className="mt-2 flex flex-wrap items-center gap-2 text-caption text-tertiary">
          <RadioTower className="icon-size-sm" />
          {tc.wasl}
          <Badge dot tone={WASL_TONE[row.wasl.status]}>{tc.waslStatus[row.wasl.status]}</Badge>
          {row.wasl.silentMinutes > 0 && fill(tc.waslSilent, { min: n(row.wasl.silentMinutes) })}
          <span>· {tc.simulatedBadge}</span>
        </p>
      </div>
      <div className="flex gap-2">
        {incident && (
          <Link prefetch={false} href={`/${locale}/incidents/${incident.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
            {tc.incident}
          </Link>
        )}
        {tone !== "ok" && (
          <Link prefetch={false}
            href={`/${locale}/compliance`}
            className={cn(
              "rounded-lg px-2.5 py-1 text-label",
              tone === "danger" ? "bg-brand-solid text-on-brand hover:bg-brand-solid-hover" : "border hover:bg-neutral-subtle"
            )}
          >
            {tc.fixIt}
          </Link>
        )}
      </div>
    </div>
  );
}
