import { revalidatePath } from "next/cache";
import { getWoFile, maintenanceUser, removeWoFile } from "@/server/wo-files";

// Serves a work-order file to anyone who can see Maintenance. Images, PDFs
// and audio open in the browser; ?download saves it.
export async function GET(req: Request, ctx: RouteContext<"/api/wo-files/[fileId]">) {
  if (!(await maintenanceUser("view"))) return new Response("Unauthorized", { status: 401 });
  const f = await getWoFile((await ctx.params).fileId);
  if (!f) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download");
  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.type,
      "Content-Length": String(f.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/wo-files/[fileId]">) {
  if (!(await maintenanceUser("act"))) return Response.json({ ok: false }, { status: 403 });
  const ok = await removeWoFile((await ctx.params).fileId);
  if (ok) revalidatePath("/[lang]", "layout");
  return Response.json({ ok }, { status: ok ? 200 : 404 });
}
