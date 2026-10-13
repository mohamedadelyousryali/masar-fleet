import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { accessTo, canSeeDocument } from "@/lib/auth/permissions";
import { newId } from "./incidents";
import { fileTypeOk, MAX_FILE_BYTES } from "./wo-files";

export { fileTypeOk, MAX_FILE_BYTES };
export const MAX_FILES_PER_DOC = 10;

// The signed-in office user who may see (or, with act, add to) this document.
export async function documentUser(documentId: string, level: "view" | "act") {
  const user = await getCurrentUser();
  const access = user && accessTo(user.role, "compliance");
  if (!user || !access || (level === "act" && access !== "act")) return null;
  const [doc] = await db.select({ type: s.documents.type }).from(s.documents).where(eq(s.documents.id, documentId));
  return doc && canSeeDocument(user.role, doc.type) ? user : null;
}

export async function addDocFile(documentId: string, file: { name: string; type: string; data: Buffer }, userId: string) {
  const [{ n }] = await db.select({ n: count() }).from(s.documentFiles).where(eq(s.documentFiles.documentId, documentId));
  if (n >= MAX_FILES_PER_DOC) return { ok: false as const, code: "too_many" as const };
  const id = newId("dcf");
  await db.insert(s.documentFiles).values({
    id,
    documentId,
    name: file.name.slice(0, 120) || "file",
    type: file.type,
    size: file.data.length,
    data: file.data,
    createdByUserId: userId,
  });
  return { ok: true as const, id };
}

export async function getDocFile(id: string) {
  const [f] = await db.select().from(s.documentFiles).where(eq(s.documentFiles.id, id));
  return f ?? null;
}

export function listDocFiles(documentId: string) {
  return db
    .select({ id: s.documentFiles.id, name: s.documentFiles.name, size: s.documentFiles.size, createdAt: s.documentFiles.createdAt })
    .from(s.documentFiles)
    .where(eq(s.documentFiles.documentId, documentId))
    .orderBy(s.documentFiles.createdAt);
}
