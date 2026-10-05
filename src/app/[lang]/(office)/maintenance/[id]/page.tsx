import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { describeAlert } from "@/components/incidents/describe";
import { WorkOrderControls } from "@/components/maintenance/work-order-controls";
import { getWorkOrder } from "@/db/queries/ops";
import { downtimeHours } from "@/domain/maintenance/work-order";
import type { WorkOrderStatus } from "@/db/schema";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const STEPS: WorkOrderStatus[] = ["open", "assigned", "in_progress", "completed", "closed"];

export default async function WorkOrderPage({ params }: PageProps<"/[lang]/maintenance/[id]">) {
  const gate = await pageAccess("maintenance", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, wo] = await Promise.all([getDictionary(), getLocale(), getWorkOrder(id)]);
  if (!wo) notFound();
  const tm = t.maintenance;
  const stepIndex = STEPS.indexOf(wo.status === "waiting_parts" ? "in_progress" : wo.status);
  const down = downtimeHours(wo.startedAt, wo.closedAt, new Date(requestNow()));
  const offRoad = ["in_progress", "waiting_parts", "completed"].includes(wo.status);

  return (
    <>
      <Link href={`/${locale}/maintenance`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {tm.back}
      </Link>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            <span dir="ltr">WO-{wo.number}</span>
            {wo.incident && (
              <>
                {" · "}
                <Link href={`/${locale}/incidents/${wo.incident.id}`} className="hover:underline" data-testid="opened-from">
                  {fill(t.incidents.openedFrom, { n: `INC-${wo.incident.number}` })}
                </Link>
              </>
            )}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{locale === "ar" ? wo.titleAr : wo.titleEn}</h1>
        </div>
        <Link href={`/${locale}/vehicles/${wo.vehicle.id}`}>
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
              idx < stepIndex && "border-status-ok/40 bg-status-ok/10 text-status-ok",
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
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-status-info/10 px-3 py-2 text-sm text-status-info">
            <p>
              {fill(tm.released, { n: formatNumber(wo.releasedTrips.total, locale) })}{" "}
              {wo.releasedTrips.waiting > 0 ? fill(tm.releasedWaiting, { n: formatNumber(wo.releasedTrips.waiting, locale) }) : tm.releasedDone}
            </p>
            <Link href={`/${locale}/shipments?f=needs&why=vehicle_down`} className="ms-auto inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline">
              {tm.openDispatch}
              <ArrowLeft className="size-4 ltr:rotate-180" />
            </Link>
          </div>
        ) : (
          <p className="mb-6 rounded-lg bg-status-info/10 px-3 py-2 text-sm text-status-info">{tm.vehicleDown}</p>
        ))}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardContent>
            <dl className="divide-y text-sm">
              <Row label={tm.workshop}>{wo.workshop ? (locale === "ar" ? wo.workshop.nameAr : wo.workshop.nameEn) : "—"}</Row>
              <Row label={tm.created}>
                {formatDate(wo.createdAt, locale)} {formatTime(wo.createdAt, locale)}
              </Row>
              <Row label={tm.downtime}>{fill(tm.hours, { h: formatNumber(down, locale) })}</Row>
              {wo.costSar !== null && (
                <Row label={tm.cost}>
                  {formatNumber(wo.costSar, locale)} {t.fuel.sar}
                </Row>
              )}
            </dl>
          </CardContent>
        </Card>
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
        {gate.canAct && !["closed", "cancelled"].includes(wo.status) && (
          <Card className="self-start">
            <CardHeader>
              <CardTitle>{t.incidents.actions}</CardTitle>
            </CardHeader>
            <CardContent>
              <WorkOrderControls
                id={wo.id}
                status={wo.status}
                workshopId={wo.workshopId}
                workshops={wo.workshops
                  .filter((w) => w.branchId === wo.vehicle.branchId)
                  .map((w) => ({ id: w.id, name: locale === "ar" ? w.nameAr : w.nameEn, internal: w.internal }))}
                labels={{
                  chooseWorkshop: tm.chooseWorkshop,
                  assign: tm.assign,
                  checkIn: tm.checkIn,
                  waitingParts: tm.waitingParts,
                  partsArrived: tm.partsArrived,
                  complete: tm.complete,
                  closeWo: tm.closeWo,
                  cancel: tm.cancel,
                  reopen: tm.reopen,
                  cost: tm.cost,
                  internal: tm.internal,
                  external: tm.external,
                }}
              />
            </CardContent>
          </Card>
        )}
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
