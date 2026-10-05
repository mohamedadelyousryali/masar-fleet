import { timingSafeEqual } from "node:crypto";
import { ensureSeeded } from "@/server/bootstrap";
import { receiveSosSms } from "@/server/sos";

// Incoming SMS from the office's SMS gateway: the driver's SOS when the phone
// had no internet (docs/ux/incidents.md, Flow 5). Body: { from, body } as
// JSON or a form post. There's no gateway in the demo, so in development
// anyone can post here to play the gateway's part; in production it needs
// "Authorization: Bearer $SMS_INBOUND_SECRET", and stays off without one.
function authorized(request: Request) {
  const secret = process.env.SMS_INBOUND_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  const type = request.headers.get("content-type") ?? "";
  let from = "";
  let body = "";
  if (type.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as { from?: unknown; body?: unknown };
    from = String(json.from ?? "");
    body = String(json.body ?? "");
  } else {
    const form = await request.formData().catch(() => null);
    from = String(form?.get("from") ?? "");
    body = String(form?.get("body") ?? "");
  }
  if (!from || !body) return Response.json({ ok: false, code: "missing_fields" }, { status: 400 });
  await ensureSeeded();
  const result = await receiveSosSms({ from, body });
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
