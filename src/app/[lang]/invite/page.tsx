import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";
import { inviteForToken } from "@/db/queries/users";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";

// Where the invite email's link lands: set a password and go to work.
// An expired or used link says so, and who to ask.
export default async function InvitePage({ searchParams }: PageProps<"/[lang]/invite">) {
  const [t, locale, sp] = await Promise.all([getDictionary(), getLocale(), searchParams]);
  const token = typeof sp.token === "string" ? sp.token : "";
  const found = await inviteForToken(token);
  const ti = t.invitePage;
  const ta = t.auth;
  return (
    <AuthShell
      locale={locale}
      appName={t.app.name}
      languageLabel={t.nav.language}
      switchHref={`/${locale === "ar" ? "en" : "ar"}/invite?token=${encodeURIComponent(token)}`}
    >
      <h1 className="text-2xl font-semibold tracking-tight">{ti.title}</h1>
      {found ? (
        <>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            {fill(ti.subtitle, {
              inviter: (locale === "ar" ? found.inviterAr : found.inviterEn) ?? t.app.name,
              role: t.roles[found.invite.role],
            })}
          </p>
          <AcceptInviteForm
            locale={locale}
            token={token}
            email={found.invite.email}
            labels={{
              email: ti.email,
              newPassword: ta.newPassword,
              confirmPassword: ta.confirmPassword,
              submit: ti.submit,
              errors: { short: ta.errors.short, mismatch: ta.errors.mismatch, expired: ti.expired, alreadyUser: ti.alreadyUser },
            }}
          />
        </>
      ) : (
        <p role="alert" className="mt-6 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {ti.expired}
        </p>
      )}
      <Link prefetch={false} href={`/${locale}/login`} className="mt-6 text-center text-sm text-brand-text hover:underline">
        {ta.backToSignIn}
      </Link>
    </AuthShell>
  );
}
