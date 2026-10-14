import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { accessTo, canSeeDocument } from "@/lib/auth/permissions";
import { REQUIRED_VEHICLE_DOCS, requiredDriverDocs } from "@/domain/compliance/guide";
import { MAX_DOC_PDF_BYTES, recordDocument, type RecordDocumentTarget } from "@/server/operations";

const text = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

// Records a renewal (docId) or files a missing document (type + vehicleId
// or driverId), always with its PDF, in one request (multipart).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || accessTo(user.role, "compliance") !== "act") return Response.json({ ok: false, code: "forbidden" }, { status: 403 });
  // Refuse an oversized body before reading it (the form fields add a little).
  if (Number(req.headers.get("content-length") ?? 0) > MAX_DOC_PDF_BYTES + 64 * 1024)
    return Response.json({ ok: false, code: "too_big" }, { status: 413 });
  const form = await req.formData();
  const docId = text(form, "docId");
  let target: RecordDocumentTarget;
  let type: s.DocumentType;
  if (docId) {
    const [doc] = await db.select({ type: s.documents.type }).from(s.documents).where(eq(s.documents.id, docId));
    if (!doc) return Response.json({ ok: false, code: "not_found" }, { status: 404 });
    type = doc.type;
    target = { docId };
  } else {
    type = text(form, "type") as s.DocumentType;
    const vehicleId = text(form, "vehicleId");
    const driverId = text(form, "driverId");
    if (vehicleId) {
      const [v] = await db.select({ id: s.vehicles.id }).from(s.vehicles).where(eq(s.vehicles.id, vehicleId));
      if (!v || !REQUIRED_VEHICLE_DOCS.includes(type)) return Response.json({ ok: false, code: "not_found" }, { status: 404 });
      target = { type, vehicleId };
    } else {
      const [d] = await db.select({ nationality: s.drivers.nationality }).from(s.drivers).where(eq(s.drivers.id, driverId));
      if (!d || !requiredDriverDocs(d.nationality).includes(type)) return Response.json({ ok: false, code: "not_found" }, { status: 404 });
      target = { type, driverId };
    }
  }
  if (!canSeeDocument(user.role, type)) return Response.json({ ok: false, code: "forbidden" }, { status: 403 });

  const file = form.get("file");
  const cost = text(form, "costSar").trim();
  const r = await recordDocument(
    target,
    {
      number: text(form, "number"),
      // The form sends a calendar date (YYYY-MM-DD); store it as UTC midnight like the seed.
      expiresAt: new Date(`${text(form, "expiresAt")}T00:00:00Z`),
      costSar: cost === "" ? NaN : Number(cost),
      file: file instanceof File ? { name: file.name, data: Buffer.from(await file.arrayBuffer()) } : null,
    },
    user.id,
  );
  if (r.ok) revalidatePath("/[lang]", "layout");
  return Response.json(r, { status: r.ok ? 200 : 422 });
}
