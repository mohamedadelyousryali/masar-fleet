import { revalidatePath } from "next/cache";
import { MAX_FILE_BYTES, addWoFile, maintenanceUser } from "@/server/wo-files";
import { fileNameAndTypeOk } from "@/lib/file-types";

// Adds one file to a work order (multipart field "file").
export async function POST(req: Request, ctx: RouteContext<"/api/work-orders/[id]/files">) {
  const user = await maintenanceUser("act");
  if (!user) return Response.json({ ok: false, code: "forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  // Refuse an oversized body before reading it (the multipart framing adds a little).
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 64 * 1024)
    return Response.json({ ok: false, code: "too_big" }, { status: 413 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, code: "no_file" }, { status: 400 });
  if (file.size > MAX_FILE_BYTES) return Response.json({ ok: false, code: "too_big" }, { status: 413 });
  if (!fileNameAndTypeOk(file.name, file.type)) return Response.json({ ok: false, code: "type" }, { status: 415 });
  // addWoFile checks the bytes too.
  const r = await addWoFile(id, { name: file.name, type: file.type, data: Buffer.from(await file.arrayBuffer()) }, user.id);
  if (r.ok) revalidatePath("/[lang]", "layout");
  const status = r.ok ? 200 : r.code === "not_found" ? 404 : r.code === "type" ? 415 : r.code === "too_big" ? 413 : 409;
  return Response.json(r, { status });
}
