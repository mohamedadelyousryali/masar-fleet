// Fuel → All fill-ups → Import (docs/ux/fuel.md, Flow 1): read the card
// company's CSV, match its columns, and check every row before anything is
// saved. Pure, like the shipments import: the same checks run in the browser
// (review) and again on the server (import).
import { toCsv } from "@/domain/dispatch/import";
import type { FuelType } from "@/db/schema";
import { plateSearchText } from "@/domain/list/query";

export { parseCsv, toCsv } from "@/domain/dispatch/import";

export const FUEL_FIELDS = [
  "transaction_id",
  "plate",
  "date",
  "time",
  "liters",
  "amount_sar",
  "station",
  "odometer_km",
  "fuel_type",
  "vat_sar",
  "station_lat",
  "station_lng",
] as const;
export type FuelField = (typeof FUEL_FIELDS)[number];
export const FUEL_REQUIRED: FuelField[] = ["transaction_id", "plate", "date", "time", "liters", "amount_sar", "station", "odometer_km"];

export type FuelRowValues = Record<FuelField, string>;
export type FuelMapping = Record<FuelField, number>; // column index, -1 = not in the file

export type FuelErrorCode =
  | "required"
  | "unknown_plate"
  | "bad_date"
  | "bad_time"
  | "in_future"
  | "bad_number"
  | "unknown_station"
  | "unknown_fuel";
export type FuelRowError = { field: FuelField; code: FuelErrorCode };

export type FuelImportContext = {
  now: Date;
  vehicles: { id: string; plateLetters: string; plateNumber: string }[];
  // Stations we already know the location of (from earlier fill-ups).
  stations: { nameAr: string; nameEn: string; lat: number; lng: number }[];
  // Card transaction ids already imported.
  knownRefs: string[];
};

export type ParsedFill = {
  cardRef: string;
  vehicleId: string;
  at: Date;
  liters: number;
  amountSar: number;
  stationNameAr: string;
  stationNameEn: string;
  stationLat: number;
  stationLng: number;
  odometerKm: number;
  fuelType: FuelType | null;
  vatSar: number | null;
};

// A row is ready (parsed), already imported (duplicate: skipped, not an
// error), or has problems to fix.
export type CheckedFill = { values: FuelRowValues; errors: FuelRowError[]; parsed: ParsedFill | null; duplicate: boolean };

// The template people download: the headers and one example row.
export function fuelTemplateCsv(date: string) {
  return toCsv([
    [...FUEL_FIELDS],
    ["TX-900001", "1234 ABC", date, "08:15", "180", "322.20", "Eastern Ring Rd station", "184520", "diesel", "42.03", "", ""],
  ]);
}

// ---------- column matching ----------

const norm = (s: string) => s.toLowerCase().replace(/[\s_\-./()]+/g, "").trim();

// Header names card companies actually use, in English and Arabic.
const ALIASES: Record<FuelField, string[]> = {
  transaction_id: ["transactionid", "transaction", "txid", "txnid", "reference", "ref", "receipt", "رقمالعملية", "العملية", "المرجع"],
  plate: ["plate", "plateno", "platenumber", "vehicle", "vehicleplate", "اللوحة", "رقماللوحة", "المركبة"],
  date: ["date", "transactiondate", "التاريخ"],
  time: ["time", "transactiontime", "الوقت"],
  liters: ["liters", "litres", "liter", "litre", "qty", "quantity", "volume", "اللترات", "الكمية"],
  amount_sar: ["amountsar", "amount", "sar", "total", "value", "المبلغ", "القيمة", "الإجمالي"],
  station: ["station", "stationname", "site", "المحطة", "اسمالمحطة"],
  odometer_km: ["odometerkm", "odometer", "odo", "km", "mileage", "العداد", "قراءةالعداد"],
  fuel_type: ["fueltype", "fuel", "product", "productname", "grade", "نوعالوقود", "المنتج", "الوقود"],
  vat_sar: ["vatsar", "vat", "vatamount", "tax", "taxamount", "الضريبة", "ضريبةالقيمةالمضافة", "قيمةالضريبة"],
  station_lat: ["stationlat", "lat", "latitude", "خطالعرض"],
  station_lng: ["stationlng", "lng", "lon", "long", "longitude", "خطالطول"],
};

export function matchFuelColumns(headers: string[]) {
  const h = headers.map(norm);
  const used = new Set<number>();
  const mapping = {} as FuelMapping;
  for (const f of FUEL_FIELDS) {
    const names = ALIASES[f].map(norm);
    const i = h.findIndex((x, idx) => !used.has(idx) && names.includes(x));
    mapping[f] = i;
    if (i >= 0) used.add(i);
  }
  const ambiguous = FUEL_FIELDS.filter((f) => h.filter((x) => ALIASES[f].map(norm).includes(x)).length > 1);
  const missing = FUEL_REQUIRED.filter((f) => mapping[f] < 0);
  const matched = FUEL_FIELDS.filter((f) => mapping[f] >= 0).length;
  return { mapping, ambiguous, missing, matched };
}

