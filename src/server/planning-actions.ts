"use server";

// Server actions for P6: preventive maintenance. (Settings and users have
// their own: settings-actions.ts, user-actions.ts.)
// (Kept apart from actions.ts so this phase doesn't collide with others.)
import { revalidatePath } from "next/cache";
import { isServiceKey } from "@/db/queries/preventive";
import { requireAccess } from "@/lib/auth/guard";
import { createServiceWorkOrder } from "./preventive";
import { riyadhDay } from "@/domain/maintenance/planning";

const refresh = () => revalidatePath("/[lang]", "layout");

// "Book" on a due service: the suggested day (or the one picked) becomes a
// work order booked at the branch workshop. The list stays open so the
// next one can be booked.
export async function createServiceWorkOrderAction(vehicleId: string, serviceKey: string, day: string) {
  const user = await requireAccess("maintenance");
  if (!isServiceKey(serviceKey)) return { ok: false as const, code: "not_allowed" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < riyadhDay(new Date())) return { ok: false as const, code: "bad_day" };
  const id = await createServiceWorkOrder(vehicleId, serviceKey, day, { userId: user.id });
  refresh();
  return { ok: true as const, id };
}
