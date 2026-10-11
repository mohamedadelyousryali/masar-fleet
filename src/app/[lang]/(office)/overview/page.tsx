import Link from "next/link";
import { FileWarning, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, incidentTone, severityTone, type Tone } from "@/components/fleet/status-badge";
import { getOverview } from "@/db/queries/fleet";
import { ComplianceOverviewStat } from "@/components/compliance/overview-card";
import { incidentMetrics, listIncidents } from "@/db/queries/ops";
import { blocksVehicle } from "@/domain/compliance/expiry";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { Figure } from "@/components/ui/figure";

export default async function OverviewPage() {
  const gate = await pageAccess("overview", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, data, incidents, metrics] = await Promise.all([
    getDictionary(),
    getLocale(),
    getOverview(),
    listIncidents("active"),
    incidentMetrics(),
  ]);
  const n = (x: number) => formatNumber(x, locale);

  const fleet: { key: keyof typeof data.kpis; tone?: Tone }[] = [
    { key: "total" },
    { key: "active" },
    { key: "maintenance" },
    { key: "blocked", tone: "danger" },
    { key: "drivers" },
  ];
  const value = (key: keyof typeof data.kpis, tone?: Tone) =>
    cn(
      "mt-1 text-2xl font-semibold tabular-nums",
      tone === "danger" && data.kpis[key] > 0 && "text-danger",
      tone === "warn" && data.kpis[key] > 0 && "text-warning-text"
    );

  return (
    <>
      <PageHeader title={t.overview.title} />

      {/* Two labelled groups, same size cells: operations first (the North
          Star, MTTR, leads), then the state of the fleet. */}
      <div className="grid gap-3 2xl:grid-cols-[4fr_5fr]">
        <StatGroup title={t.overview.groups.ops} cols="sm:grid-cols-4">
          <Link prefetch={false} href={`/${locale}/incidents`} className={cell}>
            <p className="text-xs text-muted-foreground">{t.overviewP3.activeIncidents}</p>
            <p className={cn("mt-1 text-2xl font-semibold tabular-nums", incidents.length > 0 && "text-warning-text")}>{n(incidents.length)}</p>
          </Link>
          <div className={cell}>
            <p className="text-xs text-muted-foreground">{t.overviewP3.mttr}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              <Figure value={metrics.mttrMinutes === null ? "—" : fill(t.overviewP3.min, { n: n(metrics.mttrMinutes) })} />
            </p>
          </div>
          <ComplianceOverviewStat t={t} locale={locale} className={cell} />
          <div className={cell}>
            <p className="text-xs text-muted-foreground">{t.overview.kpi.expiring}</p>
            <p className={value("expiring", "warn")}>{n(data.kpis.expiring)}</p>
          </div>
        </StatGroup>
        <StatGroup title={t.overview.groups.fleet} cols="sm:grid-cols-5">
          {fleet.map(({ key, tone }) => (
            <div key={key} className={cell}>
              <p className="text-xs text-muted-foreground">{t.overview.kpi[key]}</p>
              <p className={value(key, tone)}>{n(data.kpis[key])}</p>
            </div>
          ))}
        </StatGroup>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.overview.attention}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {incidents.length > 0 && (
              <ul className="divide-y border-b">
                {incidents.slice(0, 5).map(({ incident: i, vehicle: v }) => (
                  <li key={i.id}>
                    <Link prefetch={false} href={`/${locale}/incidents/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40">
                      <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{t.alertType[i.primaryType]}</span>
                        <span className="text-xs text-muted-foreground">
                          {t.roles[i.ownerRole]} · {formatAgo(i.openedAt, locale)}
                        </span>
                      </span>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                      <StatusBadge tone={incidentTone(i)}>{i.status === "open" && i.escalationLevel > 0 ? t.incidents.escalated : t.incidentStatus[i.status]}</StatusBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {data.attention.length > 0 && <p className="px-4 pt-3 text-xs font-medium text-muted-foreground">{t.overviewP3.docs}</p>}
            {data.attention.length === 0 && incidents.length === 0 ? (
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
                      : d.days === 0
                        ? fill(t.overview.expiresToday, { doc })
                        : fill(t.overview.expiresIn, { doc, days: n(d.days) });
                  const who = d.vehicle
                    ? null
                    : d.driver && (locale === "ar" ? d.driver.nameAr : d.driver.nameEn);
                  return (
                    <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          expired ? "text-danger" : "text-warning-text"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{message}</p>
                        {who && <p className="truncate text-xs text-muted-foreground">{who}</p>}
                      </div>
                      {d.vehicle && (
                        <Link prefetch={false} href={`/${locale}/vehicles`}>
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
                  <span className="bg-success" style={{ width: `${(b.active / b.total) * 100}%` }} />
                  <span className="bg-info" style={{ width: `${(b.maintenance / b.total) * 100}%` }} />
                  <span className="bg-danger" style={{ width: `${(b.blocked / b.total) * 100}%` }} />
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
              <Legend className="bg-success" label={t.vehicleStatus.active} />
              <Legend className="bg-info" label={t.vehicleStatus.in_maintenance} />
              <Legend className="bg-danger" label={t.vehicleStatus.blocked} />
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

// A stat cell: label, then the number. Linked cells get a hover wash.
const cell =
  "min-w-0 px-3 py-2 sm:border-s sm:first:border-s-0 [a&]:transition-colors [a&]:hover:bg-muted";

function StatGroup({ title, cols, children }: { title: string; cols: string; children: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="mb-2 px-3 text-xs font-medium text-foreground-secondary">{title}</p>
        <div className={cn("grid grid-cols-2 gap-y-2", cols)}>{children}</div>
      </CardContent>
    </Card>
  );
}
