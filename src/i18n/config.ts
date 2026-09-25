// Office app languages.
export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

// The driver app also speaks the languages GCC drivers actually use.
export const driverLocales = ["ar", "en", "ur", "hi", "bn"] as const;
export type DriverLocale = (typeof driverLocales)[number];

// Saudi-first product: Arabic is the default when we can't tell.
export const defaultLocale: Locale = "ar";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function isDriverLocale(value: string): value is DriverLocale {
  return (driverLocales as readonly string[]).includes(value);
}

// Arabic and Urdu are written right-to-left.
export function dirOf(locale: string): "rtl" | "ltr" {
  return locale === "ar" || locale === "ur" ? "rtl" : "ltr";
}
