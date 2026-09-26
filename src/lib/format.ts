// Locale-aware formatting. Arabic UI uses Arabic-Indic digits (١٢٣) the way
// Saudi government documents do; English UI uses Latin digits.
import type { Locale } from "@/i18n/config";

const intlLocale = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");

export function formatNumber(n: number, l: Locale) {
  return new Intl.NumberFormat(intlLocale(l)).format(n);
}

// Dates are the Riyadh calendar day, like times; a 1 AM fill-up belongs to
// that Riyadh day, not the UTC one before it.
export function formatDate(d: Date, l: Locale) {
  return new Intl.DateTimeFormat(intlLocale(l), {
    day: "numeric",
    month: "short",
    year: "numeric",
    calendar: "gregory",
    timeZone: "Asia/Riyadh",
  }).format(d);
}

// Hijri (Umm al-Qura, the official Saudi calendar). Shown next to the
// Gregorian date on documents, because many are issued with Hijri dates.
export function formatHijri(d: Date, l: Locale) {
  return new Intl.DateTimeFormat(`${intlLocale(l)}-u-ca-islamic-umalqura`, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Riyadh",
  }).format(d);
}

// "5 minutes ago" / "منذ ٥ دقائق"
export function formatAgo(d: Date, l: Locale, now: number = Date.now()) {
  const rtf = new Intl.RelativeTimeFormat(l === "ar" ? "ar-SA" : "en", { numeric: "auto" });
  const s = Math.round((d.getTime() - now) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(s, "second");
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

// Clock time in Riyadh, e.g. "2:35 PM" / "٢:٣٥ م"
export function formatTime(d: Date, l: Locale) {
  return new Intl.DateTimeFormat(l === "ar" ? "ar-SA" : "en-SA", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Riyadh",
  }).format(d);
}

// "Now" for a server-rendered request. Server components render once per
// request, so reading the clock here is intentional (and kept in one place).
export const requestNow = () => Date.now();
