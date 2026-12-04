import Link from "next/link";
import { PageHeader } from "@/components/organisms/page-header";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { WoFiles } from "@/components/maintenance/wo-files";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/molecules/card";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Badge } from "@/components/atoms/badge";
import { severityTone, workOrderTone } from "@/components/fleet/status-tone";
import { describeAlert } from "@/components/incidents/describe";
import { WorkOrderControls } from "@/components/maintenance/work-order-controls";
import { toWorkshopOptions } from "@/components/maintenance/workshop-option";
import { rankWorkshops } from "@/domain/maintenance/workshop-suggest";
import { getWorkOrder } from "@/db/queries/ops";
import { historyText } from "@/components/maintenance/history-text";
import {
  canApproveLevel,
  downtimeHours,
  isOffRoad,
  quoteLevel,
} from "@/domain/maintenance/work-order";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { NoAccess } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { getThresholds } from "@/server/settings";
import {
  WoInsurance,
  WoPhase2Rows,
  WoPlanning,
  WoTimelineRows,
  WorkshopContact,
} from "@/components/maintenance/wo-phase2";
import { WoProgress, nextStepText } from "@/components/maintenance/wo-progress";
import { Alert } from "@/components/molecules/alert";

export default async function WorkOrderPage({
  params,
}: PageProps<"/[lang]/maintenance/[id]">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, wo, limits] = await Promise.all([
    getDictionary(),
    getLocale(),
    getWorkOrder(id),
    getThresholds(),
  ]);
  if (!wo) notFound();
  const tm = t.maintenance;
  const mt = getMaintenanceDictionary(locale);
  const down = downtimeHours(wo.startedAt, wo.closedAt, new Date(requestNow()));
  const offRoad = isOffRoad(wo.status);
  const now = requestNow();
  const p2 = {
    wo,
    canAct: gate.canAct,
    canApprove: canApproveLevel(gate.user.role, quoteLevel(wo, limits)),
    limits,
    mt,
    locale,
    now,
  };
  const planning = <WoPlanning {...p2} />;
  const canMove = gate.canAct && !["closed", "cancelled"].includes(wo.status);
  const hasActions = canMove || (wo.approval === "pending" && p2.canApprove);
  const next = nextStepText(wo, limits, mt, locale);

  return (
    <>
      <PageHeader
        title={`WO-${wo.number}`}
        parent={{ label: tm.title, href: `/${locale}/maintenance` }}
        ownHeading
      />
      <header className="mb-6 min-w-0">
        <p className="text-body text-tertiary">
          <span dir="ltr">WO-{wo.number}</span>
          {wo.incident && (
            <>
              {" · "}
              <Link
                prefetch={false}
                href={`/${locale}/incidents/${wo.incident.id}`}
                className="hover:underline"
                data-testid="opened-from"
              >
                {fill(t.incidents.openedFrom, {
                  n: `INC-${wo.incident.number}`,
                })}
              </Link>
            </>
          )}
        </p>
        {/* The plate sits with the title it belongs to. */}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-heading">
            {locale === "ar" ? wo.titleAr : wo.titleEn}
          </h1>
          <Link prefetch={false} href={`/${locale}/vehicles/${wo.vehicle.id}`}>
            <PlateNumber
              letters={wo.vehicle.plateLetters}
              number={wo.vehicle.plateNumber}
            />
          </Link>
          {/* The stepper shows the status; only a cancelled order needs saying. */}
          {wo.status === "cancelled" && (
            <Badge dot tone={workOrderTone[wo.status]}>
              {t.woStatus[wo.status]}
            </Badge>
          )}
        </div>
      </header>

      {/* Check-in hands the vehicle's trips to dispatch: say how many, and link
          there so the maintenance → dispatch handoff doesn't get lost. */}
      {offRoad &&
        (wo.releasedTrips.total > 0 ? (
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-info-solid/10 px-3 py-2 text-body text-info">
            <p>
              {fill(tm.released, {
                n: formatNumber(wo.releasedTrips.total, locale),
              })}{" "}
              {wo.releasedTrips.waiting > 0
                ? fill(tm.releasedWaiting, {
                    n: formatNumber(wo.releasedTrips.waiting, locale),
                  })
                : tm.releasedDone}
            </p>
            <Link
              prefetch={false}
              href={`/${locale}/shipments?f=down`}
              className="ms-auto inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
            >
              {tm.openDispatch}
              <ArrowLeft className="icon-size-md ltr:rotate-180" />
            </Link>
          </div>
        ) : (
          <Alert tone="info" className="mb-6">
            {tm.vehicleDown}
          </Alert>
        ))}

      {/* Two columns on a wide screen: the order's story on the start side,
          the next step pinned beside it. On a phone the next step comes right
          after the stepper (the start column is `contents` there). */}
      <div className="layout-split laptop:items-start">
        <div className="contents laptop:col-start-1 laptop:row-start-1 laptop:flex laptop:min-w-0 laptop:flex-col laptop:gap-6">
          <Card className="order-0">
            <CardContent>
              <WoProgress
                wo={wo}
                limits={limits}
                mt={mt}
                locale={locale}
                hideNext={hasActions}
              />
            </CardContent>
          </Card>
          <div className="order-2 flex min-w-0 flex-col gap-6">
            <Card>
              <CardContent>
                <dl className="divide-y text-body">
                  <Row label={tm.workshop}>
                    <WorkshopContact wo={wo} locale={locale} mt={mt} />
                  </Row>
                  {wo.owner && (
                    <Row label={mt.owner}>
                      {locale === "ar" ? wo.owner.nameAr : wo.owner.nameEn}
                    </Row>
                  )}
                  <Row label={tm.created}>
                    {formatDate(wo.createdAt, locale)}{" "}
                    {formatTime(wo.createdAt, locale)}
                  </Row>
                  <Row label={tm.downtime}>
                    {fill(tm.hours, { h: formatNumber(down, locale) })}
                  </Row>
                  {wo.costSar !== null && (
                    <Row label={tm.cost}>
                      {formatNumber(wo.costSar, locale)} {t.fuel.sar}
                    </Row>
                  )}
                  <WoPhase2Rows {...p2} Row={Row} />
                  <WoTimelineRows wo={wo} mt={mt} locale={locale} Row={Row} />
                </dl>
              </CardContent>
            </Card>
            {(gate.canAct || wo.note || wo.files.length > 0) && (
              <Card data-testid="wo-files-card">
                <CardHeader>
                  <CardTitle>{mt.wo.files}</CardTitle>
                </CardHeader>
                <CardContent>
                  <WoFiles workOrderId={wo.id} note={wo.note} files={wo.files} canAct={gate.canAct} mt={mt} />
                </CardContent>
              </Card>
            )}
            {wo.incidentId &&
              (gate.canAct || wo.najmReportNo || wo.insurer || wo.claimNo) && (
                <Card data-testid="wo-insurance">
                  <CardHeader>
                    <CardTitle>{mt.phase2.insurance}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <WoInsurance {...p2} />
                  </CardContent>
                </Card>
              )}
            {wo.issues.length > 0 && (
              <Card data-testid="wo-reports">
                <CardHeader>
                  <CardTitle>{mt.wo.reports}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ul className="divide-y border-t">
                    {wo.issues.map((i) => (
                      <li
                        key={i.id}
                        className="flex items-center gap-3 px-4 py-3 text-body"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">
                            {i.source === "inspection"
                              ? ((locale === "ar"
                                  ? i.descriptionAr
                                  : i.descriptionEn) ??
                                t.issueCategory[i.category])
                              : t.issueCategory[i.category]}
                          </span>
                          <span className="block text-caption text-tertiary">
                            {i.source !== "inspection" &&
                              (locale === "ar"
                                ? i.descriptionAr
                                : i.descriptionEn) &&
                              `${locale === "ar" ? i.descriptionAr : i.descriptionEn} · `}
                            {formatDate(i.createdAt, locale)}{" "}
                            {formatTime(i.createdAt, locale)}
                          </span>
                        </span>
                        <Badge dot tone={severityTone[i.severity]}>
                          {t.severity[i.severity]}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
            {wo.alerts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>{tm.workshopAlerts}</CardTitle>
                  <p className="text-caption text-tertiary">
                    {tm.workshopAlertsHint}
                  </p>
                </CardHeader>
                <CardContent className="p-0">
                  <ul className="divide-y">
                    {wo.alerts.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-center gap-3 px-4 py-3 text-body"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">
                            {t.alertType[a.type]}
                          </span>
                          <span className="block text-caption text-tertiary">
                            {describeAlert(a, t, locale).join(" · ")} ·{" "}
                            {formatDate(a.firedAt, locale)}{" "}
                            {formatTime(a.firedAt, locale)}
                          </span>
                        </span>
                        <Badge dot tone={severityTone[a.severity]}>
                          {t.severity[a.severity]}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
            <Card data-testid="wo-history">
              <CardHeader>
                <CardTitle>{mt.wo.history}</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="relative space-y-4 border-s ps-5">
                  {wo.history.map((h, idx) => (
                    <li key={idx} className="relative text-body">
                      <span
                        className="absolute -start-[1.6rem] top-1.5 size-2.5 rounded-full border-medium border-(--color-bg-surface) bg-brand-solid"
                        aria-hidden
                      />
                      <span className="block font-medium">
                        {historyText(h, mt, wo.workshops, locale)}
                      </span>
                      {h.cost !== undefined && (
                        <span className="block text-caption">
                          {fill(mt.wo.costLine, {
                            cost: formatNumber(h.cost, locale),
                          })}
                        </span>
                      )}
                      {h.reason && (
                        <span className="block text-caption">
                          {fill(mt.wo.reasonLine, { reason: h.reason })}
                        </span>
                      )}
                      <span className="block text-caption text-tertiary">
                        {formatDate(h.at, locale)} {formatTime(h.at, locale)} ·{" "}
                        {fill(mt.wo.by, {
                          name: h.actor
                            ? locale === "ar"
                              ? h.actor.nameAr
                              : h.actor.nameEn
                            : mt.wo.system,
                        })}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
        {hasActions && (
          <Card
            className="order-1 laptop:sticky laptop:top-0 laptop:col-start-2 laptop:row-start-1"
            data-testid="wo-actions"
          >
            <CardHeader>
              <CardTitle>{mt.flow.next}</CardTitle>
              {/* What has to happen next, right above the buttons that do it. */}
              {next && (
                <p className="text-body leading-relaxed" data-testid="wo-next">
                  {next}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              {planning}
              {canMove && (
                <WorkOrderControls
                  id={wo.id}
                  status={wo.status}
                  workshopId={wo.workshopId}
                  costSar={wo.costSar}
                  quote={{ parts: wo.quotePartsSar, labor: wo.quoteLaborSar }}
                  approval={wo.approval}
                  vehicleOdometerKm={wo.vehicle.odometerKm}
                  mt={mt}
                  workshops={toWorkshopOptions(
                    rankWorkshops(wo.workshops, wo.vehicle),
                    wo.vehicle.branchId,
                    locale,
                  )}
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
      </div>
    </>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-tertiary">{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}
