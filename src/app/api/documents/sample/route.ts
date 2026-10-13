import { getCurrentUser } from "@/lib/session";
import { documentTypeEnum, type DocumentType } from "@/db/schema";
import { DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";
import { PREFIX, samplePdf } from "@/lib/sample-pdf";

// A sample PDF for the demo: a plain one-page document with a real text layer,
// a fresh number and a future expiry, so the upload page can show what it
// reads from an issued PDF. Each download is unique, so it never trips the
// duplicate number / duplicate file checks.
export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  const type = new URL(req.url).searchParams.get("type") as DocumentType;
  if (!documentTypeEnum.enumValues.includes(type)) return new Response("Unknown type", { status: 400 });

  const digits = String(Math.floor(Math.random() * 1e9)).padStart(9, "0");
  const number = `${PREFIX[type]}${digits}`;
  const now = new Date();
  const expiry = new Date(Date.UTC(now.getUTCFullYear() + DEFAULT_VALIDITY_YEARS[type], now.getUTCMonth(), now.getUTCDate()));
  return new Response(new Uint8Array(samplePdf(type, number, now, expiry)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="sample-${type}-${digits}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
