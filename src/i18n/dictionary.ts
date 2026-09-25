import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, isDriverLocale, type DriverLocale, type Locale } from "./config";
import type en from "./dictionaries/en.json";

// English is the reference shape; Arabic must have the same keys.
export type Dictionary = typeof en;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
};

// Server Components call this with no arguments; the locale comes from the
// URL (/ar or /en) through next/root-params.
export async function getLocale(): Promise<Locale> {
  const l = await lang();
  if (!hasLocale(l)) notFound();
  return l;
}

// The URL's language for the root layout, which serves both apps
// (office: ar/en; driver app: ar/en/ur/hi/bn).
export async function getRootLocale(): Promise<DriverLocale> {
  const l = await lang();
  if (!isDriverLocale(l)) notFound();
  return l;
}

export async function getDictionary() {
  return dictionaries[await getLocale()]();
}

export { fill } from "./fill";
