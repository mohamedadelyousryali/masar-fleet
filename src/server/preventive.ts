import "server-only";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listServiceSchedule, serviceWorkshop } from "@/db/queries/preventive";
import { bookingTime } from "@/domain/maintenance/planning";
import { serviceByKey, type ServiceKey } from "@/domain/maintenance/preventive";
import { createWorkOrder } from "./operations";

type Actor = { userId?: string; driverId?: string };

// The supervisor accepted (or changed) the suggested day → a work order
// booked at the branch's own workshop on that day; the driver is told where
// and when. Its title is the service title, which is what marks the service
// as done once it's completed.
export async function createServiceWorkOrder(vehicleId: string, key: ServiceKey, day: string | null, actor: Actor) {
  const template = serviceByKey(key);
  if (!template) throw new Error("Unknown service");
  const [row] = await listServiceSchedule(new Date(), { vehicleId }).then((rows) => rows.filter((r) => r.service.key === key));
  if (!row) throw new Error("Vehicle not found");
  if (row.openWorkOrder) return row.openWorkOrder.id; // already booked: don't book twice

  const workshop = serviceWorkshop(await db.select().from(s.workshops), row.vehicle.branchId);
  return createWorkOrder({
    vehicleId,
    titleAr: template.titleAr,
    titleEn: template.titleEn,
    workshopId: workshop?.id ?? null,
    form: { kind: "preventive", serviceKeys: [key], scheduledAt: day ? bookingTime(day) : null },
    actor,
  });
}
