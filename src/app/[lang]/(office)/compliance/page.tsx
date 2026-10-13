import Link from "next/link";
import { CalendarClock, CheckCircle2, ShieldCheck, Truck, UserX, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import type { Tone } from "@/components/fleet/status-badge";
import { complianceSnapshot, renewalOwners } from "@/db/queries/compliance";
import { CsvDownload } from "@/components/compliance/csv-download";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { CRITICAL_DRIVER_DOCS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { blocksNewTrips } from "@/domain/incident/silence";
import { matches, pageSize, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { DOCUMENT_SCOPE, canSeeDocument } from "@/lib/auth/permissions";
import type { BlockReason } from "@/domain/compliance/block-rules";
import type { Role } from "@/db/schema";
import { formatAgo, formatHijri, formatNumber, requestNow } from "@/lib/format";
import { pct } from "@/components/compliance/describe";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const SOON_DAYS = 30;

type Snap = Awaited<ReturnType<typeof complianceSnapshot>>;
type Doc = Snap["docs"][number];
type DocState = "blocking" | "expired" | "soon" | "valid";

// A role with a document scope (Maintenance: Fahas only) sees just those
// documents and the blocks they cause. The score stays the fleet's.
function scopeSnapshot(snap: Snap, role: Role) {
  if (!DOCUMENT_SCOPE[role]) return snap;
  const see = (r: BlockReason) => r.kind !== "wasl_not_transmitting" && canSeeDocument(role, r.docType);
  return {
    ...snap,
    docs: snap.docs.filter((d) => canSeeDocument(role, d.type)),
    vehicles: snap.vehicles.map((r) => ({ ...r, reasons: r.reasons.filter(see) })),
    drivers: snap.drivers.map((r) => ({ ...r, reasons: r.reasons.filter(see) })),
  };
}

const isCritical = (d: Doc) => (d.driverId ? CRITICAL_DRIVER_DOCS : CRITICAL_VEHICLE_DOCS).includes(d.type);
const docState = (d: Doc): DocState => (d.days < 0 ? (isCritical(d) ? "blocking" : "expired") : d.days <= SOON_DAYS ? "soon" : "valid");

export default async function CompliancePage({ searchParams }: PageProps<"/[lang]/compliance">) {
  const gate = await pageAccess("compliance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = requestNow();
  const [t, locale, full] = await Promise.all([getDictionary(), getLocale(), complianceSnapshot(new Date(now))]);
  const branchOpts = await branchOptions(locale);
  const branchLabel = (id: string) => branchOpts.find((b) => b.value === id)?.label ?? id;
  const { user } = gate;
  const snap = scopeSnapshot(full, user.role);
  const scoped = !!DOCUMENT_SCOPE[user.role];
  const tc = t.compliance;
  const cd = getComplianceDictionary(locale);
  const cp = cd.page;
  const owners = await renewalOwners(snap.docs.filter((d) => d.renewalStartedAt).map((d) => d.id));
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const ownerOf = (id: string) => {
    const o = owners.get(id);
    return o ? name(o) : null;
  };

  // ---- Cards: one number each ----
  const active = snap.vehicles.filter((r) => r.vehicle.status !== "retired");
  const showDrivers = snap.docs.some((d) => d.driverId);
  const toRenew = snap.docs.filter((d) => docState(d) !== "valid").length;
  const scoreTone: Tone = snap.score.score > SCORE_TARGET ? "ok" : snap.score.score >= 85 ? "warn" : "danger";

  // ---- One row per vehicle or driver, grouped by its state ----
  const tab: Tab = showDrivers && param(sp, "tab") === "drivers" ? "drivers" : "vehicles";
  const branch = param(sp, "branch");
  const q = param(sp, "q");
  const openValid = param(sp, "valid") === "1";

  const vehicleRows: Entity[] = active.map((r) => {
    const v = r.vehicle;
    const docs = snap.docs.filter((d) => d.vehicleId === v.id);
    const wasl = !scoped && r.wasl.status !== "transmitting" ? r : null;
    const blocked = r.reasons.some((x) => x.kind !== "wasl_not_transmitting");
    return entity(`v-${v.id}`, v.branchId, docs, blocked, wasl, [...plateSearchText(v.plateLetters, v.plateNumber), `${v.make} ${v.model}`], { vehicle: v });
  });
  const driverRows: Entity[] = snap.drivers.map((r) => {
    const docs = snap.docs.filter((d) => d.driverId === r.driver.id);
    return entity(`d-${r.driver.id}`, r.driver.branchId, docs, r.reasons.length > 0, null, [r.driver.nameAr, r.driver.nameEn], { driver: r.driver });
  });
  const blockedVehicles = vehicleRows.filter((e) => e.state === "blocked").length;
  const blockedDrivers = driverRows.filter((e) => e.state === "blocked").length;

  const rows = (tab === "vehicles" ? vehicleRows : driverRows)
    .filter((e) => !branch || e.branchId === branch)
    .filter((e) => matches(q, ...e.search))
    .sort((a, b) => a.urgency - b.urgency);
  const sections = (["blocked", "action", "valid"] as const).map((k) => ({ k, rows: rows.filter((e) => e.state === k) }));
  const needsAction = (list: Entity[]) => list.filter((e) => e.state !== "valid").length;

  const href = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams();
    for (const key of ["tab", "branch", "q", "valid"]) if (param(sp, key)) next.set(key, param(sp, key));
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "?";
  };

  const ownerText = (d: Doc) => {
    const v = snap.vehicles.find((r) => r.vehicle.id === d.vehicleId)?.vehicle;
    if (v) return `${v.plateLetters} ${v.plateNumber}`;
    const dr = snap.drivers.find((r) => r.driver.id === d.driverId)?.driver;
    return dr ? name(dr) : "";
  };
  const csvRows = [
    [cd.csv.document, cd.csv.number, cd.csv.owner, cd.csv.expires, cd.csv.hijri, cd.csv.days, cd.csv.status, cd.csv.renewingBy],
    ...rows.flatMap((e) =>
      e.docs.map((d) => [
        t.documentType[d.type],
        d.number,
        ownerText(d),
        d.expiresAt.toISOString().slice(0, 10),
        formatHijri(d.expiresAt, locale),
        d.days,
        t.expiry[d.status],
        d.renewalStartedAt ? (ownerOf(d.id) ?? cd.renewing) : "",
      ])
    ),
  ];

  const daysText = (days: number) => (days >= 0 ? fill(t.profile.daysLeft, { days: n(days) }) : fill(t.profile.daysAgo, { days: n(-days) }));
  const th = "[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";

  return (
    <>
      <PageHeader title={tc.title} />

      <div className={cn("grid gap-3 sm:grid-cols-2", showDrivers ? "lg:grid-cols-4" : "lg:grid-cols-3")} data-testid="compliance-overview">
        <Card size="sm">
          <CardContent className="flex items-center gap-3">
            <TileIcon icon={ShieldCheck} tone={scoreTone === "ok" ? "ok" : scoreTone === "warn" ? "warn" : "danger"} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">{tc.score}</p>
              <p className="text-2xl font-semibold tabular-nums" data-testid="compliance-score">
                {pct(snap.score.score, locale)}
              </p>
              <Meter value={snap.score.score} target={SCORE_TARGET} tone={scoreTone} label={fill(tc.target, { n: n(SCORE_TARGET) })} />
            </div>
          </CardContent>
        </Card>
        <Tile testId="tile-blocked-vehicles" icon={Truck} label={cp.tiles.blockedVehicles} value={blockedVehicles} tone="danger" n={n} />
        {showDrivers && <Tile testId="tile-blocked-drivers" icon={UserX} label={cp.tiles.blockedDrivers} value={blockedDrivers} tone="danger" n={n} />}
        <Tile testId="tile-due" icon={CalendarClock} label={cp.tiles.due} value={toRenew} tone="warn" n={n} />
      </div>

      <div className="mt-6 mb-3 flex gap-1 border-b" id="documents">
        {(showDrivers ? (["vehicles", "drivers"] as const) : (["vehicles"] as const)).map((k) => {
          const list = k === "vehicles" ? vehicleRows : driverRows;
          const open = needsAction(list);
          return (
            <Link
              prefetch={false}
              key={k}
              href={href({ tab: k === "vehicles" ? null : k, valid: null })}
              scroll={false}
              aria-current={tab === k ? "page" : undefined}
              data-testid={`tab-${k}`}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
                tab === k ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {cp.tabs[k]} <span className="text-muted-foreground tabular-nums">{n(list.length)}</span>
              {open > 0 && <span className="ms-1.5 rounded-full bg-danger/12 px-1.5 text-xs font-medium text-danger tabular-nums">{n(open)}</span>}
            </Link>
          );
        })}
      </div>

      <DataTable
        filters={[{ key: "branch", label: cp.filters.branch, options: branchOpts }]}
        actions={csvRows.length > 1 && <CsvDownload rows={csvRows} fileName={`${cd.csv.file}-${tab}`} label={cd.download} />}
        summary={fill(t.list.showing, { from: n(rows.length ? 1 : 0), to: n(rows.length), total: n(rows.length) })}
        page={1}
        pages={1}
        size={pageSize(param(sp, "size"))}
        empty={rows.length === 0}
        labels={{ ...t.list, search: cp.search }}
      >
        <table className="w-full min-w-[640px] text-sm" data-testid="compliance-table">
          <thead className="bg-muted text-muted-foreground">
            <tr className={th}>
              <th className="w-56">{tab === "vehicles" ? cp.vehicle : cp.driver}</th>
              <th>{cp.issues}</th>
              <th />
            </tr>
          </thead>
          {sections.map(({ k, rows: list }) => {
            if (list.length === 0) return null;
            const collapsed = k === "valid" && !openValid;
            return (
              <tbody key={k} className="divide-y divide-border-subtle" data-testid={`section-${k}`}>
                <tr className="bg-muted/50">
                  <td colSpan={3} className="px-4 py-2 text-xs font-medium">
                    <span className={cn("me-2 inline-block size-2 rounded-full", k === "blocked" ? "bg-danger" : k === "action" ? "bg-warning" : "bg-success")} />
                    {cp.sections[tab][k]} <span className="text-muted-foreground tabular-nums">({n(list.length)})</span>
                    {k === "valid" && (
                      <Link prefetch={false} scroll={false} href={href({ valid: collapsed ? "1" : null })} className="ms-3 text-primary hover:underline" data-testid="toggle-valid">
                        {collapsed ? cp.show : cp.hide}
                      </Link>
                    )}
                  </td>
                </tr>
                {!collapsed &&
                  list.map((e) => {
                    const problems = e.docs.filter((d) => docState(d) !== "valid");
                    const next = e.docs.filter((d) => d.days >= 0).sort((a, b) => a.days - b.days)[0];
                    const v = e.vehicle;
                    const dr = e.driver;
                    return (
                      <tr key={e.key} className="align-top [&>td]:px-4 [&>td]:py-3" data-testid="entity-row">
                        <td>
                          {v ? (
                            <Owner locale={locale} vehicle={v} sub={`${v.make} ${v.model} · ${branchLabel(v.branchId)}`} />
                          ) : (
                            dr && (
                              <Link href={`/${locale}/drivers/${dr.id}`} prefetch={false} className="group block">
                                <span className="block font-medium group-hover:underline">{name(dr)}</span>
                                <span className="text-xs text-muted-foreground">{branchLabel(dr.branchId)}</span>
                              </Link>
                            )
                          )}
                        </td>
                        <td>
                          {problems.length === 0 && !e.wasl ? (
                            <span className="text-xs text-muted-foreground">
                              {next ? fill(cp.nextExpiry, { doc: t.documentType[next.type], days: n(next.days) }) : cp.noDocs}
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {e.wasl && (
                                <Issue
                                  href={e.wasl.incidents[0] ? `/${locale}/incidents/${e.wasl.incidents[0].id}` : `/${locale}/vehicles/${e.wasl.vehicle.id}`}
                                  tone={blocksNewTrips(e.wasl.wasl.silentMinutes) ? "danger" : "warn"}
                                  label={cp.waslItem}
                                  detail={fill(tc.waslSilent, { min: n(e.wasl.wasl.silentMinutes) })}
                                  testId="issue-wasl"
                                />
                              )}
                              {problems.map((d) => (
                                <Issue
                                  key={d.id}
                                  href={`/${locale}/compliance/documents/${d.id}`}
                                  tone={d.days < 0 ? "danger" : "warn"}
                                  label={t.documentType[d.type]}
                                  detail={daysText(d.days)}
                                  note={
                                    d.renewalStartedAt
                                      ? ownerOf(d.id)
                                        ? fill(cd.renewingSince, { name: ownerOf(d.id)!, when: formatAgo(d.renewalStartedAt, locale, now) })
                                        : tc.renewalStarted
                                      : undefined
                                  }
                                  testId="issue-doc"
                                />
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="text-end">
                          <ActionLink href={v ? `/${locale}/vehicles/${v.id}` : `/${locale}/drivers/${dr!.id}`}>{tc.view}</ActionLink>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            );
          })}
        </table>
        {needsAction(rows) === 0 && rows.length > 0 && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-success" />
            {cp.actionEmpty}
          </div>
        )}
      </DataTable>
    </>
  );
}

type Tab = "vehicles" | "drivers";
type EntityState = "blocked" | "action" | "valid";
type Entity = {
  key: string;
  branchId: string;
  docs: Doc[];
  wasl: Snap["vehicles"][number] | null;
  state: EntityState;
  urgency: number;
  search: (string | null | undefined)[];
  vehicle?: Snap["vehicles"][number]["vehicle"];
  driver?: Snap["drivers"][number]["driver"];
};

// Blocked: a critical document expired. Needs action: anything else expired,
// due within 30 days, or WASL silent. Otherwise compliant.
function entity(
  key: string,
  branchId: string,
  docs: Doc[],
  blocked: boolean,
  wasl: Entity["wasl"],
  search: Entity["search"],
  who: Pick<Entity, "vehicle" | "driver">
): Entity {
  const problem = docs.some((d) => docState(d) !== "valid") || !!wasl;
  const state: EntityState = blocked ? "blocked" : problem ? "action" : "valid";
  const urgency = Math.min(...docs.map((d) => d.days), wasl ? -1000 : Infinity);
  return { key, branchId, docs, wasl, state, urgency, search, ...who };
}

// Score against its target: the fill is the score, the tick is the target.
function Meter({ value, target, tone, label }: { value: number; target: number; tone: Tone; label: string }) {
  return (
    <div className="relative mt-2 h-1.5 rounded-full bg-muted" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label} title={label}>
      <span
        className={cn("absolute inset-y-0 start-0 rounded-full", tone === "ok" ? "bg-success" : tone === "warn" ? "bg-warning" : "bg-danger")}
        style={{ width: `${value}%` }}
      />
      <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ insetInlineStart: `${target}%` }} aria-hidden />
    </div>
  );
}

const ICON_TONE = {
  ok: "bg-success/12 text-success",
  warn: "bg-warning/15 text-warning-text",
  danger: "bg-danger/12 text-danger",
  muted: "bg-muted text-muted-foreground",
} as const;

function TileIcon({ icon: Icon, tone }: { icon: LucideIcon; tone: keyof typeof ICON_TONE }) {
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", ICON_TONE[tone])} aria-hidden>
      <Icon className="size-5" />
    </span>
  );
}

// One number to act on. Colour only when it isn't zero.
function Tile({
  label,
  value,
  icon,
  tone,
  testId,
  n,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: "danger" | "warn";
  testId: string;
  n: (x: number) => string;
}) {
  return (
    <Card size="sm" data-testid={testId}>
      <CardContent className="flex items-center gap-3">
        <TileIcon icon={icon} tone={value === 0 ? "muted" : tone} />
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p
            className={cn(
              "text-2xl font-semibold tabular-nums",
              value === 0 ? "text-muted-foreground" : tone === "danger" ? "text-danger" : "text-warning-text"
            )}
          >
            {n(value)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// One problem on a row; opens the document (or the WASL incident).
function Issue({ href, tone, label, detail, note, testId }: { href: string; tone: "danger" | "warn"; label: string; detail: string; note?: string; testId: string }) {
  return (
    <Link
      prefetch={false}
      href={href}
      data-testid={testId}
      className={cn(
        "inline-flex flex-col rounded-lg border px-2.5 py-1 text-xs hover:bg-muted",
        tone === "danger" ? "border-danger/30" : "border-warning/40"
      )}
    >
      <span>
        <span className="font-medium">{label}</span>
        <span className={cn("ms-1.5", tone === "danger" ? "text-danger" : "text-warning-text")}>{detail}</span>
      </span>
      {note && <span className="text-info">{note}</span>}
    </Link>
  );
}

function Owner({ locale, vehicle, sub }: { locale: string; vehicle: { id: string; plateLetters: string; plateNumber: string }; sub: string }) {
  return (
    <Link href={`/${locale}/vehicles/${vehicle.id}`} prefetch={false} className="group inline-flex flex-col items-start gap-1">
      <PlateNumber letters={vehicle.plateLetters} number={vehicle.plateNumber} />
      <span className="text-xs text-muted-foreground group-hover:underline">{sub}</span>
    </Link>
  );
}

function ActionLink({ href, children, primary }: { href: string; children: React.ReactNode; primary?: boolean }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        primary ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "border hover:bg-muted"
      )}
    >
      {children}
    </Link>
  );
}
