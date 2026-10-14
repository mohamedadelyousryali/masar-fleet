import { revalidatePath } from "next/cache";
import { getWoFile, maintenanceUser, removeWoFile } from "@/server/wo-files";
import { serveBlob } from "@/server/serve-blob";

// Serves a work-order file to anyone who can see Maintenance. Images and PDFs
// open in the browser, audio downloads; ?download saves any of them.
export async function GET(req: Request, ctx: RouteContext<"/api/wo-files/[fileId]">) {
  if (!(await maintenanceUser("view"))) return new Response("Unauthorized", { status: 401 });
  const f = await getWoFile((await ctx.params).fileId);
  if (!f) return new Response("Not found", { status: 404 });
  return serveBlob(req, f);
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/wo-files/[fileId]">) {
  if (!(await maintenanceUser("act"))) return Response.json({ ok: false }, { status: 403 });
  const ok = await removeWoFile((await ctx.params).fileId);
  if (ok) revalidatePath("/[lang]", "layout");
  return Response.json({ ok }, { status: ok ? 200 : 404 });
}
