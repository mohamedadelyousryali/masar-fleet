import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { chipClass } from "@/components/ui/filter-chip";
import { complianceEntities, type ComplianceEntity, type ComplianceKind } from "@/components/compliance/entities";
import {
  CalendarClock,
  CheckCircle2,
  Hourglass,
  ShieldCheck,
  Truck,
  UserX,
} from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatCard, type StatTone } from "@/components/ui/stat-card";
import { complianceSnapshot } from "@/db/queries/compliance";
import { DownloadMenu } from "@/components/reports/download-menu";
import { getReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { TGA_DEADLINE } from "@/domain/compliance/guide";
import { CRITICAL_DRIVER_DOCS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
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
import { formatHijri, formatNumber, requestNow } from "@/lib/format";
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
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  // ---- Cards: one number each ----
  const active = snap.vehicles.filter((r) => r.vehicle.status !== "retired");
  const showDrivers = snap.docs.some((d) => d.driverId);
  const toRenew = snap.docs.filter((d) => docState(d) !== "valid").length;
  const scoreTone: StatTone =
    snap.score.score > SCORE_TARGET
      ? "ok"
      : snap.score.score >= 85
        ? "warn"
        : "danger";

  // ---- One row per vehicle or driver: compliant or not ----
  const tab: ComplianceKind =
    showDrivers && param(sp, "tab") === "drivers" ? "drivers" : "vehicles";
  const branch = param(sp, "branch");
  const q = param(sp, "q");

  // WASL lives in Incidents; here only documents count.
  const blockedVehicles = active.filter((r) =>
    r.reasons.some((x) => x.kind !== "wasl_not_transmitting"),
  ).length;
  const blockedDrivers = snap.drivers.filter((r) => r.reasons.length > 0).length;
  // TGA's last grace period: who still lacks the card it requires.
  const daysToDeadline = Math.ceil((TGA_DEADLINE.getTime() - now) / 86_400_000);
  const lacks = (kind: ComplianceKind, type: DocumentType) =>
    complianceEntities(full, kind, user.role).filter((e) =>
      e.slots.some((s) => s.type === type && !s.doc),
    ).length;
  const readiness =
    !scoped && daysToDeadline > 0
      ? { vehicles: lacks("vehicles", "operating_card"), drivers: lacks("drivers", "driver_card") }
      : null;

  const search = (e: ComplianceEntity) =>
    e.vehicle
      ? [...plateSearchText(e.vehicle.plateLetters, e.vehicle.plateNumber), `${e.vehicle.make} ${e.vehicle.model}`]
      : [e.driver?.nameAr, e.driver?.nameEn];
  const rows = complianceEntities(full, tab, user.role)
    .filter((e) => !branch || e.branchId === branch)
    .filter((e) => matches(q, ...search(e)));
  // Two chips; the default is the first one with anyone in it.
  const count = (k: Standing) => rows.filter((e) => (k === "ok") === e.ok).length;
  const state: Standing =
    STANDINGS.find((k) => k === param(sp, "state")) ??
    STANDINGS.find((k) => count(k) > 0) ??
    "open";
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    rows.filter((e) => (state === "ok") === e.ok),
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
    ],
    ...rows.flatMap((e) =>
      e.slots.flatMap(({ doc: d }) =>
        d
          ? [[
              t.documentType[d.type],
              d.number,
              ownerText(d),
              d.expiresAt.toISOString().slice(0, 10),
              formatHijri(d.expiresAt, locale),
              d.days,
              t.expiry[d.status],
            ]]
          : [],
      ),
    ),
  ];

  const chips = (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid="state-chips"
    >
      {STANDINGS.map((k) => (
        <Link
          prefetch={false}
          key={k}
          href={href({ state: k, page: null })}
          scroll={false}
          aria-current={k === state ? "true" : undefined}
          data-testid={`chip-${k}`}
          className={chipClass(k === state)}
        >
          <span className={cn("me-0.5 size-2 rounded-full", k === "open" ? "bg-danger" : "bg-success")} />
          {cd.table[k]}
          <span className="tabular-nums">{n(count(k))}</span>
        </Link>
      ))}
      {rows.length > 0 && count("open") === 0 && (
        <span className="ms-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-success" />
          {cd.table.allOk}
        </span>
      )}
    </div>
  );
  const th =
    "[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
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
          "grid shrink-0 gap-3 sm:grid-cols-2",
          showDrivers ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
        data-testid="compliance-overview"
      >
        <StatCard
          icon={ShieldCheck}
          label={tc.score}
          value={pct(snap.score.score, locale)}
          tone={scoreTone}
          valueTestId="compliance-score"
        />
        <StatCard
          testId="tile-blocked-vehicles"
          icon={Truck}
          label={cp.tiles.blockedVehicles}
          value={n(blockedVehicles)}
          tone={blockedVehicles ? "danger" : "muted"}
        />
        {showDrivers && (
          <StatCard
            testId="tile-blocked-drivers"
            icon={UserX}
            label={cp.tiles.blockedDrivers}
            value={n(blockedDrivers)}
            tone={blockedDrivers ? "danger" : "muted"}
          />
        )}
        <StatCard
          testId="tile-due"
          icon={CalendarClock}
          label={cp.tiles.due}
          value={n(toRenew)}
          tone={toRenew ? "warn" : "muted"}
        />
      </div>

      <div className="mt-6 mb-3 flex shrink-0 items-end gap-1 border-b" id="documents">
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
        {readiness && (
          <Deadline
            title={cp.readiness.title}
            days={fill(cp.readiness.daysLeft, { days: n(daysToDeadline) })}
            body={cp.readiness.body}
            pending={[
              readiness.vehicles > 0 && {
                text: fill(cp.readiness.vehicles, { count: n(readiness.vehicles) }),
                href: href({ tab: null, state: "open", page: null }),
              },
              readiness.drivers > 0 && showDrivers && {
                text: fill(cp.readiness.drivers, { count: n(readiness.drivers) }),
                href: href({ tab: "drivers", state: "open", page: null }),
              },
            ].filter((x): x is { text: string; href: string } => !!x)}
            done={cp.readiness.done}
          />
        )}
      </div>

      {/* On a phone the tiles stack, so the table keeps a usable height and the page scrolls to it. */}
      <div className="flex min-h-[70svh] flex-1 flex-col lg:min-h-0">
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
          className="w-full min-w-[720px] table-fixed text-sm"
          data-testid="compliance-table"
        >
          {/* Fixed widths: the columns stay put when a filter changes the rows. */}
          <colgroup>
            <col className="w-[36%]" />
            <col className="w-[18%]" />
            <col />
            <col className="w-24" />
          </colgroup>
          <thead className="bg-muted text-muted-foreground">
            <tr className={th}>
              <th>{tab === "vehicles" ? cp.vehicle : cp.driver}</th>
              <th>{cp.filters.branch}</th>
              <th>{cd.table.docs}</th>
              <th>
                <span className="sr-only">{cd.table.view}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {p.rows.map((e) => {
              const v = e.vehicle;
              const dr = e.driver;
              const open = `/${locale}/compliance/${tab}/${e.id}`;
              return (
                <tr
                  key={e.id}
                  className="align-middle [&>td]:px-4 [&>td]:py-3"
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
                  <td className="whitespace-nowrap" data-testid="entity-docs">
                    {e.ok ? (
                      <span className="text-xs text-muted-foreground">{cd.table.ok} ✓</span>
                    ) : (
                      <span className="font-medium text-danger tabular-nums">
                        {fill(cd.table.bad, { bad: n(e.bad), total: n(e.total) })}
                      </span>
                    )}
                  </td>
                  <td className="text-end">
                    <Link
                      href={open}
                      prefetch={false}
                      className="text-sm font-medium text-primary hover:underline"
                      data-testid="entity-open"
                    >
                      {cd.table.view}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>
      </div>
    </div>
  );
}

const STANDINGS = ["open", "ok"] as const;
type Standing = (typeof STANDINGS)[number];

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
      className="group flex min-w-0 items-center gap-2"
    >
      <PlateNumber
        letters={vehicle.plateLetters}
        number={vehicle.plateNumber}
      />
      <span
        className="min-w-0 truncate text-xs text-muted-foreground group-hover:underline"
        title={`${vehicle.make} ${vehicle.model}`}
      >
        {vehicle.make} {vehicle.model}
      </span>
    </Link>
  );
}

// The TGA deadline, small at the end of the tabs: the date and days left, the
// rule on hover, and only when someone still lacks a card, a link to them.
function Deadline({
  title,
  days,
  body,
  pending,
  done,
}: {
  title: string;
  days: string;
  body: string;
  pending: { text: string; href: string }[];
  done: string;
}) {
  const late = pending.length > 0;
  return (
    <div className="ms-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1 pb-2 text-xs" data-testid="tga-readiness">
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              className={cn(
                "inline-flex cursor-default items-center gap-1.5",
                late ? "text-warning-text" : "text-muted-foreground",
              )}
            />
          }
        >
          <Hourglass className="size-3.5" aria-hidden />
          {title}
          <span className="text-muted-foreground">· {days}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-64">
          {body} {late ? "" : done}
        </TooltipContent>
      </Tooltip>
      {pending.map((x) => (
        <Link key={x.href} prefetch={false} href={x.href} className="text-warning-text underline underline-offset-2">
          {x.text}
        </Link>
      ))}
    </div>
  );
}
