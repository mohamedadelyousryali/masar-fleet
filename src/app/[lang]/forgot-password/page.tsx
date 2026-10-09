import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";
import { getDictionary, getLocale } from "@/i18n/dictionary";

export default async function ForgotPasswordPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const ta = t.auth;
  return (
    <AuthShell locale={locale} appName={t.app.name} languageLabel={t.nav.language} switchHref={`/${locale === "ar" ? "en" : "ar"}/forgot-password`}>
      <h1 className="text-2xl font-semibold tracking-tight">{ta.forgotTitle}</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{ta.forgotSubtitle}</p>
      <ForgotForm locale={locale} labels={{ email: ta.email, sendLink: ta.sendLink, linkSent: ta.linkSent, demoNoEmail: ta.demoNoEmail, errors: ta.errors }} />
      <Link prefetch={false} href={`/${locale}/login`} className="mt-6 text-center text-sm text-brand-text hover:underline">
        {ta.backToSignIn}
      </Link>
    </AuthShell>
  );
}
