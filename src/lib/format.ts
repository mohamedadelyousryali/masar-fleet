// Locale-aware formatting. Arabic UI uses Arabic-Indic digits (١٢٣) the way
// Saudi government documents do; English UI uses Latin digits.
import type { Locale } from "@/i18n/config";

const intlLocale = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");

export function formatNumber(n: number, l: Locale) {
  return new Intl.NumberFormat(intlLocale(l)).format(n);
}

export function formatDate(d: Date, l: Locale) {
  return new Intl.DateTimeFormat(intlLocale(l), {
    day: "numeric",
    month: "short",
    year: "numeric",
    calendar: "gregory",
  }).format(d);
}

// Hijri (Umm al-Qura, the official Saudi calendar). Shown next to the
// Gregorian date on documents, because many are issued with Hijri dates.
export function formatHijri(d: Date, l: Locale) {
  return new Intl.DateTimeFormat(`${intlLocale(l)}-u-ca-islamic-umalqura`, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}
