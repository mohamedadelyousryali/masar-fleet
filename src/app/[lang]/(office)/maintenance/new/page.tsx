import { and, asc, eq, ne, notInArray } from "drizzle-orm";
import { PageHeader } from "@/components/fleet/page-header";
import { NewWorkOrderForm, type FormVehicle } from "@/components/maintenance/new-work-order-form";
import { dueText } from "@/components/maintenance/service-due-list";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getIncident } from "@/db/queries/ops";
import { listServiceSchedule } from "@/db/queries/preventive";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { workOrderPrefill } from "@/domain/incident/next-step";
import { SYSTEM_OF_CATEGORY } from "@/domain/maintenance/faults";
import { rankWorkshops } from "@/domain/maintenance/workshop-suggest";
import { toWorkshopOptions } from "@/components/maintenance/workshop-option";

// New work order (docs/ux/maintenance.md, Flow 4): vehicle, then Fault or
// Scheduled service, then only picks. A report or incident fills it in.
export default async function NewWorkOrder({ searchParams }: PageProps<"/[lang]/maintenance/new">) {
  const gate = await pageAccess("maintenance", await getLocale());
  // Opening a work order is acting, not viewing (Finance only sees costs).
  if (!gate?.canAct) return <NoAccess />;
  const sp = await searchParams;
  const vehicleId = typeof sp.vehicle === "string" ? sp.vehicle : "";
  const incidentId = typeof sp.incident === "string" ? sp.incident : null;
  const issueId = typeof sp.issue === "string" ? sp.issue : null;
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const tm = t.maintenance;
  const mt = getMaintenanceDictionary(locale);
  const tp = getInsightsDictionary(locale).pm;

  const [vehicles, workshops, open, schedule, incident, [issue]] = await Promise.all([
    db.select().from(s.vehicles).where(ne(s.vehicles.status, "retired")).orderBy(asc(s.vehicles.plateNumber)),
    db.select().from(s.workshops),
    db
      .select({ id: s.workOrders.id, number: s.workOrders.number, vehicleId: s.workOrders.vehicleId, createdAt: s.workOrders.createdAt })
      .from(s.workOrders)
      .where(notInArray(s.workOrders.status, ["closed", "cancelled"])),
    listServiceSchedule(new Date()),
    incidentId ? getIncident(incidentId) : Promise.resolve(null),
    issueId && vehicleId ? db.select().from(s.issues).where(and(eq(s.issues.id, issueId), eq(s.issues.vehicleId, vehicleId))) : Promise.resolve([]),
  ]);

  const list: FormVehicle[] = vehicles.map((v) => ({
    id: v.id,
    plateLetters: v.plateLetters,
    plateNumber: v.plateNumber,
    model: `${v.make} ${v.model}`,
    // The newest one still open: shown as a warning, a second is still allowed.
    openWo: open.filter((w) => w.vehicleId === v.id).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.number ?? null,
    // Dealer for the make first, then the vehicle's branch, then the rest.
    workshops: toWorkshopOptions(rankWorkshops(workshops, v), v.branchId, locale),
    services: schedule
      .filter((r) => r.vehicle.id === v.id)
      .map((r) => ({ key: r.service.key, state: r.status.state, due: dueText(r, tp, locale), booked: r.openWorkOrder?.number ?? null })),
  }));

  // Start from what the report or incident already says.
  const from = issue
    ? { category: issue.category, canContinue: issue.canContinue, note: locale === "ar" ? issue.descriptionAr : issue.descriptionEn }
    : incident
      ? (() => {
          const p = workOrderPrefill(incident.alerts);
          return { category: p.category, canContinue: p.canContinue, note: p.faultCode?.[locale] ?? null };
        })()
      : null;

  return (
    <>
      <PageHeader title={tm.newTitle} parent={{ label: tm.title, href: `/${locale}/maintenance` }} />
      <NewWorkOrderForm
        vehicles={list}
        initial={{
          vehicleId: list.some((v) => v.id === vehicleId) ? vehicleId : "",
          system: from?.category ? (SYSTEM_OF_CATEGORY[from.category] ?? null) : null,
          canContinue: from?.canContinue ?? null,
          note: from?.note ?? "",
        }}
        // From a report or incident the vehicle is already decided.
        lockVehicle={!!(issue || incident) && !!vehicleId}
        incidentId={incidentId}
        issueIds={issue ? [issue.id] : []}
        locale={locale}
        mt={mt.newWo}
        tw={mt.workshops}
        serviceNames={tp.services}
        labels={{ create: tm.create, internal: tm.internal, external: tm.external }}
      />
    </>
  );
}
