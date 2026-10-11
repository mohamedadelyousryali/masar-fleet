"use server";

// Settings → Workshops (docs/ux/maintenance-cycle.md, Setup): each company
// keeps its own list. Admin only, checked here whatever the browser sent.
// No delete: work orders keep pointing at their workshop.
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { inSaudiArabia } from "@/domain/settings/cities";
import { requireAccess } from "@/lib/auth/guard";
import { logChange } from "./audit";
import { newId } from "./incidents";

export type WorkshopInput = {
  nameAr: string;
  nameEn: string;
  branchId: string;
  internal: boolean;
  phone: string;
  whatsapp: string;
  address: string;
  lat: string;
  lng: string;
  brands: string;
  dealer: boolean;
};

export type WorkshopResult = { ok: true; id: string } | { ok: false; code: "name" | "branch" | "location" | "locationOutside" };

// Arabic-Indic digits and the Arabic comma are accepted as typed.
const westernDigits = (x: string) => x.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٫/g, ".");
const text = (x: string) => x.trim().replace(/\s+/g, " ") || null;

async function clean(input: WorkshopInput) {
  const nameAr = input.nameAr.trim().replace(/\s+/g, " ");
  const nameEn = input.nameEn.trim().replace(/\s+/g, " ");
  if (!nameAr || !nameEn) return { ok: false as const, code: "name" as const };
  const [branch] = await db.select({ id: s.branches.id }).from(s.branches).where(eq(s.branches.id, input.branchId));
  if (!branch) return { ok: false as const, code: "branch" as const };
  const latRaw = westernDigits(input.lat).trim();
  const lngRaw = westernDigits(input.lng).trim();
  let lat: number | null = null;
  let lng: number | null = null;
  // Both or neither.
  if (latRaw || lngRaw) {
    lat = Number(latRaw);
    lng = Number(lngRaw);
    if (!latRaw || !lngRaw || !Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false as const, code: "location" as const };
    if (!inSaudiArabia(lat, lng)) return { ok: false as const, code: "locationOutside" as const };
  }
  const brands = [...new Set(input.brands.split(/[,،]/).map((b) => b.trim().replace(/\s+/g, " ")).filter(Boolean))];
  return {
    ok: true as const,
    values: {
      nameAr,
      nameEn,
      branchId: branch.id,
      internal: !!input.internal,
      phone: text(westernDigits(input.phone)),
      whatsapp: text(westernDigits(input.whatsapp)),
      address: text(input.address),
      lat,
      lng,
      brands: brands.length ? brands : null,
      dealer: !!input.dealer,
    },
  };
}

const refresh = () => revalidatePath("/[lang]", "layout");

export async function addWorkshopAction(input: WorkshopInput): Promise<WorkshopResult> {
  const admin = await requireAccess("workspace");
  const c = await clean(input);
  if (!c.ok) return c;
  const id = newId("ws");
  await db.insert(s.workshops).values({ id, ...c.values });
  await logChange(admin.id, "workshop.added", id, { name: c.values.nameEn, branchId: c.values.branchId });
  refresh();
  return { ok: true, id };
}

export async function updateWorkshopAction(id: string, input: WorkshopInput): Promise<WorkshopResult> {
  const admin = await requireAccess("workspace");
  const [before] = await db.select().from(s.workshops).where(eq(s.workshops.id, id));
  if (!before) throw new Error("Workshop not found");
  const c = await clean(input);
  if (!c.ok) return c;
  await db.update(s.workshops).set(c.values).where(eq(s.workshops.id, id));
  await logChange(admin.id, "workshop.updated", id, { name: c.values.nameEn });
  refresh();
  return { ok: true, id };
}
