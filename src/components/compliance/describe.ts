// Block reasons as sentences in the UI language. Pure, so the server
// pages and the dispatch client component say exactly the same thing.
import type { BlockReason } from "@/domain/compliance/block-rules";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";

export type ReasonLabels = { reasons: Dictionary["compliance"]["reasons"]; documentType: Dictionary["documentType"] };

const num = (n: number, l: Locale) => new Intl.NumberFormat(l === "ar" ? "ar-SA" : "en-SA").format(n);

export function describeBlockReason(r: BlockReason, t: ReasonLabels, l: Locale) {
  if (r.kind === "wasl_not_transmitting") return fill(t.reasons.wasl_not_transmitting, { min: num(r.silentMinutes, l) });
  return fill(t.reasons[r.kind], { doc: t.documentType[r.docType], days: num(r.daysAgo, l) });
}

// 98 → "98%" / "٩٨٪" (the percent sign sits where each language puts it).
export const pct = (score: number, l: Locale) =>
  new Intl.NumberFormat(l === "ar" ? "ar-SA" : "en-SA", { style: "percent", maximumFractionDigits: 0 }).format(score / 100);
