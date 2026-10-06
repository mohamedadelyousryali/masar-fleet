import "server-only";
import { and, desc, eq, ne, or } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";

export type SavedReportRow = s.SavedReport & { ownerAr: string; ownerEn: string };

const cols = {
  id: s.savedReports.id,
  userId: s.savedReports.userId,
  name: s.savedReports.name,
  config: s.savedReports.config,
  shared: s.savedReports.shared,
  createdAt: s.savedReports.createdAt,
  updatedAt: s.savedReports.updatedAt,
  ownerAr: s.users.nameAr,
  ownerEn: s.users.nameEn,
};

// The Saved tab: my reports, and the ones others shared.
export async function listSavedReports(userId: string) {
  const rows = await db
    .select(cols)
    .from(s.savedReports)
    .innerJoin(s.users, eq(s.users.id, s.savedReports.userId))
    .where(or(eq(s.savedReports.userId, userId), and(ne(s.savedReports.userId, userId), eq(s.savedReports.shared, true))))
    .orderBy(desc(s.savedReports.updatedAt));
  return { mine: rows.filter((r) => r.userId === userId), shared: rows.filter((r) => r.userId !== userId) };
}

// One report, if this user may open it (theirs, or shared).
export async function getSavedReport(id: string, userId: string): Promise<SavedReportRow | null> {
  const [r] = await db.select(cols).from(s.savedReports).innerJoin(s.users, eq(s.users.id, s.savedReports.userId)).where(eq(s.savedReports.id, id));
  return r && (r.userId === userId || r.shared) ? r : null;
}
