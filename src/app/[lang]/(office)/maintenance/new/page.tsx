import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, notInArray } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { NewWorkOrderForm } from "@/components/maintenance/new-work-order-form";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getIncident, listWorkshops } from "@/db/queries/ops";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { workOrderTitle } from "@/domain/incident/next-step";
import en from "@/i18n/dictionaries/en.json";
import ar from "@/i18n/dictionaries/ar.json";
import { inputClass } from "@/components/settings/field";

// New work order (docs/ux/maintenance.md, Flow 4): pick the vehicle if it
// didn't come with one, warn when one is already open, then title + workshop.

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

  if (!vehicleId) {
    const vehicles = await db
      .select({ id: s.vehicles.id, plateLetters: s.vehicles.plateLetters, plateNumber: s.vehicles.plateNumber, make: s.vehicles.make, model: s.vehicles.model })
      .from(s.vehicles)
      .orderBy(asc(s.vehicles.plateNumber));
    return (
      <>
        <PageHeader title={tm.newTitle} description={mt.newWo.pickVehicleHint} />
        <form method="get" className="flex max-w-lg flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{mt.newWo.pickVehicle}</span>
            <select name="vehicle" required defaultValue="" className={inputClass} data-testid="pick-vehicle">
              <option value="" disabled>
                {mt.newWo.choose}
              </option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} {v.plateLetters} · {v.make} {v.model}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" className="self-start" data-testid="pick-next">
            {mt.newWo.next}
          </Button>
        </form>
      </>
    );
  }

  const [[vehicle], incident, [issue], [openWo]] = await Promise.all([
    db.select().from(s.vehicles).where(eq(s.vehicles.id, vehicleId)),
    incidentId ? getIncident(incidentId) : Promise.resolve(null),
    issueId ? db.select().from(s.issues).where(and(eq(s.issues.id, issueId), eq(s.issues.vehicleId, vehicleId))) : Promise.resolve([]),
    db
      .select({ id: s.workOrders.id, number: s.workOrders.number })
      .from(s.workOrders)
      .where(and(eq(s.workOrders.vehicleId, vehicleId), notInArray(s.workOrders.status, ["closed", "cancelled"])))
      .orderBy(desc(s.workOrders.createdAt))
      .limit(1),
  ]);
  if (!vehicle) notFound();
  const workshops = await listWorkshops(vehicle.branchId);

  // Pre-fill the title from what the report or incident already knows (the
  // incident one is the title the one-click hand-off on the incident page uses).
  const title = issue
    ? {
        ar: issue.source === "inspection" && issue.descriptionAr ? issue.descriptionAr : ar.issueCategory[issue.category],
        en: issue.source === "inspection" && issue.descriptionEn ? issue.descriptionEn : en.issueCategory[issue.category],
      }
    : workOrderTitle(incident?.alerts ?? [], { ar: ar.issueCategory, en: en.issueCategory });

  return (
    <>
      <PageHeader
        title={tm.newTitle}
        description={
          incident
            ? fill(tm.fromIncident, { n: `INC-${incident.incident.number}` })
            : issue
              ? fill(mt.newWo.fromReport, { what: locale === "ar" ? title.ar : title.en })
              : undefined
        }
      />
      {openWo && (
        <div className="mb-6 flex max-w-lg flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-status-warn/10 px-3 py-2 text-sm" data-testid="already-open">
          <p className="flex-1">
            <span className="font-medium">{fill(mt.newWo.alreadyOpen, { n: String(openWo.number) })}</span>{" "}
            <span className="text-muted-foreground">{mt.newWo.secondOk}</span>
          </p>
          <Link href={`/${locale}/maintenance/${openWo.id}`} className="font-medium text-primary hover:underline">
            {mt.newWo.openIt} →
          </Link>
        </div>
      )}
      <div className="mb-6 flex items-center gap-3">
        <PlateNumber letters={vehicle.plateLetters} number={vehicle.plateNumber} />
        <span className="text-sm">
          {vehicle.make} {vehicle.model}
        </span>
      </div>
      <NewWorkOrderForm
        vehicleId={vehicle.id}
        incidentId={incidentId}
        issueIds={issue ? [issue.id] : []}
        defaultTitle={title}
        workshops={workshops.map((w) => ({ id: w.id, name: locale === "ar" ? w.nameAr : w.nameEn, internal: w.internal }))}
        locale={locale}
        labels={{ titleLabel: tm.titleLabel, workshop: mt.newWo.workshopOptional, noWorkshop: mt.newWo.noWorkshop, create: tm.create, internal: tm.internal, external: tm.external }}
      />
    </>
  );
}
