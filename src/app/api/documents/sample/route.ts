import { getCurrentUser } from "@/lib/session";
import { documentTypeEnum, type DocumentType } from "@/db/schema";
import { DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";

// A sample PDF for the demo: a plain one-page document with a real text layer,
// a fresh number and a future expiry, so the upload page can show what it
// reads from an issued PDF. Each download is unique, so it never trips the
// duplicate number / duplicate file checks.
const TITLE: Record<DocumentType, string> = {
  istimara: "Vehicle Registration (Istimara)",
  insurance: "Motor Insurance Policy",
  fahas: "Periodic Technical Inspection Certificate",
  operating_card: "Operating Card - Transport General Authority",
  license: "Driving Licence",
  iqama: "Residence Permit (Iqama)",
  driver_card: "Professional Driver Card - Transport General Authority",
};
const LABEL: Record<DocumentType, string> = {
  istimara: "Registration No",
  insurance: "Policy No",
  fahas: "Certificate No",
  operating_card: "Operating Card No",
  license: "Licence No",
  iqama: "Iqama No",
  driver_card: "Driver Card No",
};
const PREFIX: Record<DocumentType, string> = {
  istimara: "",
  insurance: "POL-",
  fahas: "MVPI-",
  operating_card: "OC-",
  license: "",
  iqama: "2",
  driver_card: "DC-",
};

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  const type = new URL(req.url).searchParams.get("type") as DocumentType;
  if (!documentTypeEnum.enumValues.includes(type)) return new Response("Unknown type", { status: 400 });

  const digits = String(Math.floor(Math.random() * 1e9)).padStart(9, "0");
  const number = `${PREFIX[type]}${digits}`;
  const now = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const expiry = new Date(Date.UTC(now.getUTCFullYear() + DEFAULT_VALIDITY_YEARS[type], now.getUTCMonth(), now.getUTCDate()));
  const lines = [
    { size: 18, text: TITLE[type] },
    { size: 10, text: "Kingdom of Saudi Arabia - SAMPLE FOR DEMO, NOT A REAL DOCUMENT" },
    { size: 12, text: "" },
    { size: 12, text: `${LABEL[type]}: ${number}` },
    { size: 12, text: `Issue Date: ${iso(now)}` },
    // The istimara and the iqama card print no residency/registration expiry.
    ...(type === "istimara" || type === "iqama" ? [] : [{ size: 12, text: `Expiry Date: ${iso(expiry)}` }]),
    { size: 12, text: "Holder: Masar Logistics Co." },
  ];
  return new Response(new Uint8Array(pdf(lines)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="sample-${type}-${digits}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

// The smallest valid PDF: one A4 page, Helvetica, one text line per entry.
function pdf(lines: { size: number; text: string }[]) {
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);
  let y = 780;
  const stream = lines
    .map((l) => {
      const op = `BT /F1 ${l.size} Tf 60 ${y} Td (${esc(l.text)}) Tj ET`;
      y -= l.size + 14;
      return op;
    })
    .join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
