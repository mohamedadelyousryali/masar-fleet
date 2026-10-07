import Link from "next/link";
import { Ban, CheckCircle2, Clock, FileWarning, RadioTower, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, type Tone } from "@/components/fleet/status-badge";
import { describeBlockReason } from "@/components/compliance/describe";
import { complianceSnapshot, renewalOwners } from "@/db/queries/compliance";
import { CsvDownload } from "@/components/compliance/csv-download";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { SCORE_CATEGORIES, SCORE_TARGET, type NextAction } from "@/domain/compliance/dashboard";
import { WASL_BLOCK_AFTER_MIN } from "@/integrations/wasl";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { DOCUMENT_SCOPE, canSeeDocument } from "@/lib/auth/permissions";
import type { BlockReason } from "@/domain/compliance/block-rules";
import type { Role } from "@/db/schema";
import { formatAgo, formatDate, formatHijri, formatNumber, requestNow } from "@/lib/format";
import { pct } from "@/components/compliance/describe";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const WINDOWS = ["expired", "d30", "d60", "d90", "renewing"] as const;
const WHO = ["all", "vehicles", "drivers"] as const;
const WINDOW_DAYS = { d30: 30, d60: 60, d90: 90 } as const;
const NEXT_LIMIT = 8;

// A role with a document scope (Maintenance: Fahas only) sees just those
// documents, the actions on them and the blocks they cause. The score stays
// the fleet's.
function scopeSnapshot(snap: Awaited<ReturnType<typeof complianceSnapshot>>, role: Role) {
  if (!DOCUMENT_SCOPE[role]) return snap;
  const see = (r: BlockReason) => r.kind !== "wasl_not_transmitting" && canSeeDocument(role, r.docType);
  return {
    ...snap,
    docs: snap.docs.filter((d) => canSeeDocument(role, d.type)),
    actions: snap.actions.filter((a) => a.kind === "renew" && canSeeDocument(role, a.doc.type)),
    vehicles: snap.vehicles.map((r) => ({ ...r, reasons: r.reasons.filter(see) })),
    drivers: snap.drivers.map((r) => ({ ...r, reasons: r.reasons.filter(see) })),
  };
}

