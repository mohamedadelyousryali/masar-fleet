// Shipments → Import (docs/ux/shipments.md, Flow 6): read a CSV, match its
// columns to shipment fields, and check every row before anything is saved.
// Pure: no database, no React. The same checks run in the browser (review
// table) and again on the server (import).

export const IMPORT_FIELDS = [
  "branch",
  "customer",
  "customer_ref",
  "pickup",
  "dropoff",
  "date",
  "from",
  "to",
  "weight_kg",
  "cargo",
  "recipient_name",
  "recipient_phone",
  "address_note",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
export const REQUIRED_FIELDS: ImportField[] = ["branch", "customer", "dropoff", "date", "from", "to", "weight_kg"];

export type RowValues = Record<ImportField, string>;
export type Mapping = Record<ImportField, number>; // column index, -1 = not in the file

export type ImportErrorCode =
  | "required"
  | "unknown_branch"
  | "unknown_place"
  | "same_place"
  | "bad_date"
  | "bad_time"
  | "window_order"
  | "window_past"
  | "bad_weight"
  | "bad_phone"
  | "duplicate_ref"
  | "duplicate_ref_file";
export type RowError = { field: ImportField; code: ImportErrorCode };

export type ImportPlace = { id: string; branchId: string; nameAr: string; nameEn: string; depot: boolean };
export type ImportContext = {
  now: Date;
  branches: { id: string; nameAr: string; nameEn: string }[];
  places: ImportPlace[];
  existingRefs: string[]; // customer refs already used by open shipments
};

export type ParsedShipment = {
  branchId: string;
  customer: string;
  customerRef: string;
  pickupId: string; // "" = branch depot
  destinationId: string;
  addressNote: string;
  windowStart: Date;
  windowEnd: Date;
  weightKg: number;
  cargo: string;
  recipientName: string;
  recipientPhone: string;
};
export type CheckedRow = { values: RowValues; errors: RowError[]; parsed: ParsedShipment | null };

// ---------- CSV ----------

// RFC 4180: commas (or semicolons, as Excel writes them in some locales),
// quoted fields with "" for a quote, CRLF or LF. Empty lines are dropped.
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ""));
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
export const toCsv = (rows: string[][]) => rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

// The template people download: the headers and two example rows.
export function templateCsv(date: string) {
  return toCsv([
    [...IMPORT_FIELDS],
    ["ruh", "Al-Noor Markets", "PO-88001", "", "Granada Mall", date, "14:00", "17:00", "1200", "Groceries, 40 cartons", "Fahad", "0551234567", "Gate 3"],
    ["jed", "Al-Shifa Pharmacies", "PO-88002", "jed-depot", "Al Andalus Mall", date, "15:00", "18:00", "450", "Medicine (chilled)", "", "", ""],
  ]);
}

// ---------- column matching ----------

const norm = (s: string) => s.toLowerCase().replace(/[\s_\-./()]+/g, "").trim();

// Header names people actually use, in English and Arabic.
const ALIASES: Record<ImportField, string[]> = {
  branch: ["branch", "branchid", "الفرع"],
  customer: ["customer", "customername", "client", "العميل", "اسمالعميل"],
  customer_ref: ["customerref", "reference", "ref", "waybill", "po", "ordernumber", "order", "مرجعالعميل", "المرجع", "بوليصة", "رقمالطلب"],
  pickup: ["pickup", "from place", "origin", "pickupplace", "الاستلام", "منموقع"],
  dropoff: ["dropoff", "drop", "destination", "to place", "deliverto", "التسليم", "الوجهة"],
  date: ["date", "day", "deliverydate", "التاريخ", "اليوم"],
  from: ["from", "windowfrom", "start", "windowstart", "من", "الموعدمن"],
  to: ["to", "windowto", "end", "windowend", "إلى", "الى", "الموعدإلى"],
  weight_kg: ["weightkg", "weight", "kg", "الوزن", "الوزنكجم"],
  cargo: ["cargo", "goods", "description", "البضاعة"],
  recipient_name: ["recipientname", "recipient", "contactname", "اسمالمستلم", "المستلم"],
  recipient_phone: ["recipientphone", "phone", "mobile", "contactphone", "جوالالمستلم", "الجوال"],
  address_note: ["addressnote", "address", "note", "notes", "ملاحظةالعنوان", "العنوان"],
};

export function autoMap(headers: string[]): Mapping {
  const h = headers.map(norm);
  const used = new Set<number>();
  const out = {} as Mapping;
  for (const f of IMPORT_FIELDS) {
    const names = ALIASES[f].map(norm);
    const i = h.findIndex((x, idx) => !used.has(idx) && names.includes(x));
    out[f] = i;
    if (i >= 0) used.add(i);
  }
  return out;
}

// The automatic match, and where it needs a person: a field that more than
// one column could be (e.g. "Date" and "Delivery date") is ambiguous; a
// required field that no column matched is missing.
export function matchColumns(headers: string[]) {
  const h = headers.map(norm);
  const mapping = autoMap(headers);
  const ambiguous = IMPORT_FIELDS.filter((f) => h.filter((x) => ALIASES[f].map(norm).includes(x)).length > 1);
  const missing = REQUIRED_FIELDS.filter((f) => mapping[f] < 0);
  const matched = IMPORT_FIELDS.filter((f) => mapping[f] >= 0).length;
  return { mapping, ambiguous, missing, matched };
}

