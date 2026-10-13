import type { DocumentType } from "@/db/schema";

// A plain one-page document PDF with a real text layer, used by the sample
// download (api/documents/sample) and the seeded renewal history.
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
export const PREFIX: Record<DocumentType, string> = {
  istimara: "",
  insurance: "POL-",
  fahas: "MVPI-",
  operating_card: "OC-",
  license: "",
  iqama: "2",
  driver_card: "DC-",
};

export function samplePdf(type: DocumentType, number: string, issued: Date, expiry: Date) {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return pdf([
    { size: 18, text: TITLE[type] },
    { size: 10, text: "Kingdom of Saudi Arabia - SAMPLE FOR DEMO, NOT A REAL DOCUMENT" },
    { size: 12, text: "" },
    { size: 12, text: `${LABEL[type]}: ${number}` },
    { size: 12, text: `Issue Date: ${iso(issued)}` },
    // The istimara and the iqama card print no residency/registration expiry.
    ...(type === "istimara" || type === "iqama" ? [] : [{ size: 12, text: `Expiry Date: ${iso(expiry)}` }]),
    { size: 12, text: "Holder: Masar Logistics Co." },
  ]);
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
