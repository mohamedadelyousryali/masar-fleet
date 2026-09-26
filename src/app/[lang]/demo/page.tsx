import Link from "next/link";
import { ArrowUpRight, Languages, Route } from "lucide-react";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { loginAs } from "../actions";
import { ensureSeeded } from "@/server/bootstrap";

// The order a visitor should explore in: the hero scenario starts with ops.
const ROLE_ORDER = ["ops_manager", "dispatcher", "maintenance", "fuel_controller", "owner", "admin"];

export default async function DemoPicker() {
  await ensureSeeded();
  const [t, locale, all] = await Promise.all([
    getDictionary(),
    getLocale(),
    db.select().from(users),
  ]);
  const demoUsers = [...all].sort(
    (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)
  );
  const otherLocale = locale === "ar" ? "en" : "ar";

  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col px-4 py-8 sm:px-8">
      <header className="flex items-center justify-between">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Route className="size-4" />
          </span>
          {t.app.name}
        </Link>
        <Link
          href={`/${otherLocale}/demo`}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <Languages className="size-4" />
          {t.nav.language}
        </Link>
      </header>

      <section className="py-16 sm:py-24">
        <p className="mb-4 text-sm font-medium text-primary">{t.app.tagline}</p>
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
            <form key={u.id} action={loginAs.bind(null, u.id, locale)}>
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
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-primary rtl:-scale-x-100" />
              </button>
            </form>
          ))}
          <Link
            href={`/${locale}/driver/login`}
            className="group flex w-full items-start justify-between gap-4 rounded-xl border border-dashed bg-card p-4 text-start transition hover:border-primary/50 hover:shadow-sm"
          >
            <span>
              <span className="block font-medium">{locale === "ar" ? "السائق (تطبيق الجوال)" : "Driver (mobile app)"}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                {locale === "ar" ? "الرحلات والرسائل والبلاغات، بخمس لغات" : "Trips, messages and reports, in five languages"}
              </span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-primary rtl:-scale-x-100" />
          </Link>
        </div>
      </section>

      <footer className="mt-auto pt-16 text-xs text-muted-foreground">{t.app.simulated}</footer>
    </main>
  );
}
