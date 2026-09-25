import { getLiveSnapshot } from "@/db/queries/fleet";
import { getCurrentUser } from "@/lib/session";

// The live map polls this every few seconds (Architecture.md §8: polling
// instead of websockets keeps hosting free and simple).
export async function GET() {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  return Response.json(await getLiveSnapshot());
}
