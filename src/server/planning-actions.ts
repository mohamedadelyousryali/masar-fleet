"use server";

// Server actions for P6: preventive maintenance and settings.
// (Kept apart from actions.ts so this phase doesn't collide with others.)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { isServiceKey } from "@/db/queries/preventive";
import { DEFAULT_THRESHOLDS } from "@/domain/settings/thresholds";
import { requireUser } from "@/lib/session";
import { createServiceWorkOrder } from "./preventive";
import { saveThresholds } from "./settings";

const refresh = () => revalidatePath("/[lang]", "layout");

// "Create work order" on a due service: one click, then straight to the order.
export async function createServiceWorkOrderAction(vehicleId: string, serviceKey: string, locale: string) {
  const user = await requireUser();
  if (!isServiceKey(serviceKey)) throw new Error("Unknown service");
  const id = await createServiceWorkOrder(vehicleId, serviceKey, { userId: user.id });
  refresh();
  redirect(`/${hasLocale(locale) ? locale : "ar"}/maintenance/${id}`);
}

// Settings → Alert rules. Only the admin may change them (Features.md §0 roles).
export async function saveThresholdsAction(input: Record<string, number>) {
  const user = await requireUser();
  if (user.role !== "admin") return { ok: false as const, error: "forbidden" };
  const saved = await saveThresholds(input);
  refresh();
  return { ok: true as const, saved };
}

export async function resetThresholdsAction() {
  return saveThresholdsAction({ ...DEFAULT_THRESHOLDS });
}
