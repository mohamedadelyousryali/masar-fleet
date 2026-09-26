// Money in Saudi riyals, formatted for the UI language:
// "SAR 1,234" in English, "١٬٢٣٤ ر.س.‏" in Arabic.
import type { Locale } from "@/i18n/config";

const intlLocale = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");

export function formatSar(n: number, l: Locale, digits = 0) {
  return new Intl.NumberFormat(intlLocale(l), {
    style: "currency",
    currency: "SAR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function formatDecimal(n: number, l: Locale, digits = 1) {
  return new Intl.NumberFormat(intlLocale(l), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

// "−12.5%" / "+3%": signed percent for trend chips.
export function formatPct(n: number, l: Locale, signed = false) {
  return new Intl.NumberFormat(intlLocale(l), {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(n / 100);
}
