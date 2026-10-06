import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, severityTone, workOrderTone } from "@/components/fleet/status-badge";
import { describeAlert } from "@/components/incidents/describe";
import { WorkOrderControls } from "@/components/maintenance/work-order-controls";
import { getWorkOrder, type WorkOrderHistoryItem } from "@/db/queries/ops";
import { downtimeHours } from "@/domain/maintenance/work-order";
import type { WorkOrderStatus } from "@/db/schema";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary, type MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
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
  const mt = getMaintenanceDictionary(locale);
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
            <Link href={`/${locale}/shipments?f=down`} className="ms-auto inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline">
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
        {gate.canAct && !["closed", "cancelled"].includes(wo.status) && (
          <Card className="self-start lg:col-start-2 lg:row-span-4 lg:row-start-1">
            <CardHeader>
              <CardTitle>{t.incidents.actions}</CardTitle>
            </CardHeader>
            <CardContent>
              <WorkOrderControls
                id={wo.id}
                status={wo.status}
                workshopId={wo.workshopId}
                costSar={wo.costSar}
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

function historyText(
  h: WorkOrderHistoryItem,
  mt: MaintenanceDictionary,
  workshops: { id: string; nameAr: string; nameEn: string }[],
  locale: string
) {
  if (h.kind === "created") return mt.wo.created;
  if (h.kind === "issue_added") return mt.wo.issueAdded;
  if (!h.to) return "";
  if (h.to === "in_progress" && h.from === "waiting_parts") return mt.wo.partsArrived;
  if (h.to === "in_progress" && h.from === "completed") return mt.wo.reopened;
  if (h.to === "assigned") {
    const w = workshops.find((x) => x.id === h.workshopId);
    return fill(mt.wo.to.assigned, { workshop: w ? (locale === "ar" ? w.nameAr : w.nameEn) : "—" });
  }
  return mt.wo.to[h.to];
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}
