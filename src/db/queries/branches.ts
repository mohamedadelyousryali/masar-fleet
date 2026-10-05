import "server-only";
import { cache } from "react";
import { sql } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";

// Every branch, by name (the demo's Riyadh, Jeddah, Dammam and any the
// Admin added in Settings → Branches). Filters and forms read this, so a new
// branch shows up everywhere at once.
export const listBranches = cache(async () => db.select().from(s.branches).orderBy(s.branches.nameEn));

export const branchName = (b: Pick<s.Branch, "nameAr" | "nameEn">, locale: string) => (locale === "ar" ? b.nameAr : b.nameEn);

// For filters: [{ value: id, label: name }].
export async function branchOptions(locale: string) {
  return (await listBranches()).map((b) => ({ value: b.id, label: branchName(b, locale) }));
}

// Settings → Branches: what still lives in each branch. A branch with
// vehicles, drivers, users or waiting invites can't be deleted.
export async function branchUsage() {
  const count = async (table: typeof s.vehicles | typeof s.drivers | typeof s.users | typeof s.workshops) =>
    (await db
      .select({ branchId: table.branchId, n: sql<number>`count(*)::int` })
      .from(table)
      .groupBy(table.branchId)) as { branchId: string | null; n: number }[];
  const [vehicles, drivers, users, workshops, invites] = await Promise.all([
    count(s.vehicles),
    count(s.drivers),
    count(s.users),
    count(s.workshops),
    db
      .select({ branchId: s.invites.branchId, n: sql<number>`count(*)::int` })
      .from(s.invites)
      .where(sql`${s.invites.acceptedAt} is null`)
      .groupBy(s.invites.branchId),
  ]);
  const of = (rows: { branchId: string | null; n: number }[], id: string) => rows.find((r) => r.branchId === id)?.n ?? 0;
  return (id: string) => ({
    vehicles: of(vehicles, id),
    drivers: of(drivers, id),
    users: of(users, id),
    workshops: of(workshops, id),
    invites: of(invites, id),
  });
}
