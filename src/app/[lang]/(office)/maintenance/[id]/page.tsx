import Link from "next/link";
import { PageHeader } from "@/components/fleet/page-header";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { describeAlert } from "@/components/incidents/describe";
import { WorkOrderControls } from "@/components/maintenance/work-order-controls";
import { getWorkOrder } from "@/db/queries/ops";
import { historyText } from "@/components/maintenance/history-text";
import { downtimeHours } from "@/domain/maintenance/work-order";
import type { WorkOrderStatus } from "@/db/schema";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canApproveQuote } from "@/lib/auth/permissions";
import { getThresholds } from "@/server/settings";
import { WoInsurance, WoPhase2Rows, WoPlanning } from "@/components/maintenance/wo-phase2";

const STEPS: WorkOrderStatus[] = ["open", "assigned", "in_progress", "completed", "closed"];

export default async function WorkOrderPage({ params }: PageProps<"/[lang]/maintenance/[id]">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, wo, limits] = await Promise.all([getDictionary(), getLocale(), getWorkOrder(id), getThresholds()]);
  if (!wo) notFound();
  const tm = t.maintenance;
  const mt = getMaintenanceDictionary(locale);
  const stepIndex = STEPS.indexOf(wo.status === "waiting_parts" ? "in_progress" : wo.status);
  const down = downtimeHours(wo.startedAt, wo.closedAt, new Date(requestNow()));
  const offRoad = ["in_progress", "waiting_parts", "completed"].includes(wo.status);
  const now = requestNow();
  const p2 = { wo, canAct: gate.canAct, canApprove: canApproveQuote(gate.user.role), limit: limits.approvalSar, mt, locale, now };
  const planning = <WoPlanning {...p2} />;

  return (
    <>
      <PageHeader title={`WO-${wo.number}`} parent={{ label: tm.title, href: `/${locale}/maintenance` }} ownHeading />
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            <span dir="ltr">WO-{wo.number}</span>
            {wo.incident && (
              <>
                {" · "}
                <Link prefetch={false} href={`/${locale}/incidents/${wo.incident.id}`} className="hover:underline" data-testid="opened-from">
                  {fill(t.incidents.openedFrom, { n: `INC-${wo.incident.number}` })}
                </Link>
              </>
            )}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{locale === "ar" ? wo.titleAr : wo.titleEn}</h1>
        </div>
        <Link prefetch={false} href={`/${locale}/vehicles/${wo.vehicle.id}`}>
          <PlateNumber letters={wo.vehicle.plateLetters} number={wo.vehicle.plateNumber} />
        </Link>
        <StatusBadge tone={workOrderTone[wo.status]}>{t.woStatus[wo.status]}</StatusBadge>
      </header>

      {/* Lifecycle progress (D9) */}
      <ol className="mb-6 flex flex-wrap gap-2 text-xs">
        {STEPS.map((st, idx) => (
          <li
            key={st}
            className={cn(
              "rounded-full border px-3 py-1",
              idx < stepIndex && "border-success/40 bg-success/10 text-success",
              idx === stepIndex && "border-primary bg-primary text-primary-foreground",
              idx > stepIndex && "text-muted-foreground"
            )}
          >
            {t.woStatus[st]}
          </li>
        ))}
      </ol>

      {/* Check-in hands the vehicle's trips to dispatch: say how many, and link
          there so the maintenance → dispatch handoff doesn't get lost. */}
      {offRoad &&
        (wo.releasedTrips.total > 0 ? (
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-info/10 px-3 py-2 text-sm text-info">
            <p>
              {fill(tm.released, { n: formatNumber(wo.releasedTrips.total, locale) })}{" "}
              {wo.releasedTrips.waiting > 0 ? fill(tm.releasedWaiting, { n: formatNumber(wo.releasedTrips.waiting, locale) }) : tm.releasedDone}
            </p>
            <Link prefetch={false} href={`/${locale}/shipments?f=down`} className="ms-auto inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline">
              {tm.openDispatch}
              <ArrowLeft className="size-4 ltr:rotate-180" />
            </Link>
          </div>
        ) : (
          <p className="mb-6 rounded-lg bg-info/10 px-3 py-2 text-sm text-info">{tm.vehicleDown}</p>
        ))}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardContent>
            <dl className="divide-y text-sm">
              <Row label={tm.workshop}>{wo.workshop ? (locale === "ar" ? wo.workshop.nameAr : wo.workshop.nameEn) : "—"}</Row>
              {wo.owner && <Row label={mt.owner}>{locale === "ar" ? wo.owner.nameAr : wo.owner.nameEn}</Row>}
              <Row label={tm.created}>
                {formatDate(wo.createdAt, locale)} {formatTime(wo.createdAt, locale)}
              </Row>
              <Row label={tm.downtime}>{fill(tm.hours, { h: formatNumber(down, locale) })}</Row>
              {wo.costSar !== null && (
                <Row label={tm.cost}>
                  {formatNumber(wo.costSar, locale)} {t.fuel.sar}
                </Row>
              )}
              <WoPhase2Rows {...p2} Row={Row} />
            </dl>
          </CardContent>
        </Card>
        {wo.issues.length > 0 && (
          <Card className="lg:col-start-1" data-testid="wo-reports">
            <CardHeader>
              <CardTitle>{mt.wo.reports}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y border-t">
                {wo.issues.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {i.source === "inspection" ? (locale === "ar" ? i.descriptionAr : i.descriptionEn) ?? t.issueCategory[i.category] : t.issueCategory[i.category]}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {i.source !== "inspection" && (locale === "ar" ? i.descriptionAr : i.descriptionEn) && `${locale === "ar" ? i.descriptionAr : i.descriptionEn} · `}
                        {formatDate(i.createdAt, locale)} {formatTime(i.createdAt, locale)}
                      </span>
                    </span>
                    <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        {wo.alerts.length > 0 && (
          <Card className="lg:col-start-1">
            <CardHeader>
              <CardTitle>{tm.workshopAlerts}</CardTitle>
              <p className="text-xs text-muted-foreground">{tm.workshopAlertsHint}</p>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y">
                {wo.alerts.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{t.alertType[a.type]}</span>
                      <span className="block text-xs text-muted-foreground">
                        {describeAlert(a, t, locale).join(" · ")} · {formatDate(a.firedAt, locale)} {formatTime(a.firedAt, locale)}
                      </span>
                    </span>
                    <StatusBadge tone={severityTone[a.severity]}>{t.severity[a.severity]}</StatusBadge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        {wo.incidentId && (gate.canAct || wo.najmReportNo || wo.insurer || wo.claimNo) && (
          <Card className="lg:col-start-1" data-testid="wo-insurance">
            <CardHeader>
              <CardTitle>{mt.phase2.insurance}</CardTitle>
            </CardHeader>
            <CardContent>
              <WoInsurance {...p2} />
            </CardContent>
          </Card>
        )}
        {((gate.canAct && !["closed", "cancelled"].includes(wo.status)) || (wo.approval === "pending" && p2.canApprove)) && (
          <Card className="self-start lg:col-start-2 lg:row-span-5 lg:row-start-1">
            <CardHeader>
              <CardTitle>{t.incidents.actions}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {planning}
              {gate.canAct && !["closed", "cancelled"].includes(wo.status) && (
              <WorkOrderControls
                id={wo.id}
                status={wo.status}
                workshopId={wo.workshopId}
                costSar={wo.costSar}
                quote={{ parts: wo.quotePartsSar, labor: wo.quoteLaborSar }}
                mt={mt}
                workshops={wo.workshops
                  .filter((w) => w.branchId === wo.vehicle.branchId)
                  .map((w) => ({ id: w.id, name: locale === "ar" ? w.nameAr : w.nameEn, internal: w.internal }))}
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
              )}
            </CardContent>
          </Card>
        )}
        <Card className="lg:col-start-1" data-testid="wo-history">
          <CardHeader>
            <CardTitle>{mt.wo.history}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-4 border-s ps-5">
              {wo.history.map((h, idx) => (
                <li key={idx} className="relative text-sm">
                  <span className="absolute -start-[1.6rem] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" aria-hidden />
                  <span className="block font-medium">{historyText(h, mt, wo.workshops, locale)}</span>
                  {h.cost !== undefined && <span className="block text-xs">{fill(mt.wo.costLine, { cost: formatNumber(h.cost, locale) })}</span>}
                  {h.reason && <span className="block text-xs">{fill(mt.wo.reasonLine, { reason: h.reason })}</span>}
                  <span className="block text-xs text-muted-foreground">
                    {formatDate(h.at, locale)} {formatTime(h.at, locale)} · {fill(mt.wo.by, { name: h.actor ? (locale === "ar" ? h.actor.nameAr : h.actor.nameEn) : mt.wo.system })}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}
