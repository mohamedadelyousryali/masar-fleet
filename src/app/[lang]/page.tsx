import { Readex_Pro } from "next/font/google";
import { redirect } from "next/navigation";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { LANDING } from "@/i18n/landing";
import { MasarLanding } from "@/components/landing/masar-landing";
import { afterSignIn } from "@/lib/auth/role-home";
import { isDemoMode } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";

// Display face for the brand: geometric, modern Arabic.
const display = Readex_Pro({
  variable: "--font-display",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

// The marketing page; the role picker that used to live here is now
// /[lang]/demo. Someone already signed in goes straight to their work.
export default async function Landing() {
  const [locale, t, user] = await Promise.all([getLocale(), getDictionary(), getCurrentUser()]);
  if (user) redirect(afterSignIn(locale, user.role));
  return (
    <div className={display.variable}>
      <MasarLanding locale={locale} t={LANDING[locale]} appName={t.app.name} demoMode={isDemoMode()} />
    </div>
  );
}