export function rowsFrom(table: string[][], mapping: Mapping): RowValues[] {
  return table.slice(1).map((cells) => Object.fromEntries(IMPORT_FIELDS.map((f) => [f, mapping[f] >= 0 ? (cells[mapping[f]] ?? "") : ""])) as RowValues);
}

// ---------- checking ----------

const DATE_ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const DATE_DMY = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/;
const TIME = /^(\d{1,2}):(\d{2})$/;
const pad = (n: string | number) => String(n).padStart(2, "0");

function parseDate(s: string) {
  const m = s.match(DATE_ISO) ?? null;
  const d = m ? [m[1], m[2], m[3]] : (() => {
    const x = s.match(DATE_DMY);
    return x ? [x[3], x[2], x[1]] : null;
  })();
  if (!d) return null;
  const [y, mo, da] = d.map(Number);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  return `${y}-${pad(mo)}-${pad(da)}`;
}
function parseTime(s: string) {
  const m = s.match(TIME);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${pad(m[1])}:${m[2]}`;
}
// Riyadh wall clock (UTC+3, no daylight saving).
const riyadh = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`);

export const isSaudiMobile = (s: string) => /^(\+?966|0)?5\d{8}$/.test(s.replace(/[\s-]/g, ""));

function findBranch(ctx: ImportContext, v: string) {
  const n = norm(v);
  return ctx.branches.find((b) => norm(b.id) === n || norm(b.nameEn) === n || norm(b.nameAr) === n) ?? null;
}
function findPlace(ctx: ImportContext, branchId: string, v: string) {
  const n = norm(v);
  return ctx.places.find((p) => p.branchId === branchId && (norm(p.id) === n || norm(p.nameEn) === n || norm(p.nameAr) === n)) ?? null;
}

// Every row, every problem. A customer ref may not repeat an open shipment's,
// nor another row in the file (the first one counts). `skip` rows are left
// out of that count.
export function checkRows(rows: RowValues[], ctx: ImportContext, skip: Set<number> = new Set()): CheckedRow[] {
  const existing = new Set(ctx.existingRefs.map(norm));
  const seen = new Set<string>();
  return rows.map((values, idx) => {
    const errors: RowError[] = [];
    const err = (field: ImportField, code: ImportErrorCode) => errors.push({ field, code });
    for (const f of REQUIRED_FIELDS) if (!values[f].trim()) err(f, "required");

    const branch = values.branch.trim() ? findBranch(ctx, values.branch) : null;
    if (values.branch.trim() && !branch) err("branch", "unknown_branch");
    let pickupId = "";
    let destinationId = "";
    if (branch) {
      if (values.pickup.trim()) {
        const p = findPlace(ctx, branch.id, values.pickup);
        if (!p) err("pickup", "unknown_place");
        else pickupId = p.depot ? "" : p.id;
      }
      if (values.dropoff.trim()) {
        const d = findPlace(ctx, branch.id, values.dropoff);
        if (!d) err("dropoff", "unknown_place");
        else if ((pickupId || ctx.places.find((p) => p.branchId === branch.id && p.depot)?.id) === d.id) err("dropoff", "same_place");
        else destinationId = d.id;
      }
    }

    const date = values.date.trim() ? parseDate(values.date.trim()) : null;
    if (values.date.trim() && !date) err("date", "bad_date");
    const from = values.from.trim() ? parseTime(values.from.trim()) : null;
    const to = values.to.trim() ? parseTime(values.to.trim()) : null;
    if (values.from.trim() && !from) err("from", "bad_time");
    if (values.to.trim() && !to) err("to", "bad_time");
    let windowStart: Date | null = null;
    let windowEnd: Date | null = null;
    if (date && from && to) {
      windowStart = riyadh(date, from);
      windowEnd = riyadh(date, to);
      if (windowEnd <= windowStart) err("to", "window_order");
      else if (windowEnd <= ctx.now) err("to", "window_past");
    }

    const weight = Number(values.weight_kg.replace(/,/g, "").trim());
    if (values.weight_kg.trim() && (!Number.isFinite(weight) || weight <= 0 || weight > 40_000)) err("weight_kg", "bad_weight");
    if (values.recipient_phone.trim() && !isSaudiMobile(values.recipient_phone)) err("recipient_phone", "bad_phone");

    const ref = norm(values.customer_ref);
    if (ref && !skip.has(idx)) {
      if (existing.has(ref)) err("customer_ref", "duplicate_ref");
      else if (seen.has(ref)) err("customer_ref", "duplicate_ref_file");
      seen.add(ref);
    }

    const parsed: ParsedShipment | null =
      errors.length || !branch || !destinationId || !windowStart || !windowEnd
        ? null
        : {
            branchId: branch.id,
            customer: values.customer.trim(),
            customerRef: values.customer_ref.trim(),
            pickupId,
            destinationId,
            addressNote: values.address_note.trim(),
            windowStart,
            windowEnd,
            weightKg: Math.round(weight),
            cargo: values.cargo.trim(),
            recipientName: values.recipient_name.trim(),
            recipientPhone: values.recipient_phone.trim(),
          };
    return { values, errors, parsed };
  });
}
