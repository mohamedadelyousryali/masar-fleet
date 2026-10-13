import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Hourglass,
  ShieldCheck,
  Truck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import type { Tone } from "@/components/fleet/status-badge";
import { complianceSnapshot, renewalOwners } from "@/db/queries/compliance";
import { DownloadMenu } from "@/components/reports/download-menu";
import { getReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import {
  HOLDS_UP,
  REQUIRED_VEHICLE_DOCS,
  TGA_DEADLINE,
  missingDocs,
  requiredDriverDocs,
} from "@/domain/compliance/guide";
import { CRITICAL_DRIVER_DOCS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { blocksNewTrips } from "@/domain/incident/silence";
import {
  matches,
  pageSize,
  paginate,
  param,
  plateSearchText,
} from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { DOCUMENT_SCOPE, canSeeDocument } from "@/lib/auth/permissions";
import type { BlockReason } from "@/domain/compliance/block-rules";
import type { DocumentType, Role } from "@/db/schema";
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
  const see = (r: BlockReason) =>
    r.kind !== "wasl_not_transmitting" && canSeeDocument(role, r.docType);
  return {
    ...snap,
    docs: snap.docs.filter((d) => canSeeDocument(role, d.type)),
    vehicles: snap.vehicles.map((r) => ({
      ...r,
      reasons: r.reasons.filter(see),
    })),
    drivers: snap.drivers.map((r) => ({
      ...r,
      reasons: r.reasons.filter(see),
    })),
  };
}

const isCritical = (d: Doc) =>
  (d.driverId ? CRITICAL_DRIVER_DOCS : CRITICAL_VEHICLE_DOCS).includes(d.type);
const docState = (d: Doc): DocState =>
  d.days < 0
    ? isCritical(d)
      ? "blocking"
      : "expired"
    : d.days <= SOON_DAYS
      ? "soon"
      : "valid";

export default async function CompliancePage({
  searchParams,
}: PageProps<"/[lang]/compliance">) {
  const gate = await pageAccess("compliance", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = requestNow();
  const [t, locale, full] = await Promise.all([
    getDictionary(),
    getLocale(),
    complianceSnapshot(new Date(now)),
  ]);
  const branchOpts = await branchOptions(locale);
  const branchLabel = (id: string) =>
    branchOpts.find((b) => b.value === id)?.label ?? id;
  const { user } = gate;
  const snap = scopeSnapshot(full, user.role);
  const scoped = !!DOCUMENT_SCOPE[user.role];
  const tc = t.compliance;
  const cd = getComplianceDictionary(locale);
  const cp = cd.page;
  const rb = getReportBuilderDictionary(locale);
  const owners = await renewalOwners(
    snap.docs.filter((d) => d.renewalStartedAt).map((d) => d.id),
  );
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  const ownerOf = (id: string) => {
    const o = owners.get(id);
    return o ? name(o) : null;
  };

  // ---- Cards: one number each ----
  const active = snap.vehicles.filter((r) => r.vehicle.status !== "retired");
  const showDrivers = snap.docs.some((d) => d.driverId);
  const toRenew = snap.docs.filter((d) => docState(d) !== "valid").length;
  const scoreTone: Tone =
    snap.score.score > SCORE_TARGET
      ? "ok"
      : snap.score.score >= 85
        ? "warn"
        : "danger";

  // ---- One row per vehicle or driver, grouped by its state ----
  const tab: Tab =
    showDrivers && param(sp, "tab") === "drivers" ? "drivers" : "vehicles";
  const branch = param(sp, "branch");
  const q = param(sp, "q");

  const vehicleRows: Entity[] = active.map((r) => {
    const v = r.vehicle;
    const docs = snap.docs.filter((d) => d.vehicleId === v.id);
    const wasl = !scoped && r.wasl.status !== "transmitting" ? r : null;
    const blocked = r.reasons.some((x) => x.kind !== "wasl_not_transmitting");
    return entity(
      `v-${v.id}`,
      v.branchId,
      docs,
      blocked,
      wasl,
      scoped ? [] : missingDocs(REQUIRED_VEHICLE_DOCS, docs),
      [
        ...plateSearchText(v.plateLetters, v.plateNumber),
        `${v.make} ${v.model}`,
      ],
      { vehicle: v },
    );
  });
  const driverRows: Entity[] = snap.drivers.map((r) => {
    const docs = snap.docs.filter((d) => d.driverId === r.driver.id);
    return entity(
      `d-${r.driver.id}`,
      r.driver.branchId,
      docs,
      r.reasons.length > 0,
      null,
      scoped ? [] : missingDocs(requiredDriverDocs(r.driver.nationality), docs),
      [r.driver.nameAr, r.driver.nameEn],
      { driver: r.driver },
    );
  });
  const blockedVehicles = vehicleRows.filter(
    (e) => e.state === "blocked",
  ).length;
  const blockedDrivers = driverRows.filter((e) => e.state === "blocked").length;
  // TGA's last grace period: who still lacks the card it requires.
  const daysToDeadline = Math.ceil((TGA_DEADLINE.getTime() - now) / 86_400_000);
  const readiness =
    !scoped && daysToDeadline > 0
      ? {
          vehicles: vehicleRows.filter((e) => e.missing.includes("operating_card")).length,
          drivers: driverRows.filter((e) => e.missing.includes("driver_card")).length,
        }
      : null;
  const holdsUp = (type: DocumentType) =>
    HOLDS_UP[type]
      ? fill(cd.holdsUp, { docs: HOLDS_UP[type]!.map((x) => t.documentType[x]).join(locale === "ar" ? "، " : ", ") })
      : undefined;

  const rows = (tab === "vehicles" ? vehicleRows : driverRows)
    .filter((e) => !branch || e.branchId === branch)
    .filter((e) => matches(q, ...e.search))
    .sort((a, b) => a.urgency - b.urgency);
  // One chip per state, like the preventive schedule; the default is the
  // most urgent state that has anyone in it.
  const count = (k: EntityState) => rows.filter((e) => e.state === k).length;
  const state: EntityState =
    STATES.find((k) => k === param(sp, "state")) ??
    STATES.find((k) => count(k) > 0) ??
    "valid";
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    rows.filter((e) => e.state === state),
    param(sp, "page"),
    size,
  );

  const href = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams();
    for (const key of ["tab", "branch", "q", "state", "size"])
      if (param(sp, key)) next.set(key, param(sp, key));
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
    [
      cd.csv.document,
      cd.csv.number,
      cd.csv.owner,
      cd.csv.expires,
      cd.csv.hijri,
      cd.csv.days,
      cd.csv.status,
      cd.csv.renewingBy,
    ],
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
      ]),
    ),
  ];

  const daysText = (days: number) =>
    days >= 0
      ? fill(t.profile.daysLeft, { days: n(days) })
      : fill(t.profile.daysAgo, { days: n(-days) });
  const chips = (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid="state-chips"
    >
      {STATES.map((k) => (
        <Link
          prefetch={false}
          key={k}
          href={href({ state: k, page: null })}
          scroll={false}
          aria-current={k === state ? "true" : undefined}
          data-testid={`chip-${k}`}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors",
            k === state
              ? "border-primary/40 bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <span
            className={cn(
              "size-2 rounded-full",
              k === "blocked"
                ? "bg-danger"
                : k === "action"
                  ? "bg-warning"
                  : "bg-success",
            )}
          />
          {cp.sections[tab][k]}
          <span className="tabular-nums">{n(count(k))}</span>
        </Link>
      ))}
      {rows.length > 0 && count("blocked") + count("action") === 0 && (
        <span className="ms-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-success" />
          {cp.actionEmpty}
        </span>
      )}
    </div>
  );
  const th =
    "[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";

  return (
    <>
      <PageHeader title={tc.title}>
        {csvRows.length > 1 && (
          <DownloadMenu
            sheets={[{ name: cp.tabs[tab], rows: csvRows }]}
            fileBase={`masar-${cd.csv.file}-${tab}`}
            rtl={locale === "ar"}
            labels={{
              download: rb.download,
              excel: rb.excel,
              excelHint: rb.excelHint,
              pdf: rb.pdf,
              pdfHint: rb.pdfHint,
            }}
          />
        )}
      </PageHeader>

      <div
        className={cn(
          "grid gap-3 sm:grid-cols-2",
          showDrivers ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
        data-testid="compliance-overview"
      >
        <Card size="sm" className="justify-center">
          <CardContent className={TILE}>
            <TileIcon
              icon={ShieldCheck}
              tone={
                scoreTone === "ok"
                  ? "ok"
                  : scoreTone === "warn"
                    ? "warn"
                    : "danger"
              }
            />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {tc.score}
              </p>
              <p
                className="text-2xl font-semibold tabular-nums"
                data-testid="compliance-score"
              >
                {pct(snap.score.score, locale)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Tile
          testId="tile-blocked-vehicles"
          icon={Truck}
          label={cp.tiles.blockedVehicles}
          value={blockedVehicles}
          tone="danger"
          n={n}
        />
        {showDrivers && (
          <Tile
            testId="tile-blocked-drivers"
            icon={UserX}
            label={cp.tiles.blockedDrivers}
            value={blockedDrivers}
            tone="danger"
            n={n}
          />
        )}
        <Tile
          testId="tile-due"
          icon={CalendarClock}
          label={cp.tiles.due}
          value={toRenew}
          tone="warn"
          n={n}
        />
      </div>

      {readiness && (
        <Card size="sm" className="mt-3" data-testid="tga-readiness">
          <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <TileIcon
              icon={Hourglass}
              tone={readiness.vehicles + readiness.drivers > 0 ? "warn" : "ok"}
            />
            <div className="min-w-48 flex-1">
              <p className="text-sm font-medium">
                {cp.readiness.title}
                <span className="ms-2 text-xs font-normal text-muted-foreground">
                  {fill(cp.readiness.daysLeft, { days: n(daysToDeadline) })}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">{cp.readiness.body}</p>
            </div>
            {readiness.vehicles + readiness.drivers === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-success">
                <CheckCircle2 className="size-4" />
                {cp.readiness.done}
              </span>
            ) : (
              <div className="flex flex-wrap gap-1.5 text-xs">
                {readiness.vehicles > 0 && (
                  <Link
                    prefetch={false}
                    href={href({ tab: null, state: "action", page: null })}
                    className="rounded-lg border border-warning/40 px-2.5 py-1 hover:bg-muted"
                  >
                    {fill(cp.readiness.vehicles, { count: n(readiness.vehicles) })}
                  </Link>
                )}
                {readiness.drivers > 0 && showDrivers && (
                  <Link
                    prefetch={false}
                    href={href({ tab: "drivers", state: "action", page: null })}
                    className="rounded-lg border border-warning/40 px-2.5 py-1 hover:bg-muted"
                  >
                    {fill(cp.readiness.drivers, { count: n(readiness.drivers) })}
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="mt-6 mb-3 flex gap-1 border-b" id="documents">
        {(showDrivers
          ? (["vehicles", "drivers"] as const)
          : (["vehicles"] as const)
        ).map((k) => {
          return (
            <Link
              prefetch={false}
              key={k}
              href={href({
                tab: k === "vehicles" ? null : k,
                state: null,
                page: null,
              })}
              scroll={false}
              aria-current={tab === k ? "page" : undefined}
              data-testid={`tab-${k}`}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
                tab === k
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {cp.tabs[k]}
            </Link>
          );
        })}
      </div>

      <DataTable
        filters={[
          { key: "branch", label: cp.filters.branch, options: branchOpts },
        ]}
        tools={chips}
        summary={fill(t.list.showing, {
          from: n(p.from),
          to: n(p.to),
          total: n(p.total),
        })}
        page={p.page}
        pages={p.pages}
        size={size}
        empty={p.total === 0}
        labels={{ ...t.list, search: cp.search }}
      >
        <table
          className="w-full min-w-[640px] text-sm"
          data-testid="compliance-table"
        >
          <thead className="bg-muted text-muted-foreground">
            <tr className={th}>
              <th>{tab === "vehicles" ? cp.vehicle : cp.driver}</th>
              <th>{cp.filters.branch}</th>
              <th>{cp.issues}</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {p.rows.map((e) => {
              const problems = e.docs.filter((d) => docState(d) !== "valid");
              const next = e.docs
                .filter((d) => d.days >= 0)
                .sort((a, b) => a.days - b.days)[0];
              const v = e.vehicle;
              const dr = e.driver;
              return (
                <tr
                  key={e.key}
                  className="align-top [&>td]:px-4 [&>td]:py-3"
                  data-testid="entity-row"
                >
                  <td>
                    {v ? (
                      <Owner locale={locale} vehicle={v} />
                    ) : (
                      dr && (
                        <Link
                          href={`/${locale}/drivers/${dr.id}`}
                          prefetch={false}
                          className="font-medium whitespace-nowrap hover:underline"
                        >
                          {name(dr)}
                        </Link>
                      )
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    {branchLabel(e.branchId)}
                  </td>
                  <td>
                    {problems.length === 0 && !e.wasl && e.missing.length === 0 ? (
                      <span className="text-xs text-muted-foreground">
                        {next
                          ? fill(cp.nextExpiry, {
                              doc: t.documentType[next.type],
                              days: n(next.days),
                            })
                          : cp.noDocs}
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {e.wasl && (
                          <Issue
                            href={
                              e.wasl.incidents[0]
                                ? `/${locale}/incidents/${e.wasl.incidents[0].id}`
                                : `/${locale}/vehicles/${e.wasl.vehicle.id}`
                            }
                            tone={
                              blocksNewTrips(e.wasl.wasl.silentMinutes)
                                ? "danger"
                                : "warn"
                            }
                            label={cp.waslItem}
                            detail={fill(tc.waslSilent, {
                              min: n(e.wasl.wasl.silentMinutes),
                            })}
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
                            hint={holdsUp(d.type)}
                            note={
                              d.renewalStartedAt
                                ? ownerOf(d.id)
                                  ? fill(cd.renewingSince, {
                                      name: ownerOf(d.id)!,
                                      when: formatAgo(
                                        d.renewalStartedAt,
                                        locale,
                                        now,
                                      ),
                                    })
                                  : tc.renewalStarted
                                : undefined
                            }
                            testId="issue-doc"
                          />
                        ))}
                        {e.missing.map((type) => (
                          <Issue
                            key={type}
                            href={
                              v
                                ? `/${locale}/vehicles/${v.id}`
                                : `/${locale}/drivers/${dr!.id}`
                            }
                            tone="warn"
                            label={t.documentType[type]}
                            detail={cp.missing}
                            testId="issue-missing"
                          />
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="text-end">
                    <ActionLink
                      href={
                        v
                          ? `/${locale}/vehicles/${v.id}`
                          : `/${locale}/drivers/${dr!.id}`
                      }
                    >
                      {tc.view}
                    </ActionLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>
    </>
  );
}

type Tab = "vehicles" | "drivers";
const STATES = ["blocked", "action", "valid"] as const;
type EntityState = (typeof STATES)[number];
type Entity = {
  key: string;
  branchId: string;
  docs: Doc[];
  wasl: Snap["vehicles"][number] | null;
  missing: DocumentType[];
  state: EntityState;
  urgency: number;
  search: (string | null | undefined)[];
  vehicle?: Snap["vehicles"][number]["vehicle"];
  driver?: Snap["drivers"][number]["driver"];
};

// Blocked: a critical document expired. Needs action: anything else expired,
// due within 30 days, missing from file, or WASL silent. Otherwise compliant.
function entity(
  key: string,
  branchId: string,
  docs: Doc[],
  blocked: boolean,
  wasl: Entity["wasl"],
  missing: DocumentType[],
  search: Entity["search"],
  who: Pick<Entity, "vehicle" | "driver">,
): Entity {
  const problem =
    docs.some((d) => docState(d) !== "valid") || !!wasl || missing.length > 0;
  const state: EntityState = blocked ? "blocked" : problem ? "action" : "valid";
  const urgency = Math.min(
    ...docs.map((d) => d.days),
    wasl ? -1000 : Infinity,
    missing.length ? 0 : Infinity,
  );
  return { key, branchId, docs, wasl, missing, state, urgency, search, ...who };
}

const TILE = "flex items-center justify-center gap-3";

const ICON_TONE = {
  ok: "bg-success/12 text-success",
  warn: "bg-warning/15 text-warning-text",
  danger: "bg-danger/12 text-danger",
  muted: "bg-muted text-muted-foreground",
} as const;

function TileIcon({
  icon: Icon,
  tone,
}: {
  icon: LucideIcon;
  tone: keyof typeof ICON_TONE;
}) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg",
        ICON_TONE[tone],
      )}
      aria-hidden
    >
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
    <Card size="sm" className="justify-center" data-testid={testId}>
      <CardContent className={TILE}>
        <TileIcon icon={icon} tone={value === 0 ? "muted" : tone} />
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p
            className={cn(
              "text-2xl font-semibold tabular-nums",
              value === 0
                ? "text-muted-foreground"
                : tone === "danger"
                  ? "text-danger"
                  : "text-warning-text",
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
function Issue({
  href,
  tone,
  label,
  detail,
  hint,
  note,
  testId,
}: {
  href: string;
  tone: "danger" | "warn";
  label: string;
  detail: string;
  hint?: string;
  note?: string;
  testId: string;
}) {
  return (
    <Link
      prefetch={false}
      href={href}
      data-testid={testId}
      className={cn(
        "inline-flex flex-col rounded-lg border px-2.5 py-1 text-xs hover:bg-muted",
        tone === "danger" ? "border-danger/30" : "border-warning/40",
      )}
    >
      <span>
        <span className="font-medium">{label}</span>
        <span
          className={cn(
            "ms-1.5",
            tone === "danger" ? "text-danger" : "text-warning-text",
          )}
        >
          {detail}
        </span>
      </span>
      {hint && <span className="text-muted-foreground">{hint}</span>}
      {note && <span className="text-info">{note}</span>}
    </Link>
  );
}

// Plate and model on one line, like the report tables.
function Owner({
  locale,
  vehicle,
}: {
  locale: string;
  vehicle: {
    id: string;
    plateLetters: string;
    plateNumber: string;
    make: string;
    model: string;
  };
}) {
  return (
    <Link
      href={`/${locale}/vehicles/${vehicle.id}`}
      prefetch={false}
      className="group flex items-center gap-2"
    >
      <PlateNumber
        letters={vehicle.plateLetters}
        number={vehicle.plateNumber}
      />
      <span
        className="max-w-32 truncate text-xs text-muted-foreground group-hover:underline"
        title={`${vehicle.make} ${vehicle.model}`}
      >
        {vehicle.make} {vehicle.model}
      </span>
    </Link>
  );
}

function ActionLink({
  href,
  children,
  primary,
}: {
  href: string;
  children: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      prefetch={false}
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        primary
          ? "bg-primary text-primary-foreground hover:bg-primary-hover"
          : "border hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
