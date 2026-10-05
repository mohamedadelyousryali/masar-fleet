"use server";

// Server actions for P6: preventive maintenance. (Settings and users have
// their own: settings-actions.ts, user-actions.ts.)
// (Kept apart from actions.ts so this phase doesn't collide with others.)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { isServiceKey } from "@/db/queries/preventive";
import { requireAccess } from "@/lib/auth/guard";
import { createServiceWorkOrder } from "./preventive";

const refresh = () => revalidatePath("/[lang]", "layout");

// "Create work order" on a due service: one click, then straight to the order.
export async function createServiceWorkOrderAction(vehicleId: string, serviceKey: string, locale: string) {
  const user = await requireAccess("maintenance");
  if (!isServiceKey(serviceKey)) throw new Error("Unknown service");
  const id = await createServiceWorkOrder(vehicleId, serviceKey, { userId: user.id });
  refresh();
  redirect(`/${hasLocale(locale) ? locale : "ar"}/maintenance/${id}`);
}
