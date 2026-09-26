import { Readex_Pro } from "next/font/google";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { LANDING } from "@/i18n/landing";
import { MasarLanding } from "@/components/landing/masar-landing";

// Display face for the brand: geometric, modern Arabic.
const display = Readex_Pro({
  variable: "--font-display",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

// The marketing page. It never touches the database, so it's fast; the
// role picker that used to live here is now /[lang]/demo.
export default async function Landing() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <div className={display.variable}>
      <MasarLanding locale={locale} t={LANDING[locale]} appName={t.app.name} />
    </div>
  );
}
