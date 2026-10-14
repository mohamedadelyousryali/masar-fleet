import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/brand/logo";
import { ArrowUpRight, Languages } from "lucide-react";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { DEMO_ACCOUNTS } from "@/db/demo-credentials";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { isDemoMode } from "@/lib/env";
import { demoSignInAction } from "@/server/auth-actions";
import { ensureCredentials } from "@/server/bootstrap";

// One card per office role, in the order a visitor should explore them.
const ORDER: string[] = DEMO_ACCOUNTS.map((a) => a.id);

export default async function DemoPicker({ searchParams }: PageProps<"/[lang]/demo">) {
  // Passwordless sign-in exists only in demo mode (DEMO_MODE=true).
  if (!isDemoMode()) notFound();
  await ensureCredentials();
  const [t, locale, found, sp] = await Promise.all([
    getDictionary(),
    getLocale(),
    db.select().from(users).where(inArray(users.id, ORDER)),
    searchParams,
  ]);
  const demoUsers = found.filter((u) => u.active).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  // A deep link that sent the visitor to sign in: the demo returns there too.
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const otherLocale = locale === "ar" ? "en" : "ar";

  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col px-4 py-8 sm:px-8">
      <header className="flex items-center justify-between">
        <Link prefetch={false} href={`/${locale}`} className="flex items-center gap-2 font-semibold">
          <LogoMark />
          {t.app.name}
        </Link>
        <Link prefetch={false}
          href={`/${otherLocale}/demo`}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <Languages className="size-4" />
          {t.nav.language}
        </Link>
      </header>

      <section className="py-16 sm:py-24">
        <p className="mb-4 text-sm font-medium text-brand-text">{t.app.tagline}</p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          {t.landing.title}
        </h1>
        <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
          {t.landing.subtitle}
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">{t.landing.pickRole}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.landing.pickRoleHint}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {demoUsers.map((u) => (
            <form key={u.id} action={demoSignInAction.bind(null, u.id, locale, next)}>
              <button
                type="submit"
                className="group flex w-full items-start justify-between gap-4 rounded-xl border bg-card p-4 text-start transition hover:border-primary/50 hover:shadow-sm"
              >
                <span>
                  <span className="block font-medium">{t.roles[u.role]}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {t.roleHints[u.role]}
                  </span>
                  <span className="mt-3 block text-xs text-muted-foreground">
                    {locale === "ar" ? u.nameAr : u.nameEn}
                  </span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand-text rtl:-scale-x-100" />
              </button>
            </form>
          ))}
          <Link prefetch={false}
            href={`/${locale}/driver/login`}
            className="group flex w-full items-start justify-between gap-4 rounded-xl border border-dashed bg-card p-4 text-start transition hover:border-primary/50 hover:shadow-sm"
          >
            <span>
              <span className="block font-medium">{locale === "ar" ? "السائق (تطبيق الجوال)" : "Driver (mobile app)"}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                {locale === "ar" ? "الرحلات والرسائل والبلاغات، بخمس لغات" : "Trips, messages and reports, in five languages"}
              </span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand-text rtl:-scale-x-100" />
          </Link>
        </div>
      </section>

      <footer className="mt-auto pt-16 text-xs text-muted-foreground">{t.app.simulated}</footer>
    </main>
  );
}
