"use server";

// Settings (docs/ux/users-and-settings.md). Account: everyone, for their own
// account only. Workspace (alert rules, branches): Admin only, checked here
// against the permissions table whatever the browser sent.
import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { branchUsage } from "@/db/queries/branches";
import { inSaudiArabia, isCity } from "@/domain/settings/cities";
import { DEFAULT_THRESHOLDS, cleanThresholds, outOfRange, type Thresholds } from "@/domain/settings/thresholds";
import { MIN_PASSWORD, looksLikeEmail, normalEmail } from "@/domain/users/rules";
import { requireAccess } from "@/lib/auth/guard";
import { hashSecret, verifySecret } from "@/lib/auth/secret";
import { requireUser } from "@/lib/session";
import { logChange } from "./audit";
import { newId } from "./incidents";
import { getThresholds, previewThresholds, saveThresholds } from "./settings";

const refresh = () => revalidatePath("/[lang]", "layout");

// ---------- Account ----------

// "05x xxx xxxx", "+966 5x…", Arabic-Indic digits → "+9665xxxxxxxx".
function saudiMobile(raw: string) {
  const digits = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");
  const local = digits.replace(/^(00966|966|0)/, "");
  return /^5\d{8}$/.test(local) ? `+966${local}` : null;
}

export async function updateProfileAction(input: { nameAr: string; nameEn: string; email: string; phone: string }) {
  const me = await requireUser();
  const nameAr = input.nameAr.trim();
  const nameEn = input.nameEn.trim();
  const email = normalEmail(input.email);
  if (!nameAr || !nameEn) return { ok: false as const, code: "name" as const };
  if (!looksLikeEmail(email)) return { ok: false as const, code: "email" as const };
  const phone = input.phone.trim() ? saudiMobile(input.phone) : null;
  if (input.phone.trim() && !phone) return { ok: false as const, code: "phone" as const };
  const [taken] = await db.select({ id: s.users.id }).from(s.users).where(and(eq(s.users.email, email), ne(s.users.id, me.id)));
  if (taken) return { ok: false as const, code: "emailTaken" as const };
  await db.update(s.users).set({ nameAr, nameEn, email, phone }).where(eq(s.users.id, me.id));
  await logChange(me.id, "profile.updated", me.id, { emailChanged: email !== me.email });
  refresh();
  return { ok: true as const, phone };
}

export async function updateNotificationsAction(input: { push: boolean; inApp: boolean }) {
  const me = await requireUser();
  await db.update(s.users).set({ notifyPush: !!input.push, notifyInApp: !!input.inApp }).where(eq(s.users.id, me.id));
  refresh();
  return { ok: true as const };
}

export async function changePasswordAction(input: { current: string; next: string; confirm: string }) {
  const me = await requireUser();
  if (!(await verifySecret(input.current, me.passwordHash))) return { ok: false as const, code: "wrong" as const };
  if (input.next.length < MIN_PASSWORD) return { ok: false as const, code: "short" as const };
  if (input.next !== input.confirm) return { ok: false as const, code: "mismatch" as const };
  await db.update(s.users).set({ passwordHash: await hashSecret(input.next) }).where(eq(s.users.id, me.id));
  await logChange(me.id, "password.changed", me.id);
  return { ok: true as const };
}

// ---------- Workspace → Alert rules ----------

type RangeError = { ok: false; code: "range"; keys: (keyof Thresholds)[] };

// How many alerts the proposed values would have raised, next to the current ones.
export async function previewThresholdsAction(input: Record<string, number>) {
  await requireAccess("workspace");
  const bad = outOfRange(input);
  if (bad.length) return { ok: false, code: "range", keys: bad } satisfies RangeError;
  const current = await getThresholds();
  return { ok: true as const, preview: await previewThresholds(current, cleanThresholds(input)) };
}

// Out of range → nothing is saved and the form keeps what was typed.
// Applies to new alerts from the engine's next run.
export async function saveThresholdsAction(input: Record<string, number>) {
  const admin = await requireAccess("workspace");
  const bad = outOfRange(input);
  if (bad.length) return { ok: false, code: "range", keys: bad } satisfies RangeError;
  const before = await getThresholds();
  const saved = await saveThresholds(input);
  await logChange(admin.id, "alert_rules.saved", null, { from: before, to: saved });
  refresh();
  return { ok: true as const, saved };
}

export async function resetThresholdsAction() {
  return saveThresholdsAction({ ...DEFAULT_THRESHOLDS });
}

// ---------- Workspace → Branches ----------

export type BranchResult =
  | { ok: true; name: string }
  | { ok: false; code: "name" | "nameTaken" | "city" | "depot" | "depotOutside" | "inUse" };

export async function addBranchAction(input: { name: string; city: string; lat: number | null; lng: number | null; workshop: string }): Promise<BranchResult> {
  const admin = await requireAccess("workspace");
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, code: "name" };
  if (!isCity(input.city)) return { ok: false, code: "city" };
  if (input.lat === null || input.lng === null) return { ok: false, code: "depot" };
  if (!inSaudiArabia(input.lat, input.lng)) return { ok: false, code: "depotOutside" };
  // Unique in either language, whatever the letter case.
  const key = name.toLowerCase();
  const [taken] = await db
    .select({ id: s.branches.id })
    .from(s.branches)
    .where(sql`lower(${s.branches.nameEn}) = ${key} or lower(${s.branches.nameAr}) = ${key}`);
  if (taken) return { ok: false, code: "nameTaken" };

  const id = newId("br");
  // One name, shown in both languages (the Admin types it the way the team says it).
  await db.insert(s.branches).values({ id, nameAr: name, nameEn: name, city: input.city, lat: input.lat, lng: input.lng });
  const workshop = input.workshop.trim();
  if (workshop) await db.insert(s.workshops).values({ id: newId("ws"), branchId: id, nameAr: workshop, nameEn: workshop, internal: true });
  await logChange(admin.id, "branch.added", id, { name, city: input.city, lat: input.lat, lng: input.lng, workshop: workshop || null });
  refresh();
  return { ok: true, name };
}

// Only an empty branch: no vehicles, drivers, users, waiting invites, trips,
// and no workshop with work orders. Its unused workshops go with it.
export async function deleteBranchAction(branchId: string): Promise<BranchResult> {
  const admin = await requireAccess("workspace");
  const [branch] = await db.select().from(s.branches).where(eq(s.branches.id, branchId));
  if (!branch) throw new Error("Branch not found");
  const use = (await branchUsage())(branchId);
  const n = sql<number>`count(*)::int`;
  const [[trips], [repairs]] = await Promise.all([
    db.select({ n }).from(s.trips).where(eq(s.trips.branchId, branchId)),
    db
      .select({ n })
      .from(s.workOrders)
      .innerJoin(s.workshops, eq(s.workOrders.workshopId, s.workshops.id))
      .where(eq(s.workshops.branchId, branchId)),
  ]);
  if (use.vehicles || use.drivers || use.users || use.invites || trips.n || repairs.n) return { ok: false, code: "inUse" };
  await db.delete(s.workshops).where(eq(s.workshops.branchId, branchId));
  await db.delete(s.branches).where(eq(s.branches.id, branchId));
  await logChange(admin.id, "branch.deleted", branchId, { name: branch.nameEn });
  refresh();
  return { ok: true, name: branch.nameEn };
}