export function fuelRowsFrom(table: string[][], mapping: FuelMapping): FuelRowValues[] {
  return table.slice(1).map((cells) => Object.fromEntries(FUEL_FIELDS.map((f) => [f, mapping[f] >= 0 ? (cells[mapping[f]] ?? "").trim() : ""])) as FuelRowValues);
}

// ---------- checking ----------

const pad = (n: string | number) => String(n).padStart(2, "0");
function parseDate(s: string) {
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  const d = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : null;
  if (!d) return null;
  const [y, mo, da] = d.map(Number);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  return `${y}-${pad(mo)}-${pad(da)}`;
}
function parseTime(s: string) {
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${pad(m[1])}:${m[2]}`;
}
const num = (s: string) => {
  const n = Number(s.replace(/,/g, ""));
  return s.trim() && Number.isFinite(n) ? n : null;
};
// Card exports name the product many ways: "Diesel", "ديزل", "Gasoline 91", "بنزين 95", "Premium"...
function parseFuelType(s: string): FuelType | null {
  const x = norm(s);
  if (/diesel|ديزل|سولار/.test(x)) return "diesel";
  if (/95|premium|super|ممتاز/.test(x)) return "gasoline_95";
  if (/91|regular|gasoline|petrol|benzine|بنزين/.test(x)) return "gasoline_91";
  return null;
}
const plateKey = (s: string) => s.toLowerCase().replace(/[\s\-_]+/g, "");

export function checkFuelRows(rows: FuelRowValues[], ctx: FuelImportContext): CheckedFill[] {
  const plates = new Map<string, string>();
  for (const v of ctx.vehicles) for (const p of plateSearchText(v.plateLetters, v.plateNumber)) plates.set(plateKey(p), v.id);
  const stations = new Map<string, FuelImportContext["stations"][number]>();
  for (const st of ctx.stations) {
    stations.set(norm(st.nameAr), st);
    stations.set(norm(st.nameEn), st);
  }
  const seen = new Set(ctx.knownRefs);

  return rows.map((values) => {
    const errors: FuelRowError[] = [];
    const err = (field: FuelField, code: FuelErrorCode) => errors.push({ field, code });
    for (const f of FUEL_REQUIRED) if (!values[f]) err(f, "required");

    const ref = values.transaction_id;
    if (ref && seen.has(ref)) return { values, errors: [], parsed: null, duplicate: true };

    const vehicleId = values.plate ? plates.get(plateKey(values.plate)) : undefined;
    if (values.plate && !vehicleId) err("plate", "unknown_plate");

    const date = values.date ? parseDate(values.date) : null;
    if (values.date && !date) err("date", "bad_date");
    const time = values.time ? parseTime(values.time) : null;
    if (values.time && !time) err("time", "bad_time");
    // Riyadh wall clock (UTC+3, no daylight saving).
    const at = date && time ? new Date(`${date}T${time}:00+03:00`) : null;
    if (at && at.getTime() > ctx.now.getTime()) err("date", "in_future");

    const liters = num(values.liters);
    if (values.liters && !(liters && liters > 0)) err("liters", "bad_number");
    const amountSar = num(values.amount_sar);
    if (values.amount_sar && !(amountSar && amountSar > 0)) err("amount_sar", "bad_number");
    const odometerKm = num(values.odometer_km);
    if (values.odometer_km && !(odometerKm && odometerKm > 0)) err("odometer_km", "bad_number");

    // The station's place: a station we know, or coordinates in the file.
    const known = values.station ? stations.get(norm(values.station)) : undefined;
    const lat = num(values.station_lat);
    const lng = num(values.station_lng);
    const place = known ? { lat: known.lat, lng: known.lng } : lat !== null && lng !== null ? { lat, lng } : null;
    if (values.station && !place) err("station", "unknown_station");

    const fuelType = values.fuel_type ? parseFuelType(values.fuel_type) : null;
    if (values.fuel_type && !fuelType) err("fuel_type", "unknown_fuel");
    const vatSar = values.vat_sar ? num(values.vat_sar) : null;
    if (values.vat_sar && !(vatSar !== null && vatSar >= 0)) err("vat_sar", "bad_number");

    if (errors.length || !vehicleId || !at || !liters || !amountSar || !odometerKm || !place) return { values, errors, parsed: null, duplicate: false };
    seen.add(ref); // a ref repeated later in the file is a duplicate too
    return {
      values,
      errors,
      duplicate: false,
      parsed: {
        cardRef: ref,
        vehicleId,
        at,
        liters,
        amountSar,
        stationNameAr: known?.nameAr ?? values.station,
        stationNameEn: known?.nameEn ?? values.station,
        stationLat: place.lat,
        stationLng: place.lng,
        odometerKm: Math.round(odometerKm),
        fuelType,
        vatSar,
      },
    };
  });
}
