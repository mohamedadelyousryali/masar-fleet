// Office app languages. The driver app (P4) adds ur, hi, bn on top of these.
export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

// Saudi-first product: Arabic is the default when we can't tell.
export const defaultLocale: Locale = "ar";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
