import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
import { getDictionary, getLocale } from "@/i18n/dictionary";

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[lang]/reset-password">) {
  const [t, locale, sp] = await Promise.all([getDictionary(), getLocale(), searchParams]);
  const ta = t.auth;
  const token = typeof sp.token === "string" ? sp.token : "";
  return (
    <AuthShell locale={locale} appName={t.app.name} languageLabel={t.nav.language} switchHref={`/${locale === "ar" ? "en" : "ar"}/reset-password?token=${token}`}>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">{ta.resetTitle}</h1>
      {token ? (
        <ResetForm locale={locale} token={token} labels={{ newPassword: ta.newPassword, confirmPassword: ta.confirmPassword, savePassword: ta.savePassword, errors: ta.errors }} />
      ) : (
        <p role="alert" className="rounded-lg bg-danger-solid/10 px-3 py-2 text-sm text-danger">
          {ta.errors.expired}
        </p>
      )}
      <Link prefetch={false} href={`/${locale}/login`} className="mt-6 text-center text-sm text-brand hover:underline">
        {ta.backToSignIn}
      </Link>
    </AuthShell>
  );
}
