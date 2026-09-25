import Link from "next/link";
import { FileWarning, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, type Tone } from "@/components/fleet/status-badge";
import { getOverview } from "@/db/queries/fleet";
import { blocksVehicle } from "@/domain/compliance/expiry";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function OverviewPage() {
  const [t, locale, user, data] = await Promise.all([
    getDictionary(),
    getLocale(),
    getCurrentUser(),
    getOverview(),
  ]);
  const n = (x: number) => formatNumber(x, locale);
  const name = user ? (locale === "ar" ? user.nameAr : user.nameEn).split(" ")[0] : "";

  const kpis: { key: keyof typeof data.kpis; tone: Tone }[] = [
    { key: "total", tone: "neutral" },
    { key: "active", tone: "ok" },
    { key: "maintenance", tone: "info" },
    { key: "blocked", tone: "danger" },
    { key: "drivers", tone: "ok" },
    { key: "expiring", tone: "warn" },
  ];

  return (
    <>
      <PageHeader title={t.overview.title} description={fill(t.overview.greeting, { name })} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(({ key, tone }) => (
          <Card key={key} size="sm">
            <CardContent>
              <p className="text-xs text-muted-foreground">{t.overview.kpi[key]}</p>
              <p
                className={cn(
                  "mt-1 text-2xl font-semibold tabular-nums",
                  tone === "danger" && data.kpis[key] > 0 && "text-status-danger",
                  tone === "warn" && data.kpis[key] > 0 && "text-status-warn-foreground"
                )}
              >
                {n(data.kpis[key])}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.overview.attention}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.attention.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-muted-foreground">{t.overview.attentionEmpty}</p>
            ) : (
              <ul className="divide-y">
                {data.attention.map((d) => {
                  const doc = t.documentType[d.type];
                  const expired = d.status === "expired";
                  // Only critical vehicle documents stop a vehicle (D6).
                  const blocking = !!d.vehicle && blocksVehicle(d.type, d.status);
                  const Icon = expired ? ShieldAlert : FileWarning;
                  const message = blocking
                    ? fill(t.overview.blockedBecause, { doc, days: n(-d.days) })
                    : expired
                      ? fill(t.overview.expiredAgo, { doc, days: n(-d.days) })
                      : fill(t.overview.expiresIn, { doc, days: n(d.days) });
                  const who = d.vehicle
                    ? null
                    : d.driver && (locale === "ar" ? d.driver.nameAr : d.driver.nameEn);
                  return (
                    <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          expired ? "text-status-danger" : "text-status-warn-foreground"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{message}</p>
                        {who && <p className="truncate text-xs text-muted-foreground">{who}</p>}
                      </div>
                      {d.vehicle && (
                        <Link href={`/${locale}/vehicles`}>
                          <PlateNumber letters={d.vehicle.plateLetters} number={d.vehicle.plateNumber} />
                        </Link>
                      )}
                      <StatusBadge tone={expiryTone[d.status]}>{t.expiry[d.status]}</StatusBadge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.overview.byBranch}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.byBranch.map((b) => (
              <div key={b.id}>
                <div className="flex justify-between text-sm">
                  <span>{locale === "ar" ? b.nameAr : b.nameEn}</span>
                  <span className="text-muted-foreground tabular-nums">{n(b.total)}</span>
                </div>
                {/* Stacked bar: available / maintenance / blocked / other */}
                <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted">
                  <span className="bg-status-ok" style={{ width: `${(b.active / b.total) * 100}%` }} />
                  <span className="bg-status-info" style={{ width: `${(b.maintenance / b.total) * 100}%` }} />
                  <span className="bg-status-danger" style={{ width: `${(b.blocked / b.total) * 100}%` }} />
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
              <Legend className="bg-status-ok" label={t.vehicleStatus.active} />
              <Legend className="bg-status-info" label={t.vehicleStatus.in_maintenance} />
              <Legend className="bg-status-danger" label={t.vehicleStatus.blocked} />
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", className)} />
      {label}
    </span>
  );
}
