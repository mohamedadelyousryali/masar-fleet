import { documentUser, getDocFile } from "@/server/doc-files";
import { serveBlob } from "@/server/serve-blob";

// Serves a document scan to anyone who can see that document. ?download saves it.
export async function GET(req: Request, ctx: RouteContext<"/api/doc-files/[fileId]">) {
  const f = await getDocFile((await ctx.params).fileId);
  if (!f || !(await documentUser(f.documentId, "view"))) return new Response("Not found", { status: 404 });
  return serveBlob(req, f);
}
