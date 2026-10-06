// List pages (trips, fuel, vehicles): search, filters and pagination kept in
// the URL, so a view can be shared, bookmarked and reached with Back.
//
// Filtering runs on the server, on rows the page already loads. At demo size
// (tens of vehicles, a few hundred trips and fill-ups) that's cheap and keeps
// derived fields (document state, GPS distance) filterable. With a real
// fleet the same params would move into SQL (WHERE + LIMIT/OFFSET).

export const PAGE_SIZE = 50;

// <DataTable> pages: 10, 20 or 30 rows (?size=), 20 when unset.
export const PAGE_SIZES = [10, 20, 30] as const;
export function pageSize(sizeParam: string): number {
  const n = Number.parseInt(sizeParam, 10);
  return (PAGE_SIZES as readonly number[]).includes(n) ? n : 20;
}

type Params = Record<string, string | string[] | undefined>;

export function param(p: Params, key: string): string {
  const v = p[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

// One comparable form for search text: Arabic-Indic digits to Latin,
// lower case, no spaces or dashes ("SH-5219", "٩٧٢٩ ن ه ر" and "nhr9729" all match).
export function normalize(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLowerCase()
    .replace(/[\s\-–·]/g, "");
}

export function matches(query: string, ...fields: (string | number | null | undefined)[]): boolean {
  const q = normalize(query);
  if (!q) return true;
  return fields.some((f) => f !== null && f !== undefined && normalize(String(f)).includes(q));
}

// Saudi plate letters and their Latin equivalents, so a dispatcher can type
// either "ن ه ر" or "NHR". Same table as the plate component.
const PLATE_LATIN: Record<string, string> = {
  ا: "A", ب: "B", ح: "J", د: "D", ر: "R", س: "S", ص: "X", ط: "T", ع: "E",
  ق: "G", ك: "K", ل: "L", م: "Z", ن: "N", هـ: "H", و: "U", ى: "V",
};

// The plate prints the Latin letters in the opposite order to the Arabic ones,
// so both orders are searchable, with or without the number.
export function plateSearchText(letters: string, number: string): string[] {
  const ar = letters.split(" ");
  const latin = ar.map((l) => PLATE_LATIN[l] ?? "").join("");
  const printed = [...latin].reverse().join("");
  return [`${letters} ${number}`, `${number} ${letters}`, ...[latin, printed].flatMap((l) => [`${l}${number}`, `${number}${l}`])];
}

export function paginate<T>(rows: T[], pageParam: string, size = PAGE_SIZE) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(pageParam, 10) || 1));
  const start = (page - 1) * size;
  return { rows: rows.slice(start, start + size), page, pages, total, from: total ? start + 1 : 0, to: Math.min(total, start + size) };
}
