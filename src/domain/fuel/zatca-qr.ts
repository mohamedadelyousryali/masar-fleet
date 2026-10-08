// The QR on a Saudi e-invoice (ZATCA): base64 of TLV records, one byte tag,
// one byte length, UTF-8 value. Tags 1-5 are the same in phase 1 and 2;
// phase 2 adds hash and signature tags after them, which we ignore.
export type ZatcaInvoice = { seller: string; vatNumber: string; at: Date; totalSar: number; vatSar: number };

// Receipts print local time, often without a zone: read that as Riyadh.
const KSA_OFFSET = "+03:00";

function parseTime(raw: string): Date | null {
  const s = raw.trim();
  const zoned = /([zZ]|[+-]\d{2}:?\d{2})$/.test(s) ? s : `${s.replace(" ", "T")}${KSA_OFFSET}`;
  const d = new Date(zoned);
  return Number.isNaN(d.getTime()) ? null : d;
}

function base64Bytes(b64: string): Uint8Array | null {
  try {
    const bin = atob(b64.trim().replace(/\s/g, ""));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

export function parseZatcaQr(text: string): ZatcaInvoice | null {
  const bytes = base64Bytes(text);
  if (!bytes) return null;
  const fields: Record<number, string> = {};
  const utf8 = new TextDecoder();
  for (let i = 0; i + 2 <= bytes.length; ) {
    const tag = bytes[i];
    const len = bytes[i + 1];
    if (i + 2 + len > bytes.length) break;
    if (tag >= 1 && tag <= 5) fields[tag] = utf8.decode(bytes.subarray(i + 2, i + 2 + len));
    i += 2 + len;
  }
  const at = fields[3] ? parseTime(fields[3]) : null;
  const totalSar = Number(fields[4]);
  const vatSar = Number(fields[5]);
  if (!fields[1] || !/^\d{15}$/.test(fields[2] ?? "") || !at || !(totalSar > 0) || !(vatSar >= 0)) return null;
  return { seller: fields[1].trim(), vatNumber: fields[2], at, totalSar, vatSar };
}

// One invoice, one fill: seller, time and total make the key.
export function invoiceRef(i: Pick<ZatcaInvoice, "vatNumber" | "at" | "totalSar">) {
  return `qr:${i.vatNumber}:${i.at.toISOString()}:${i.totalSar.toFixed(2)}`;
}
