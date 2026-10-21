// The Maintenance board's side panel: a work order or a new report opened
// from a card (?wo=<id> / ?report=<id>). Same shell as the Fuel panel.
import Link from "next/link";
import { ArrowLeft, Camera, ExternalLink, Mic, X } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { PanelClose, PanelShell } from "@/components/organisms/side-panel";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Badge } from "@/components/atoms/badge";
import { severityTone, workOrderTone } from "@/components/fleet/status-tone";
import { IssueActions } from "@/components/maintenance/issue-actions";
import { WorkOrderControls } from "@/components/maintenance/work-order-controls";
import { toWorkshopOptions } from "@/components/maintenance/workshop-option";
import { rankWorkshops } from "@/domain/maintenance/workshop-suggest";
import { WoProgress } from "@/components/maintenance/wo-progress";
import { WoFiles } from "@/components/maintenance/wo-files";
import { historyText } from "@/components/maintenance/history-text";
import { WoInsurance, WoPhase2Rows, WoPlanning, WoTimelineRows, WorkshopContact } from "@/components/maintenance/wo-phase2";
import type { getWorkOrder, listMaintenance } from "@/db/queries/ops";
import type { Role } from "@/db/schema";
import { canApproveLevel, downtimeHours, isOffRoad, quoteLevel } from "@/domain/maintenance/work-order";
import type { Locale } from "@/i18n/config";
import { fill, type Dictionary } from "@/i18n/dictionary";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { formatAgo, formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type WorkOrder = NonNullable<Awaited<ReturnType<typeof getWorkOrder>>>;
export type Report = Awaited<ReturnType<typeof listMaintenance>>["issues"][number];
export type WoType = keyof MaintenanceDictionary["board"]["types"];

type Base = { closeHref: string; canAct: boolean; t: Dictionary; mt: MaintenanceDictionary; locale: Locale; now: number };

const section = "border-b p-4";

function Shell({ label, closeHref, mt, children }: { label: string; closeHref: string; mt: MaintenanceDictionary; children: React.ReactNode }) {
  return (
    <PanelShell>
      <aside
        aria-label={label}
        className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface laptop:static laptop:z-auto laptop:ms-4 laptop:h-full laptop:w-(--panel-w) laptop:rounded-xl laptop:border"
        data-testid="board-panel"
      >
        {children}
        <PanelClose
          href={closeHref}
          scroll={false}
          aria-label={mt.board.close}
          className={cn(buttonVariants({ size: "sm", iconOnly: true, variant: "ghost" }), "absolute end-3 top-3")}
        >
          <X className="icon-size-md" />
        </PanelClose>
      </aside>
    </PanelShell>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-tertiary">{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}

export function WorkOrderPanel({ wo, type, closeHref, canAct, role, limits, t, mt, locale, now }: Base & { wo: WorkOrder; type: WoType; role: Role; limits: { approvalSar: number; financeApprovalSar: number } }) {
  const tm = t.maintenance;
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const offRoad = isOffRoad(wo.status);
  const canApprove = canApproveLevel(role, quoteLevel(wo, limits));
  const finished = wo.status === "closed" || wo.status === "cancelled";
  const p2 = { wo, canAct, canApprove, limits, mt, locale, now };
  return (
    <Shell label={`WO-${wo.number}`} closeHref={closeHref} mt={mt}>
      <header className={cn(section, "pe-12")}>
        <p className="flex items-center gap-2 text-caption text-tertiary">
          <span dir="ltr" className="tabular-nums">
            WO-{wo.number}
          </span>
          <TypeBadge type={type} mt={mt} />
          {wo.incident && (
            <Link prefetch={false} href={`/${locale}/incidents/${wo.incident.id}`} className="hover:underline">
              {fill(t.incidents.openedFrom, { n: `INC-${wo.incident.number}` })}
            </Link>
          )}
        </p>
        <h2 className="mt-1 text-subtitle leading-tight">{locale === "ar" ? wo.titleAr : wo.titleEn}</h2>
        <div className="mt-2 flex items-center gap-2">
          <Link href={`/${locale}/vehicles/${wo.vehicle.id}`} prefetch={false}>
            <PlateNumber letters={wo.vehicle.plateLetters} number={wo.vehicle.plateNumber} />
          </Link>
          {/* The stepper shows the rest; it's hidden once closed. */}
          {(wo.status === "closed" || wo.status === "cancelled") && <Badge dot tone={workOrderTone[wo.status]}>{t.woStatus[wo.status]}</Badge>}
        </div>
      </header>

      {wo.status !== "closed" && (
        <div className={section}>
          <WoProgress wo={wo} limits={limits} mt={mt} locale={locale} />
        </div>
      )}

      {offRoad && (
        <div className={cn(section, "text-body text-info")}>
          {wo.releasedTrips.total > 0 ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                {fill(tm.released, { n: formatNumber(wo.releasedTrips.total, locale) })}{" "}
                {wo.releasedTrips.waiting > 0 ? fill(tm.releasedWaiting, { n: formatNumber(wo.releasedTrips.waiting, locale) }) : tm.releasedDone}
              </span>
              <Link prefetch={false} href={`/${locale}/shipments?f=down`} className="inline-flex items-center gap-1 font-medium hover:underline">
                {tm.openDispatch}
                <ArrowLeft className="icon-size-sm ltr:rotate-180" />
              </Link>
            </p>
          ) : (
            <p>{tm.vehicleDown}</p>
          )}
        </div>
      )}

      <WoPlanningSection {...p2} />

      {canAct && !finished && (
        <div className={section} data-testid="panel-controls">
          <WorkOrderControls
            id={wo.id}
            status={wo.status}
            workshopId={wo.workshopId}
            costSar={wo.costSar}
            quote={{ parts: wo.quotePartsSar, labor: wo.quoteLaborSar }}
            approval={wo.approval}
            vehicleOdometerKm={wo.vehicle.odometerKm}
            mt={mt}
            workshops={toWorkshopOptions(rankWorkshops(wo.workshops, wo.vehicle), wo.vehicle.branchId, locale)}
            labels={{
              chooseWorkshop: tm.chooseWorkshop,
              checkIn: tm.checkIn,
              waitingParts: tm.waitingParts,
              partsArrived: tm.partsArrived,
              complete: tm.complete,
              cancel: tm.cancel,
              reopen: tm.reopen,
              cost: tm.cost,
              internal: tm.internal,
              external: tm.external,
            }}
          />
        </div>
      )}

      <dl className={cn(section, "text-body")}>
        <Row label={tm.workshop}>
          <WorkshopContact wo={wo} locale={locale} mt={mt} />
        </Row>
        {wo.owner && <Row label={mt.owner}>{name(wo.owner)}</Row>}
        <Row label={tm.created}>
          {formatDate(wo.createdAt, locale)} {formatTime(wo.createdAt, locale)}
        </Row>
        <Row label={tm.downtime}>{fill(tm.hours, { h: formatNumber(downtimeHours(wo.startedAt, wo.closedAt, new Date(now)), locale) })}</Row>
        {wo.costSar !== null && (
          <Row label={tm.cost}>
            {formatNumber(wo.costSar, locale)} {t.fuel.sar}
          </Row>
        )}
        <WoPhase2Rows {...p2} Row={Row} />
        <WoTimelineRows wo={wo} mt={mt} locale={locale} Row={Row} />
      </dl>

      {(canAct || wo.note || wo.files.length > 0) && (
        <section className={section}>
          <h3 className="mb-2 text-body-strong">{mt.wo.files}</h3>
          <WoFiles workOrderId={wo.id} note={wo.note} files={wo.files} canAct={canAct} mt={mt} />
        </section>
      )}

      {wo.incidentId && (canAct || wo.najmReportNo || wo.insurer || wo.claimNo) && (
        <section className={section}>
          <h3 className="mb-2 text-body-strong">{mt.phase2.insurance}</h3>
          <WoInsurance {...p2} />
        </section>
      )}

      {wo.issues.length > 0 && (
        <section className={section}>
          <h3 className="mb-2 text-body-strong">{mt.wo.reports}</h3>
          <ul className="space-y-2">
            {wo.issues.map((i) => (
              <li key={i.id} className="flex items-start gap-2 text-body">
                <span className="min-w-0 flex-1">
                  {i.source === "inspection" ? ((locale === "ar" ? i.descriptionAr : i.descriptionEn) ?? t.issueCategory[i.category]) : t.issueCategory[i.category]}
                  <span className="block text-caption text-tertiary">{formatAgo(i.createdAt, locale, now)}</span>
                </span>
                <Badge dot tone={severityTone[i.severity]}>{t.severity[i.severity]}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={section}>
        <h3 className="mb-3 text-body-strong">{mt.wo.history}</h3>
        <ol className="relative space-y-3 border-s ps-4">
          {wo.history.map((h, idx) => (
            <li key={idx} className="relative text-body">
              <span className="absolute -start-[1.3rem] top-1.5 size-2 rounded-full bg-brand-solid" aria-hidden />
              <span className="block">{historyText(h, mt, wo.workshops, locale)}</span>
              {h.cost !== undefined && <span className="block text-caption">{fill(mt.wo.costLine, { cost: formatNumber(h.cost, locale) })}</span>}
              {h.reason && <span className="block text-caption">{fill(mt.wo.reasonLine, { reason: h.reason })}</span>}
              <span className="block text-caption text-tertiary">
                {formatDate(h.at, locale)} {formatTime(h.at, locale)} · {fill(mt.wo.by, { name: h.actor ? name(h.actor) : mt.wo.system })}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="p-4">
        <Link prefetch={false} href={`/${locale}/maintenance/${wo.id}`} className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "w-full")} data-testid="panel-open-page">
          <ExternalLink className="icon-size-md" />
          {mt.board.openPage}
        </Link>
      </div>
    </Shell>
  );
}

function WoPlanningSection(p: React.ComponentProps<typeof WoPlanning>) {
  const body = WoPlanning(p);
  return body && <div className={section}>{body}</div>;
}

export function ReportPanel({ report: i, source, closeHref, canAct, t, mt, locale, now }: Base & { report: Report; source: string | null }) {
  const tm = t.maintenance;
  const desc = locale === "ar" ? i.descriptionAr : i.descriptionEn;
  return (
    <Shell label={mt.reports.title} closeHref={closeHref} mt={mt}>
      <header className={cn(section, "pe-12")}>
        <p className="text-caption text-tertiary">
          {source && `${source} · `}
          {formatAgo(i.createdAt, locale, now)}
        </p>
        <h2 className="mt-1 text-subtitle leading-tight">{reportTitle(i, t, locale)}</h2>
        <div className="mt-2 flex items-center gap-2">
          <Link href={`/${locale}/vehicles/${i.vehicle.id}`} prefetch={false}>
            <PlateNumber letters={i.vehicle.plateLetters} number={i.vehicle.plateNumber} />
          </Link>
          <Badge dot tone={severityTone[i.severity]}>{t.severity[i.severity]}</Badge>
        </div>
      </header>
      <dl className={cn(section, "text-body")}>
        {i.source !== "inspection" && desc && <p className="mb-2">{desc}</p>}
        {i.source !== "inspection" && <Row label={t.issueCategory[i.category]}>{i.canContinue ? tm.canContinue : tm.cannotContinue}</Row>}
        <Row label={tm.created}>
          {formatDate(i.createdAt, locale)} {formatTime(i.createdAt, locale)}
        </Row>
        {(i.hasPhoto || i.hasVoiceNote) && (
          <Row label={tm.photo}>
            <span className="inline-flex gap-2">
              {i.hasPhoto && <Camera className="icon-size-md" aria-label={tm.photo} />}
              {i.hasVoiceNote && <Mic className="icon-size-md" aria-label={tm.voice} />}
            </span>
          </Row>
        )}
        {i.incidentId && (
          <Link prefetch={false} href={`/${locale}/incidents/${i.incidentId}`} className="mt-1 inline-block text-brand hover:underline">
            {t.incidents.number} →
          </Link>
        )}
      </dl>
      {canAct && (
        <div className="p-4">
          <p className="mb-3 text-caption text-tertiary">{mt.reports.hint}</p>
          <IssueActions issueId={i.id} vehicleId={i.vehicleId} openWorkOrder={i.openWorkOrder} locale={locale} mr={mt.reports} errors={mt.errors} />
        </div>
      )}
    </Shell>
  );
}

export function reportTitle(i: Report, t: Dictionary, locale: Locale) {
  // Raised by the rules engine for an overdue service (P6).
  if (i.source === "inspection") return (locale === "ar" ? i.descriptionAr : i.descriptionEn) ?? t.issueCategory[i.category];
  return t.issueCategory[i.category];
}

const typeTone: Record<WoType, string> = {
  preventive: "bg-info-solid/10 text-info",
  repair: "bg-neutral-subtle text-tertiary",
  incident: "bg-danger-solid/10 text-danger",
};

export function TypeBadge({ type, mt }: { type: WoType; mt: MaintenanceDictionary }) {
  return <span className={cn("rounded-xs px-1.5 py-px text-label", typeTone[type])}>{mt.board.types[type]}</span>;
}
