import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { NewWorkOrderForm } from "@/components/maintenance/new-work-order-form";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getIncident, listWorkshops } from "@/db/queries/ops";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { workOrderTitle } from "@/domain/incident/next-step";
import en from "@/i18n/dictionaries/en.json";
import ar from "@/i18n/dictionaries/ar.json";

export default async function NewWorkOrder({ searchParams }: PageProps<"/[lang]/maintenance/new">) {
  const gate = await pageAccess("maintenance", await getLocale());
  // Opening a work order is acting, not viewing (Finance only sees costs).
  if (!gate?.canAct) return <NoAccess />;
  const sp = await searchParams;
  const vehicleId = typeof sp.vehicle === "string" ? sp.vehicle : "";
  const incidentId = typeof sp.incident === "string" ? sp.incident : null;
  const [t, locale, [vehicle], incident] = await Promise.all([
    getDictionary(),
    getLocale(),
    db.select().from(s.vehicles).where(eq(s.vehicles.id, vehicleId)),
    incidentId ? getIncident(incidentId) : Promise.resolve(null),
  ]);
  if (!vehicle) notFound();
  const workshops = await listWorkshops(vehicle.branchId);
  const tm = t.maintenance;

  // Pre-fill the title from what the incident already knows (the same title
  // the one-click hand-off on the incident page uses).
  const title = workOrderTitle(incident?.alerts ?? [], { ar: ar.issueCategory, en: en.issueCategory });

  return (
    <>
      <PageHeader
        title={tm.newTitle}
        description={incident ? fill(tm.fromIncident, { n: `INC-${incident.incident.number}` }) : undefined}
      />
      <div className="mb-6 flex items-center gap-3">
        <PlateNumber letters={vehicle.plateLetters} number={vehicle.plateNumber} />
        <span className="text-sm">
          {vehicle.make} {vehicle.model}
        </span>
      </div>
      <NewWorkOrderForm
        vehicleId={vehicle.id}
        incidentId={incidentId}
        defaultTitle={title}
        workshops={workshops.map((w) => ({ id: w.id, name: locale === "ar" ? w.nameAr : w.nameEn, internal: w.internal }))}
        locale={locale}
        labels={{ titleLabel: tm.titleLabel, workshop: tm.workshop, create: tm.create, internal: tm.internal, external: tm.external }}
      />
    </>
  );
}
