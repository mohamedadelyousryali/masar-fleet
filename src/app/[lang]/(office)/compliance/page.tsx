import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, type Tone } from "@/components/fleet/status-badge";
import { complianceSnapshot, renewalOwners } from "@/db/queries/compliance";
import { CsvDownload } from "@/components/compliance/csv-download";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { CRITICAL_DRIVER_DOCS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { blocksNewTrips } from "@/domain/incident/silence";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { DOCUMENT_SCOPE, canSeeDocument } from "@/lib/auth/permissions";
import type { BlockReason } from "@/domain/compliance/block-rules";
import type { DocumentType, Role } from "@/db/schema";
import { formatAgo, formatDate, formatHijri, formatNumber, requestNow } from "@/lib/format";
import { pct } from "@/components/compliance/describe";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const WHEN = ["expired", "d30", "d60", "d90", "renewing"] as const;
const WHEN_DAYS = { d30: 30, d60: 60, d90: 90 } as const;
const DOC_TYPES: DocumentType[] = ["istimara", "insurance", "fahas", "operating_card", "license", "iqama", "driver_card"];
const SOON_DAYS = 30;

type Snap = Awaited<ReturnType<typeof complianceSnapshot>>;
type Doc = Snap["docs"][number];
// A document's state in the table.
type DocState = "blocking" | "expired" | "soon" | "valid";
const DOC_RANK: Record<DocState, number> = { blocking: 0, expired: 1, soon: 2, valid: 3 };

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
  const { user, canAct: canEdit } = gate;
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

  // ---- Overview: counts that need someone to act, each opens the table ----
  const active = snap.vehicles.filter((r) => r.vehicle.status !== "retired");
  const blockedVehicles = active.filter((r) => r.reasons.some((x) => x.kind !== "wasl_not_transmitting")).length;
  const blockedDrivers = snap.drivers.filter((r) => r.reasons.length > 0).length;
  const showDrivers = snap.docs.some((d) => d.driverId);
  const due = snap.docs.filter((d) => d.days >= 0 && d.days <= SOON_DAYS);
  const expiredNow = snap.docs.filter((d) => d.days < 0).length;
  const renewing = snap.docs.filter((d) => d.renewalStartedAt).length;
  const scoreTone: Tone = snap.score.score > SCORE_TARGET ? "ok" : snap.score.score >= 85 ? "warn" : "danger";

  // ---- The table ----
  const tab = param(sp, "tab") === "all" ? "all" : "action";
  const when = WHEN.find((w) => w === param(sp, "when")) ?? "";
  const who = param(sp, "who");
  const type = DOC_TYPES.find((x) => x === param(sp, "type")) ?? "";
  const branch = param(sp, "branch");
  const q = param(sp, "q");
  const vehicleById = (id: string | null) => snap.vehicles.find((r) => r.vehicle.id === id) ?? null;
  const driverById = (id: string | null) => snap.drivers.find((r) => r.driver.id === id) ?? null;

  type Row =
    | { kind: "doc"; key: string; rank: number; sort: number; doc: Doc; state: DocState }
    | { kind: "wasl"; key: string; rank: number; sort: number; v: Snap["vehicles"][number] };
  const docRows: Row[] = snap.docs.map((d) => {
    const state = docState(d);
    return { kind: "doc", key: d.id, rank: DOC_RANK[state], sort: d.days, doc: d, state };
  });
  const waslRows: Row[] = scoped
    ? []
    : active
        .filter((r) => r.wasl.status !== "transmitting")
        .map((r) => ({ kind: "wasl", key: `w-${r.vehicle.id}`, rank: blocksNewTrips(r.wasl.silentMinutes) ? 0 : 2, sort: -1000 - r.wasl.silentMinutes, v: r }));

  const branchOfRow = (r: Row) =>
    r.kind === "wasl" ? r.v.vehicle.branchId : (vehicleById(r.doc.vehicleId)?.vehicle.branchId ?? driverById(r.doc.driverId)?.driver.branchId);
  const searchText = (r: Row) => {
    const v = r.kind === "wasl" ? r.v.vehicle : vehicleById(r.doc.vehicleId)?.vehicle;
    const dr = r.kind === "doc" ? driverById(r.doc.driverId)?.driver : null;
    return [
      r.kind === "doc" ? r.doc.number : null,
      ...(v ? [...plateSearchText(v.plateLetters, v.plateNumber), `${v.make} ${v.model}`] : []),
      dr?.nameAr,
      dr?.nameEn,
    ];
  };

  const inTab = (r: Row) => {
    if (r.kind === "wasl") return tab === "action";
    const d = r.doc;
    if (tab === "action") return r.state !== "valid";
    if (when === "renewing") return !!d.renewalStartedAt;
    if (when === "expired") return d.days < 0;
    if (when) return d.days >= 0 && d.days <= WHEN_DAYS[when];
    return true;
  };
  const rows = [...waslRows, ...docRows]
    .filter(inTab)
    .filter((r) => (who === "vehicles" ? r.kind === "wasl" || !!r.doc.vehicleId : who === "drivers" ? r.kind === "doc" && !!r.doc.driverId : true))
    .filter((r) => !type || (r.kind === "doc" && r.doc.type === type))
    .filter((r) => !branch || branchOfRow(r) === branch)
    .filter((r) => matches(q, ...searchText(r)))
    .sort((a, b) => a.rank - b.rank || a.sort - b.sort);
  const actionCount = [...waslRows, ...docRows].filter((r) => r.kind === "wasl" || r.state !== "valid").length;
  const size = pageSize(param(sp, "size"));
  const p = paginate(rows, param(sp, "page"), size);

  const tabHref = (k: "action" | "all") => {
    const next = new URLSearchParams();
    for (const key of ["who", "type", "branch", "q"]) if (param(sp, key)) next.set(key, param(sp, key));
    if (k === "all") next.set("tab", "all");
    const qs = next.toString();
    return qs ? `?${qs}` : "?";
  };
  const ownerText = (d: Doc) => {
    const v = vehicleById(d.vehicleId)?.vehicle;
    if (v) return `${v.plateLetters} ${v.plateNumber}`;
    const dr = driverById(d.driverId)?.driver;
    return dr ? name(dr) : "";
  };
  const csvRows = [
    [cd.csv.document, cd.csv.number, cd.csv.owner, cd.csv.expires, cd.csv.hijri, cd.csv.days, cd.csv.status, cd.csv.renewingBy],
    ...rows.flatMap((r) =>
      r.kind === "wasl"
        ? []
        : [
            [
              t.documentType[r.doc.type],
              r.doc.number,
              ownerText(r.doc),
              r.doc.expiresAt.toISOString().slice(0, 10),
              formatHijri(r.doc.expiresAt, locale),
              r.doc.days,
              t.expiry[r.doc.status],
              r.doc.renewalStartedAt ? (ownerOf(r.doc.id) ?? cd.renewing) : "",
            ],
          ]
    ),
  ];

  const docBadge = (s: DocState): { tone: Tone; label: string } =>
    s === "blocking"
      ? { tone: "danger", label: tc.urgency.blocking }
      : s === "expired"
        ? { tone: "danger", label: t.expiry.expired }
        : s === "soon"
          ? { tone: "warn", label: t.expiry.expiring }
          : { tone: expiryTone.valid, label: t.expiry.valid };

  const th = "[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";

  return (
    <>
      <PageHeader title={tc.title} />

      <div className={cn("grid gap-3 sm:grid-cols-2", showDrivers ? "lg:grid-cols-5" : "lg:grid-cols-4")} data-testid="compliance-overview">
        <Card size="sm">
          <CardContent>
            <p className="text-xs font-medium text-muted-foreground">{tc.score}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums" data-testid="compliance-score">
              {pct(snap.score.score, locale)}
            </p>
            <Meter value={snap.score.score} target={SCORE_TARGET} tone={scoreTone} />
            <p className="mt-2 text-xs text-muted-foreground">{fill(tc.target, { n: n(SCORE_TARGET) })}</p>
          </CardContent>
        </Card>
        <Tile
          testId="tile-blocked-vehicles"
          label={cp.tiles.blockedVehicles}
          value={blockedVehicles}
          tone="danger"
          sub={fill(cp.ofVehicles, { n: n(active.length) })}
          href="?who=vehicles"
          n={n}
        />
        {showDrivers && (
          <Tile
            testId="tile-blocked-drivers"
            label={cp.tiles.blockedDrivers}
            value={blockedDrivers}
            tone="danger"
            sub={fill(cp.ofDrivers, { n: n(snap.drivers.length) })}
            href="?who=drivers"
            n={n}
          />
        )}
        <Tile
          testId="tile-due"
          label={cp.tiles.due}
          value={due.length}
          tone="warn"
          sub={
            <>
              {fill(cp.dueSplit, { v: n(due.filter((d) => d.vehicleId).length), d: n(due.filter((d) => d.driverId).length) })}
              {expiredNow > 0 && (
                <Link prefetch={false} href="?tab=all&when=expired#documents" scroll={false} className="block text-danger hover:underline">
                  {fill(cp.expiredNow, { n: n(expiredNow) })}
                </Link>
              )}
            </>
          }
          href="?tab=all&when=d30"
          n={n}
        />
        <Tile testId="tile-renewing" label={cp.tiles.renewing} value={renewing} sub={cp.renewingHint} href="?tab=all&when=renewing" n={n} />
      </div>

      {/* One list: what needs action now, or every document */}
      <div className="mt-6 mb-3 flex gap-1 border-b" id="documents">
        {(["action", "all"] as const).map((k) => (
          <Link
            prefetch={false}
            key={k}
            href={tabHref(k)}
            scroll={false}
            aria-current={tab === k ? "page" : undefined}
            data-testid={`tab-${k}`}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
              tab === k ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {cp.tabs[k]}
            {k === "action" && actionCount > 0 && (
              <span className="ms-1.5 rounded-full bg-danger/12 px-1.5 text-xs font-medium text-danger tabular-nums">{n(actionCount)}</span>
            )}
          </Link>
        ))}
      </div>

      {tab === "action" && actionCount === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed py-16 text-center">
          <CheckCircle2 className="size-6 text-success" />
          <p className="mt-3 text-sm text-muted-foreground">{cp.actionEmpty}</p>
        </div>
      ) : (
        <DataTable
          filters={[
            ...(tab === "all" ? [{ key: "when", label: cp.filters.when, options: WHEN.map((w) => ({ value: w, label: cp.when[w] })) }] : []),
            { key: "who", label: cp.filters.who, options: (["vehicles", "drivers"] as const).map((w) => ({ value: w, label: tc.who[w] })) },
            {
              key: "type",
              label: cp.filters.type,
              options: DOC_TYPES.filter((x) => !scoped || canSeeDocument(user.role, x)).map((x) => ({ value: x, label: t.documentType[x] })),
            },
            { key: "branch", label: cp.filters.branch, options: branchOpts },
          ]}
          actions={csvRows.length > 1 && <CsvDownload rows={csvRows} fileName={`${cd.csv.file}-${tab}`} label={cd.download} />}
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{ ...t.list, search: cp.search }}
        >
          <table className="w-full min-w-[720px] text-sm" data-testid="documents-table">
            <thead className="bg-muted text-muted-foreground">
              <tr className={th}>
                <th>{cp.item}</th>
                <th>{tc.owner}</th>
                <th>{tc.expires}</th>
                <th>{tc.status}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {p.rows.map((r) => {
                if (r.kind === "wasl") {
                  const v = r.v.vehicle;
                  const blocking = r.rank === 0;
                  const incident = r.v.incidents[0];
                  return (
                    <tr key={r.key} className="[&>td]:px-4 [&>td]:py-3" data-testid="row-wasl">
                      <td>
                        <span className="font-medium">{cp.waslItem}</span>
                        <span className="block text-xs text-muted-foreground">{fill(tc.waslSilent, { min: n(r.v.wasl.silentMinutes) })}</span>
                      </td>
                      <td>
                        <Owner locale={locale} vehicle={v} sub={`${v.make} ${v.model} · ${branchLabel(v.branchId)}`} />
                      </td>
                      <td className="text-muted-foreground">—</td>
                      <td>
                        <StatusBadge tone={blocking ? "danger" : "warn"}>{blocking ? tc.urgency.blocking : tc.waslStatus[r.v.wasl.status]}</StatusBadge>
                      </td>
                      <td className="text-end">
                        <ActionLink href={incident ? `/${locale}/incidents/${incident.id}` : `/${locale}/vehicles/${v.id}`}>
                          {incident ? tc.incident : tc.view}
                        </ActionLink>
                      </td>
                    </tr>
                  );
                }
                const d = r.doc;
                const v = vehicleById(d.vehicleId)?.vehicle;
                const dr = driverById(d.driverId)?.driver;
                const badge = docBadge(r.state);
                return (
                  <tr key={r.key} className="[&>td]:px-4 [&>td]:py-3">
                    <td>
                      <span className="font-medium">{t.documentType[d.type]}</span>
                      <span dir="ltr" className="block text-start font-mono text-xs text-muted-foreground">
                        {d.number}
                      </span>
                    </td>
                    <td>
                      {v ? (
                        <Owner locale={locale} vehicle={v} sub={`${v.make} ${v.model} · ${branchLabel(v.branchId)}`} />
                      ) : (
                        dr && (
                          <span>
                            <span className="block">{name(dr)}</span>
                            <span className="text-xs text-muted-foreground">
                              {tc.who.drivers} · {branchLabel(dr.branchId)}
                            </span>
                          </span>
                        )
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {formatDate(d.expiresAt, locale)}
                      <span className="block text-xs text-muted-foreground">{formatHijri(d.expiresAt, locale)}</span>
                    </td>
                    <td>
                      <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {d.days >= 0 ? fill(t.profile.daysLeft, { days: n(d.days) }) : fill(t.profile.daysAgo, { days: n(-d.days) })}
                        {d.renewalStartedAt && (
                          <span className="block text-info" data-testid="tracker-owner">
                            {ownerOf(d.id)
                              ? fill(cd.renewingSince, { name: ownerOf(d.id)!, when: formatAgo(d.renewalStartedAt, locale, now) })
                              : tc.renewalStarted}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-end">
                      <ActionLink href={`/${locale}/compliance/documents/${d.id}`} primary={canEdit && r.state === "blocking"}>
                        {canEdit && r.state !== "valid" ? tc.renew : tc.view}
                      </ActionLink>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      )}
    </>
  );
}

// Score against its target: the fill is the score, the tick is the target.
function Meter({ value, target, tone }: { value: number; target: number; tone: Tone }) {
  return (
    <div className="relative mt-3 h-2 rounded-full bg-muted" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <span
        className={cn("absolute inset-y-0 start-0 rounded-full", tone === "ok" ? "bg-success" : tone === "warn" ? "bg-warning" : "bg-danger")}
        style={{ width: `${value}%` }}
      />
      <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ insetInlineStart: `${target}%` }} aria-hidden />
    </div>
  );
}

// One number to act on. Colour only when it isn't zero; the whole tile opens
// the table already filtered to those rows.
function Tile({
  label,
  value,
  sub,
  href,
  tone,
  testId,
  n,
}: {
  label: string;
  value: number;
  sub: React.ReactNode;
  href: string;
  tone?: "danger" | "warn";
  testId: string;
  n: (x: number) => string;
}) {
  return (
    <Card size="sm" className="relative transition-colors hover:bg-muted/40" data-testid={testId}>
      <CardContent>
        <Link prefetch={false} href={`${href}#documents`} scroll={false} className="text-xs font-medium text-muted-foreground after:absolute after:inset-0">
          {label}
        </Link>
        <p
          className={cn(
            "mt-1 text-3xl font-semibold tabular-nums",
            value === 0 ? "text-muted-foreground" : tone === "danger" ? "text-danger" : tone === "warn" ? "text-warning-text" : "text-foreground"
          )}
        >
          {n(value)}
        </p>
        <div className="relative mt-2 text-xs text-muted-foreground">{sub}</div>
      </CardContent>
    </Card>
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
