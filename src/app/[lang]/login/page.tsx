import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck, FlaskConical } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/db/demo-credentials";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { afterSignIn } from "@/lib/auth/role-home";
import { isDemoMode } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/login">) {
  const [t, locale, user, sp] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), searchParams]);
  // A deep link that sent the user here: go back to it after sign-in.
  const next = typeof sp.next === "string" ? sp.next : "";
  if (user) redirect(afterSignIn(locale, user.role, next));
  const ta = t.auth;
  const other = locale === "ar" ? "en" : "ar";
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <AuthShell locale={locale} appName={t.app.name} languageLabel={t.nav.language} switchHref={`/${other}/login${keepNext}`}>
      <h1 className="text-heading tracking-tight">{ta.title}</h1>
      <p className="mt-1 mb-6 text-body text-tertiary">{ta.subtitle}</p>
      {sp.reset === "1" && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-lg bg-success-solid/10 px-3 py-2 text-body text-success">
          <CircleCheck className="icon-size-md shrink-0" />
          {ta.resetDone}
        </p>
      )}
      {sp.inactive === "1" && (
        <p role="alert" className="mb-4 rounded-lg bg-danger-solid/10 px-3 py-2 text-body text-danger">
          {ta.signedOutInactive}
        </p>
      )}
      {next && sp.reset !== "1" && (
        <p role="status" className="mb-4 rounded-lg bg-neutral-subtle px-3 py-2 text-body text-tertiary">
          {ta.returnHint}
        </p>
      )}
      <SignInForm
        locale={locale}
        next={next}
        labels={{
          email: ta.email,
          password: ta.password,
          submit: ta.submit,
          forgot: ta.forgot,
          showPassword: ta.showPassword,
          hidePassword: ta.hidePassword,
          errors: ta.errors,
        }}
      />
      {isDemoMode() && (
        <>
          <Link prefetch={false}
            href={`/${locale}/demo${keepNext}`}
            className="mt-6 flex items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-3 text-body-strong hover:bg-neutral-subtle"
          >
            <FlaskConical className="icon-size-md" />
            {ta.orDemo}
          </Link>
          {/* Portfolio demo: the test accounts are listed so a reviewer can try the real sign-in. */}
          <details className="mt-4 rounded-lg bg-neutral-subtle/50 px-3 py-2 text-caption text-tertiary">
            <summary className="cursor-pointer font-medium">{ta.demoAccounts}</summary>
            <p className="mt-2">
              {ta.demoAccountsHint}{" "}
              <code dir="ltr" className="rounded-xs bg-surface px-1">
                {DEMO_PASSWORD}
              </code>
            </p>
            <ul dir="ltr" className="mt-1 grid grid-cols-2 gap-x-3 font-mono">
              {DEMO_ACCOUNTS.map((a) => (
                <li key={a.id}>{a.email}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </AuthShell>
  );
}
