import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listServiceSchedule } from "@/db/queries/preventive";
import { serviceByKey, type ServiceKey } from "@/domain/maintenance/preventive";
import { createWorkOrder } from "./operations";

type Actor = { userId?: string; driverId?: string };

// One click on a due service → a normal work order (the P3 flow: assigned
// to the branch's own workshop, driver told where to go). Its title is the
// service title, which is what marks the service as done once it's completed.
export async function createServiceWorkOrder(vehicleId: string, key: ServiceKey, actor: Actor) {
  const template = serviceByKey(key);
  if (!template) throw new Error("Unknown service");
  const [row] = await listServiceSchedule(new Date(), { vehicleId }).then((rows) => rows.filter((r) => r.service.key === key));
  if (!row) throw new Error("Vehicle not found");
  if (row.openWorkOrder) return row.openWorkOrder.id; // already booked: don't book twice

  const workshops = await db.select().from(s.workshops).where(eq(s.workshops.branchId, row.vehicle.branchId));
  const workshop = workshops.find((w) => w.internal) ?? workshops[0] ?? null;
  return createWorkOrder({
    vehicleId,
    titleAr: template.titleAr,
    titleEn: template.titleEn,
    workshopId: workshop?.id ?? null,
    form: { kind: "preventive", serviceKeys: [key] },
    actor,
  });
}
