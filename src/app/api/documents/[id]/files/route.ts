import { revalidatePath } from "next/cache";
import { MAX_FILE_BYTES, addDocFile, documentUser, fileTypeOk } from "@/server/doc-files";

// Adds the scan of a renewed document (multipart field "file").
export async function POST(req: Request, ctx: RouteContext<"/api/documents/[id]/files">) {
  const { id } = await ctx.params;
  const user = await documentUser(id, "act");
  if (!user) return Response.json({ ok: false, code: "forbidden" }, { status: 403 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, code: "no_file" }, { status: 400 });
  if (!fileTypeOk(file.type)) return Response.json({ ok: false, code: "type" }, { status: 415 });
  if (file.size > MAX_FILE_BYTES) return Response.json({ ok: false, code: "too_big" }, { status: 413 });
  const r = await addDocFile(id, { name: file.name, type: file.type, data: Buffer.from(await file.arrayBuffer()) }, user.id);
  if (r.ok) revalidatePath("/[lang]", "layout");
  return Response.json(r, { status: r.ok ? 200 : 409 });
}
