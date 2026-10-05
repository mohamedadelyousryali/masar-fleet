"use server";

// Server actions for P6: preventive maintenance and settings.
// (Kept apart from actions.ts so this phase doesn't collide with others.)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { hasLocale } from "@/i18n/config";
import { isServiceKey } from "@/db/queries/preventive";
import { DEFAULT_THRESHOLDS } from "@/domain/settings/thresholds";
import { requireAccess } from "@/lib/auth/guard";
import { createServiceWorkOrder } from "./preventive";
import { saveThresholds } from "./settings";

const refresh = () => revalidatePath("/[lang]", "layout");

// "Create work order" on a due service: one click, then straight to the order.
export async function createServiceWorkOrderAction(vehicleId: string, serviceKey: string, locale: string) {
  const user = await requireAccess("maintenance");
  if (!isServiceKey(serviceKey)) throw new Error("Unknown service");
  const id = await createServiceWorkOrder(vehicleId, serviceKey, { userId: user.id });
  refresh();
  redirect(`/${hasLocale(locale) ? locale : "ar"}/maintenance/${id}`);
}

// Settings → Alert rules. Only the admin may change them (Features.md §0 roles).
export async function saveThresholdsAction(input: Record<string, number>) {
  await requireAccess("settings");
  const saved = await saveThresholds(input);
  refresh();
  return { ok: true as const, saved };
}

export async function resetThresholdsAction() {
  return saveThresholdsAction({ ...DEFAULT_THRESHOLDS });
}

// Settings → Users: deactivate or reactivate an account (workspace settings
// are Admin only). A deactivated user can't sign in and is signed out. Nobody
// can deactivate themselves, so a workspace always keeps its admin.
export async function setUserActiveAction(userId: string, active: boolean) {
  const admin = await requireAccess("settings");
  if (userId === admin.id) return { ok: false as const, error: "self" };
  await db.update(users).set({ active, failedSignIns: 0, lockedUntil: null }).where(eq(users.id, userId));
  refresh();
  return { ok: true as const };
}
