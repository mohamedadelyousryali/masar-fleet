"use server";

// Saved reports (docs/ux/reports.md, Flow 4). Anyone who sees Reports can
// save; only the owner changes a report, the owner or an Admin deletes it.
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { configToParams, parseConfig } from "@/domain/reports/builder";
import { requireAccess } from "@/lib/auth/guard";
import { newId } from "./incidents";

const refresh = () => revalidatePath("/[lang]/reports", "layout");

// Keep only what the builder reads, cleaned, so a saved report never stores junk.
function cleanConfig(query: string) {
  const sp = new URLSearchParams(query);
  const raw: Record<string, string | string[]> = {};
  for (const k of new Set(sp.keys())) raw[k] = sp.getAll(k).length > 1 ? sp.getAll(k) : sp.get(k)!;
  const p = configToParams(parseConfig(raw));
  for (const k of ["range", "from", "to", "branch"]) if (sp.get(k)) p.set(k, sp.get(k)!);
  return p.toString();
}

async function own(id: string, allowAdmin = false) {
  const me = await requireAccess("reports", "view");
  const [r] = await db.select().from(s.savedReports).where(eq(s.savedReports.id, id));
  if (!r) return { ok: false as const, code: "not_found" as const };
  if (r.userId !== me.id && !(allowAdmin && me.role === "admin")) return { ok: false as const, code: "not_owner" as const };
  return { ok: true as const, r };
}

export async function saveReportAction(input: { name: string; query: string; shared: boolean }) {
  const me = await requireAccess("reports", "view");
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false as const, code: "name" as const };
  const now = new Date();
  const id = newId("rep");
  await db.insert(s.savedReports).values({ id, userId: me.id, name, config: cleanConfig(input.query), shared: input.shared, createdAt: now, updatedAt: now });
  refresh();
  return { ok: true as const, id };
}

export async function updateReportAction(input: { id: string; query: string }) {
  const g = await own(input.id);
  if (!g.ok) return g;
  await db.update(s.savedReports).set({ config: cleanConfig(input.query), updatedAt: new Date() }).where(eq(s.savedReports.id, input.id));
  refresh();
  return { ok: true as const, id: input.id };
}

export async function renameReportAction(input: { id: string; name: string }) {
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false as const, code: "name" as const };
  const g = await own(input.id);
  if (!g.ok) return g;
  await db.update(s.savedReports).set({ name, updatedAt: new Date() }).where(eq(s.savedReports.id, input.id));
  refresh();
  return { ok: true as const };
}

export async function shareReportAction(input: { id: string; shared: boolean }) {
  const g = await own(input.id);
  if (!g.ok) return g;
  await db.update(s.savedReports).set({ shared: input.shared, updatedAt: new Date() }).where(eq(s.savedReports.id, input.id));
  refresh();
  return { ok: true as const };
}

export async function deleteReportAction(input: { id: string }) {
  const g = await own(input.id, true);
  if (!g.ok) return g;
  await db.delete(s.savedReports).where(eq(s.savedReports.id, input.id));
  refresh();
  return { ok: true as const };
}
