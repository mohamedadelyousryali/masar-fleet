import { getLiveSnapshot } from "@/db/queries/fleet";
import { getCurrentUser } from "@/lib/session";
import { canView } from "@/lib/auth/permissions";

// The live map polls this every few seconds (Architecture.md §8: polling
// instead of websockets keeps hosting free and simple).
// Only for roles that can open the map (permissions.ts).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!canView(user.role, "map")) return new Response("Forbidden", { status: 403 });
  return Response.json(await getLiveSnapshot());
}
