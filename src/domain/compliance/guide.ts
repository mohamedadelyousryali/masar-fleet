// What the office needs to know to renew a document by hand: where it's
// renewed, what else it holds up, and which documents every vehicle and
// driver must have. There's no government integration (Absher, Naql, MVPI
// have no public API), so Masar guides the renewal instead of doing it.
import type { DocumentType } from "@/db/schema";

// A lapsed document stops these from being renewed. Fahas, insurance (or
// unpaid violations) block the istimara renewal on Absher; the operating
// card needs a valid inspection and registration; the professional driver
// card needs a valid license.
export const HOLDS_UP: Partial<Record<DocumentType, DocumentType[]>> = {
  fahas: ["istimara", "operating_card"],
  insurance: ["istimara"],
  istimara: ["operating_card"],
  license: ["driver_card"],
};

// Where the office renews it. Insurance is bought from an insurer, no link.
export const RENEW_AT: Record<DocumentType, { site: string; url: string | null }> = {
  istimara: { site: "absher", url: "https://www.absher.sa" },
  license: { site: "absher", url: "https://www.absher.sa" },
  iqama: { site: "absher", url: "https://www.absher.sa" },
  operating_card: { site: "naql", url: "https://naql.sa" },
  driver_card: { site: "naql", url: "https://naql.sa" },
  fahas: { site: "mvpi", url: "https://vi.vsafety.sa" },
  insurance: { site: "insurer", url: null },
};

// Every working vehicle and driver must have these on file.
export const REQUIRED_VEHICLE_DOCS: DocumentType[] = ["istimara", "insurance", "fahas", "operating_card"];
export function requiredDriverDocs(nationality: string): DocumentType[] {
  return nationality === "SA" ? ["license", "driver_card"] : ["license", "driver_card", "iqama"];
}

export function missingDocs(required: DocumentType[], have: { type: DocumentType }[]) {
  return required.filter((t) => !have.some((d) => d.type === t));
}

// TGA's last grace period: heavy transport needs an operating card per
// truck, light transport a professional driver card, by 27 Feb 2027.
// Source: https://www.okaz.com.sa/local/na/2265504 (second extension, after 27 Aug 2026).
export const TGA_DEADLINE = new Date("2027-02-27T00:00:00Z");

// The work order that takes a truck to its inspection (Fahas → Maintenance).
export const FAHAS_TITLE = { ar: "الفحص الدوري", en: "Periodic inspection (Fahas)" };
