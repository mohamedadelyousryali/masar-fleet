import { documentUser, getDocFile } from "@/server/doc-files";

// Serves a document scan to anyone who can see that document. ?download saves it.
export async function GET(req: Request, ctx: RouteContext<"/api/doc-files/[fileId]">) {
  const f = await getDocFile((await ctx.params).fileId);
  if (!f || !(await documentUser(f.documentId, "view"))) return new Response("Not found", { status: 404 });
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