export default async function CompliancePage({ searchParams }: PageProps<"/[lang]/compliance">) {
  const gate = await pageAccess("compliance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const [t, locale, full] = await Promise.all([getDictionary(), getLocale(), complianceSnapshot(new Date(requestNow()))]);
  // Branches come from the database, so one added in Settings shows up here too.
  const branchOpts = await branchOptions(locale);
  const branchLabel = (id: string) => branchOpts.find((b) => b.value === id)?.label ?? id;
  const { user, canAct: canEdit } = gate;
  const snap = scopeSnapshot(full, user.role);
  const tc = t.compliance;
  const cd = getComplianceDictionary(locale);
  const owners = await renewalOwners(snap.docs.filter((d) => d.renewalStartedAt).map((d) => d.id));
  const renewingCount = snap.docs.filter((d) => d.renewalStartedAt).length;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const win = WINDOWS.find((w) => w === sp.window) ?? "d30";
  const who = WHO.find((w) => w === sp.who) ?? "all";
  const labels = { reasons: tc.reasons, documentType: t.documentType };

  const vehicleById = (id: string | null) => snap.vehicles.find((r) => r.vehicle.id === id) ?? null;
  const driverById = (id: string | null) => snap.drivers.find((r) => r.driver.id === id)?.driver ?? null;
  const ownerName = (d: { vehicleId: string | null; driverId: string | null }) => {
    const v = vehicleById(d.vehicleId)?.vehicle;
    if (v) return `${v.make} ${v.model}`;
    const dr = driverById(d.driverId);
    return dr ? name(dr) : "";
  };

  const blockedVehicles = snap.vehicles.filter((r) => r.reasons.length > 0 && r.vehicle.status !== "retired");
  const blockedDrivers = snap.drivers.filter((r) => r.reasons.length > 0);
  const waslProblems = snap.vehicles.filter((r) => r.wasl.status !== "transmitting" && r.vehicle.status !== "retired");
  const waslOk = snap.vehicles.filter((r) => r.wasl.status === "transmitting" && r.vehicle.status !== "retired").length;
  const expiring30 = snap.docs.filter((d) => d.days >= 0 && d.days <= 30).length;
  const scoreTone: Tone = snap.score.score > SCORE_TARGET ? "ok" : snap.score.score >= 85 ? "warn" : "danger";

  const tracked = snap.docs
    .filter((d) => (win === "renewing" ? !!d.renewalStartedAt : win === "expired" ? d.days < 0 : d.days >= 0 && d.days <= WINDOW_DAYS[win]))
    .filter((d) => (who === "vehicles" ? !!d.vehicleId : who === "drivers" ? !!d.driverId : true))
    .sort((a, b) => a.days - b.days);

  const ownerOf = (id: string) => {
    const o = owners.get(id);
    return o ? name(o) : null;
  };
  const csvRows = [
    [cd.csv.document, cd.csv.number, cd.csv.owner, cd.csv.expires, cd.csv.hijri, cd.csv.days, cd.csv.status, cd.csv.renewingBy],
    ...tracked.map((d) => {
      const v = vehicleById(d.vehicleId)?.vehicle;
      return [
        t.documentType[d.type],
        d.number,
        v ? `${v.plateLetters} ${v.plateNumber}` : ownerName(d),
        d.expiresAt.toISOString().slice(0, 10),
        formatHijri(d.expiresAt, locale),
        d.days,
        t.expiry[d.status],
        d.renewalStartedAt ? (ownerOf(d.id) ?? cd.renewing) : "",
      ];
    }),
  ];

  const actionText = (a: NextAction) => {
    if (a.kind === "wasl") {
      const v = vehicleById(a.vehicleId)!.vehicle;
      const tpl = a.urgency === "blocking" ? tc.actions.waslBlocking : tc.actions.waslSoon;
      return fill(tpl, { who: `${v.make} ${v.model}`, min: n(a.silentMinutes), limit: n(WASL_BLOCK_AFTER_MIN) });
    }
    const doc = t.documentType[a.doc.type];
    const whoName = ownerName(a.doc);
    if (a.urgency === "blocking") return fill(tc.actions.renewBlocking, { doc, who: whoName });
    if (a.urgency === "expired") return fill(tc.actions.renewExpired, { doc, who: whoName, days: n(-a.days) });
    if (a.days === 0) return fill(tc.actions.renewToday, { doc, who: whoName });
    return fill(tc.actions.renewSoon, { doc, who: whoName, days: n(a.days) });
  };

  return (
    <>
      <PageHeader title={tc.title} description={tc.subtitle} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={tc.kpi.blockedVehicles} value={n(blockedVehicles.length)} alert={blockedVehicles.length > 0} tone="danger" />
        <Kpi label={tc.kpi.blockedDrivers} value={n(blockedDrivers.length)} alert={blockedDrivers.length > 0} tone="danger" />
        <Kpi label={tc.kpi.waslIssues} value={n(waslProblems.length)} alert={waslProblems.length > 0} tone="warn" />
        <Kpi label={tc.kpi.expiring30} value={n(expiring30)} alert={expiring30 > 0} tone="warn" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* The one number, and what it's made of */}
        <Card>
          <CardHeader>
            <CardTitle>{tc.score}</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={cn(
                "text-4xl font-semibold tabular-nums",
                scoreTone === "ok" && "text-status-ok",
                scoreTone === "warn" && "text-status-warn-foreground",
                scoreTone === "danger" && "text-status-danger"
              )}
            >
              {pct(snap.score.score, locale)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {fill(tc.target, { n: n(SCORE_TARGET) })} · {fill(tc.checksOk, { ok: n(snap.score.ok), total: n(snap.score.total) })}
            </p>
            <div className="mt-5 space-y-3">
              {SCORE_CATEGORIES.map((c) => {
                const { ok, total } = snap.score.breakdown[c];
                const pct = total ? (ok / total) * 100 : 100;
                return (
                  <div key={c}>
                    <div className="flex justify-between gap-2 text-sm">
                      <span>{tc.categories[c]}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {n(ok)}/{n(total)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-status-danger/25">
                      <span className="bg-status-ok" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* What to do next: the answer to "am I going to be surprised?" */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{tc.next}</CardTitle>
            <p className="text-xs text-muted-foreground">{tc.nextHint}</p>
          </CardHeader>
          <CardContent className="p-0">
            {snap.actions.length === 0 ? (
              <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 text-status-ok" />
                {tc.nextEmpty}
              </p>
            ) : (
              <ul className="divide-y">
                {snap.actions.slice(0, NEXT_LIMIT).map((a) => {
                  const Icon = a.kind === "wasl" ? RadioTower : a.urgency === "soon" ? Clock : a.urgency === "blocking" ? Ban : FileWarning;
                  const tone: Tone = a.urgency === "soon" ? "warn" : "danger";
                  const vehicle = a.kind === "wasl" ? vehicleById(a.vehicleId) : vehicleById(a.doc.vehicleId);
                  const incident = vehicle?.incidents[0];
                  return (
                    <li key={a.kind === "wasl" ? `w-${a.vehicleId}` : a.doc.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <Icon className={cn("size-4 shrink-0", tone === "danger" ? "text-status-danger" : "text-status-warn-foreground")} />
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block">{actionText(a)}</span>
                        {a.kind === "renew" && a.doc.renewalStartedAt && (
                          <span className="text-xs text-status-info">
                            {ownerOf(a.doc.id) ? fill(cd.renewingBy, { name: ownerOf(a.doc.id)! }) : tc.renewalStarted}
                          </span>
                        )}
                      </span>
                      {vehicle && (
                        <Link href={`/${locale}/vehicles/${vehicle.vehicle.id}`}>
                          <PlateNumber letters={vehicle.vehicle.plateLetters} number={vehicle.vehicle.plateNumber} />
                        </Link>
                      )}
                      <StatusBadge tone={tone}>{tc.urgency[a.urgency]}</StatusBadge>
                      {a.kind === "renew" ? (
                        <ActionLink href={`/${locale}/compliance/documents/${a.doc.id}`} primary={canEdit && a.urgency === "blocking"}>
                          {canEdit ? tc.renew : tc.view}
                        </ActionLink>
                      ) : incident ? (
                        <ActionLink href={`/${locale}/incidents/${incident.id}`}>{tc.incident}</ActionLink>
                      ) : (
                        <ActionLink href={`/${locale}/vehicles/${a.vehicleId}`}>{tc.view}</ActionLink>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {snap.actions.length > NEXT_LIMIT && (
              <p className="border-t px-4 pt-3 text-xs text-muted-foreground">{fill(tc.more, { n: n(snap.actions.length - NEXT_LIMIT) })}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Block rules in action: who can't work, and exactly why */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-status-danger" />
              {tc.blockedVehicles}
            </CardTitle>
            <p className="text-xs text-muted-foreground">{tc.cantDispatch}</p>
          </CardHeader>
          <CardContent className="p-0">
            {blockedVehicles.length === 0 && blockedDrivers.length === 0 ? (
              <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 text-status-ok" />
                {tc.blockedEmpty}
              </p>
            ) : (
              <ul className="divide-y">
                {blockedVehicles.map((r) => (
                  <li key={r.vehicle.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                    <Link href={`/${locale}/vehicles/${r.vehicle.id}`}>
                      <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                    </Link>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">
                        {r.vehicle.make} {r.vehicle.model}
                        <span className="font-normal text-muted-foreground"> · {branchLabel(r.vehicle.branchId)}</span>
                      </p>
                      <ul className="mt-1 space-y-0.5 text-status-danger">
                        {r.reasons.map((x) => (
                          <li key={x.kind === "wasl_not_transmitting" ? "wasl" : x.docId}>{describeBlockReason(x, labels, locale)}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex gap-2">
                      {r.incidents[0] && <ActionLink href={`/${locale}/incidents/${r.incidents[0].id}`}>{tc.incident}</ActionLink>}
                      {r.reasons.map((x) =>
                        x.kind === "document_expired" ? (
                          <ActionLink key={x.docId} href={`/${locale}/compliance/documents/${x.docId}`} primary={canEdit}>
                            {canEdit ? tc.renew : tc.view}
                          </ActionLink>
                        ) : null
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {blockedDrivers.length > 0 && (
              <>
                <p className="border-t px-4 pt-3 text-xs font-medium text-muted-foreground">{tc.blockedDrivers}</p>
                <ul className="divide-y">
                  {blockedDrivers.map((r) => {
                    const v = vehicleById(r.vehicleId)?.vehicle;
                    return (
                      <li key={r.driver.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="font-medium">
                            {name(r.driver)}
                            <span className="font-normal text-muted-foreground"> · {v ? `${v.make} ${v.model}` : tc.noVehicle}</span>
                          </p>
                          <ul className="mt-1 space-y-0.5 text-status-danger">
                            {r.reasons.map((x) => (
                              <li key={x.kind === "wasl_not_transmitting" ? "wasl" : x.docId}>{describeBlockReason(x, labels, locale)}</li>
                            ))}
                          </ul>
                        </div>
                        {r.reasons.map((x) =>
                          x.kind === "driver_document_expired" ? (
                            <ActionLink key={x.docId} href={`/${locale}/compliance/documents/${x.docId}`} primary={canEdit}>
                              {canEdit ? tc.renew : tc.view}
                            </ActionLink>
                          ) : null
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        {/* WASL (mocked): per-vehicle transmission, problems first */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RadioTower className="size-4" />
              {tc.wasl}
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">{tc.simulatedBadge}</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {fill(tc.waslRule, { min: n(WASL_BLOCK_AFTER_MIN) })} {tc.waslSimulated}
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <p className="flex items-center gap-2 px-4 pb-3 text-sm">
              <CheckCircle2 className="size-4 text-status-ok" />
              {fill(tc.waslAllOk, { n: n(waslOk) })}
            </p>
            {waslProblems.length > 0 && (
              <ul className="divide-y border-t">
                {waslProblems.map((r) => (
                  <li key={r.vehicle.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <Link href={`/${locale}/vehicles/${r.vehicle.id}`}>
                      <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                    </Link>
                    <span className="min-w-0 flex-1">
                      <span className="block">
                        {r.vehicle.make} {r.vehicle.model}
                      </span>
                      <span className="text-xs text-muted-foreground">{fill(tc.waslSilent, { min: n(r.wasl.silentMinutes) })}</span>
                    </span>
                    <StatusBadge tone={r.wasl.status === "not_transmitting" ? "danger" : "warn"}>{tc.waslStatus[r.wasl.status]}</StatusBadge>
                    {r.incidents[0] && <ActionLink href={`/${locale}/incidents/${r.incidents[0].id}`}>{tc.incident}</ActionLink>}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Expiry tracker: 30 / 60 / 90 days, vehicles and drivers, Hijri next to Gregorian */}
      <Card className="mt-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{tc.tracker}</CardTitle>
          <div className="flex flex-wrap gap-3">
            <Pills
              items={WINDOWS.map((w) => ({
                key: w,
                label: w === "renewing" ? `${cd.renewing} (${n(renewingCount)})` : tc.windows[w],
                href: `?window=${w}&who=${who}`,
              }))}
              active={win}
            />
            <Pills items={WHO.map((w) => ({ key: w, label: tc.who[w], href: `?window=${win}&who=${w}` }))} active={who} />
            {tracked.length > 0 && <CsvDownload rows={csvRows} fileName={`${cd.csv.file}-${win}`} label={cd.download} />}
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {tracked.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-muted-foreground">{tc.trackerEmpty}</p>
          ) : (
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                  <th>{tc.document}</th>
                  <th>{tc.owner}</th>
                  <th>{tc.expires}</th>
                  <th>{tc.status}</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {tracked.map((d) => {
                  const v = vehicleById(d.vehicleId)?.vehicle;
                  const dr = driverById(d.driverId);
                  return (
                    <tr key={d.id} className="[&>td]:px-4 [&>td]:py-3">
                      <td>
                        <span className="font-medium">{t.documentType[d.type]}</span>
                        <span dir="ltr" className="block text-start font-mono text-xs text-muted-foreground">
                          {d.number}
                        </span>
                      </td>
                      <td>
                        {v ? (
                          <Link href={`/${locale}/vehicles/${v.id}`} className="flex items-center gap-2 hover:underline">
                            <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                          </Link>
                        ) : (
                          dr && name(dr)
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        {formatDate(d.expiresAt, locale)}
                        <span className="block text-xs text-muted-foreground">{formatHijri(d.expiresAt, locale)}</span>
                      </td>
                      <td>
                        <StatusBadge tone={expiryTone[d.status]}>{t.expiry[d.status]}</StatusBadge>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {d.days >= 0 ? fill(t.profile.daysLeft, { days: n(d.days) }) : fill(t.profile.daysAgo, { days: n(-d.days) })}
                          {d.renewalStartedAt && (
                            <span className="block text-status-info" data-testid="tracker-owner">
                              {ownerOf(d.id)
                                ? fill(cd.renewingSince, { name: ownerOf(d.id)!, when: formatAgo(d.renewalStartedAt, locale, requestNow()) })
                                : tc.renewalStarted}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-end">
                        <ActionLink href={`/${locale}/compliance/documents/${d.id}`}>{canEdit ? tc.renew : tc.view}</ActionLink>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function Kpi({ label, value, alert, tone }: { label: string; value: string; alert: boolean; tone: "danger" | "warn" }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-1 text-2xl font-semibold tabular-nums",
            alert && tone === "danger" && "text-status-danger",
            alert && tone === "warn" && "text-status-warn-foreground"
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

function ActionLink({ href, children, primary }: { href: string; children: React.ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border hover:bg-muted"
      )}
    >
      {children}
    </Link>
  );
}

function Pills({ items, active }: { items: { key: string; label: string; href: string }[]; active: string }) {
  return (
    <div className="flex gap-1">
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          scroll={false}
          className={cn("rounded-full border px-3 py-1 text-xs", i.key === active ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}
