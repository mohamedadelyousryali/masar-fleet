import { revalidatePath } from "next/cache";
import { MAX_FILE_BYTES, addWoFile, fileTypeOk, maintenanceUser } from "@/server/wo-files";

// Adds one file to a work order (multipart field "file").
export async function POST(req: Request, ctx: RouteContext<"/api/work-orders/[id]/files">) {
  const user = await maintenanceUser("act");
  if (!user) return Response.json({ ok: false, code: "forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, code: "no_file" }, { status: 400 });
  if (!fileTypeOk(file.type)) return Response.json({ ok: false, code: "type" }, { status: 415 });
  if (file.size > MAX_FILE_BYTES) return Response.json({ ok: false, code: "too_big" }, { status: 413 });
  const r = await addWoFile(id, { name: file.name, type: file.type, data: Buffer.from(await file.arrayBuffer()) }, user.id);
  if (r.ok) revalidatePath("/[lang]", "layout");
  return Response.json(r, { status: r.ok ? 200 : r.code === "not_found" ? 404 : 409 });
}
