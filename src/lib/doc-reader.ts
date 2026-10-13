"use client";

// Reads a document's number and expiry out of its PDF, in the browser and
// for free: the PDF's own text (a PDF issued by Absher, Naql or an insurer
// carries it) plus any QR code on the first page. A scanned PDF has no text,
// so only its QR can be read. Whatever is found only prefills the form: the
// user checks it and saves.
import type { DocumentType } from "@/db/schema";

export type ReadResult = { number?: string; expiresAt?: string };

// These print no usable expiry: the istimara has none, and the date on the
// iqama card isn't the residency's.
export const NO_PRINTED_EXPIRY: DocumentType[] = ["istimara", "iqama"];

const NUMBER_LABEL: Record<DocumentType, RegExp> = {
  istimara: /(?:registration|serial|رقم\s*(?:التسلسل|الاستمارة))/i,
  insurance: /(?:policy|وثيقة|رقم\s*الوثيقة)/i,
  fahas: /(?:certificate|inspection|report|رقم\s*(?:الشهادة|التقرير))/i,
  operating_card: /(?:operating\s*card|card|بطاقة\s*التشغيل)/i,
  license: /(?:licen[cs]e|رقم\s*الرخصة)/i,
  iqama: /(?:iqama|residen|رقم\s*الإقامة)/i,
  driver_card: /(?:driver\s*card|card|بطاقة\s*السائق)/i,
};
const EXPIRY_LABEL = /(?:expir\w*|valid\s*(?:until|to|till)|end\s*date|الانتهاء|انتهاء|ينتهي|صالح(?:ة)?\s*(?:حتى|إلى))/i;

export async function readDocument(file: File, type: DocumentType): Promise<ReadResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines: string[] = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 3); p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let line = "";
    for (const it of content.items) {
      if (!("str" in it)) continue;
      line += it.str + (it.hasEOL ? "\n" : " ");
    }
    lines.push(line);
  }
  lines.push(await readQr(pdf).catch(() => ""));
  return parse(normalize(lines.join("\n")), type);
}

async function readQr(pdf: import("pdfjs-dist").PDFDocumentProxy) {
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  await page.render({ canvasContext: ctx, viewport }).promise;
  const { default: jsQR } = await import("jsqr");
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height)?.data ?? "";
}

// Arabic-Indic digits to Latin, so one set of patterns reads both.
function normalize(s: string) {
  return s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}

export function parse(text: string, type: DocumentType): ReadResult {
  const out: ReadResult = {};
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  // Number: the first code (with a digit) after the type's label on a line.
  for (const l of lines) {
    const m = l.match(NUMBER_LABEL[type]);
    if (!m) continue;
    const after = l.slice((m.index ?? 0) + m[0].length);
    const code = after.match(/[A-Z0-9][A-Z0-9-]{3,24}/i)?.[0];
    if (code && /\d/.test(code) && !toDate(code)) {
      out.number = code.toUpperCase();
      break;
    }
  }

  if (!NO_PRINTED_EXPIRY.includes(type)) {
    // Expiry: a date on a line with an expiry label; otherwise the latest date.
    const dated = lines.flatMap((l) => dates(l).map((d) => ({ d, labeled: EXPIRY_LABEL.test(l) })));
    const pick = dated.find((x) => x.labeled) ?? dated.sort((a, b) => b.d.localeCompare(a.d))[0];
    if (pick) out.expiresAt = pick.d;
  }
  return out;
}

const DATE = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b|\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g;

function dates(line: string) {
  return [...line.matchAll(DATE)].map((m) => toDate(m[0])).filter((d): d is string => !!d);
}

// YYYY-MM-DD or DD-MM-YYYY; a 14xx year is Hijri (Umm al-Qura) and is
// converted, so a Hijri expiry never gets stored as a Gregorian one.
function toDate(s: string): string | undefined {
  const m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/) ?? s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!m) return;
  const [y, mo, d] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return;
  if (y >= 1400 && y < 1500) return hijriToIso(y, mo, d);
  if (y < 2000 || y > 2100) return;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });

function hijriToIso(y: number, m: number, d: number) {
  // A close guess from the mean month length, then a few days either way
  // until Umm al-Qura agrees.
  const guess = Date.UTC(622, 6, 16) + ((y - 1) * 354.367 + (m - 1) * 29.5306 + (d - 1)) * 86_400_000;
  for (let off = -4; off <= 4; off++) {
    const t = guess + off * 86_400_000;
    const parts = Object.fromEntries(hijri.formatToParts(t).map((p) => [p.type, p.value]));
    if (+parts.year === y && +parts.month === m && +parts.day === d) return new Date(t).toISOString().slice(0, 10);
  }
}
