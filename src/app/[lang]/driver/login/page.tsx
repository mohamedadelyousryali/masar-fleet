import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck, Truck } from "lucide-react";
import { PinSignIn } from "@/components/driver-app/pin-sign-in";
import { DEMO_PIN } from "@/db/demo-credentials";
import { listDriversForLogin } from "@/db/queries/ops";
import { findHeroVehicle } from "@/server/demo";
import { driverDemoSignInAction } from "@/server/auth-actions";
import { driverLocales } from "@/i18n/config";
import { getRootLocale } from "@/i18n/dictionary";
import { LANGUAGE_NAMES, driverDictionaries } from "@/i18n/driver-dictionary";
import { getCurrentDriver } from "@/lib/session";
import { isDemoMode } from "@/lib/env";
import { cn } from "@/lib/utils";

export default async function DriverLogin({ searchParams }: PageProps<"/[lang]/driver/login">) {
  const [lang, current, sp] = await Promise.all([getRootLocale(), getCurrentDriver(), searchParams]);
  if (current) redirect(`/${current.language}/driver`);
  // A deep link into the app that sent the driver here: go back to it after.
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const t = driverDictionaries[lang];
  const demo = isDemoMode();
  const [rows, hero] = demo ? await Promise.all([listDriversForLogin(), findHeroVehicle()]) : [[], null];
  // The hero scenario's driver first: that's who a reviewer should open.
  const sorted = rows
    .filter((r) => r.vehicleId)
    .sort((a, b) => (a.driver.id === hero?.driver.id ? -1 : b.driver.id === hero?.driver.id ? 1 : 0));

  return (
    <main className="flex flex-1 flex-col gap-6 p-5">
      <div className="flex items-center gap-2 pt-4 text-lg font-semibold">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Truck className="size-5" />
        </span>
        {t.appName}
      </div>

      {/* Pick a language first; each name is written in its own script. */}
      <nav aria-label={t.language} className="flex flex-wrap gap-2">
        {driverLocales.map((l) => (
          <Link prefetch={false}
            key={l}
            href={`/${l}/driver/login`}
            lang={l}
            aria-current={l === lang ? "true" : undefined}
            className={cn("rounded-full border px-3 py-1.5 text-sm", l === lang ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
          >
            {LANGUAGE_NAMES[l]}
          </Link>
        ))}
      </nav>

      <h1 className="text-2xl font-semibold">{t.signIn}</h1>
      {sp.reset === "1" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-3 text-success">
          <CircleCheck className="size-5 shrink-0" />
          {t.pinSaved}
        </p>
      )}
      <PinSignIn
        lang={lang}
        next={next}
        labels={{
          phone: t.phone,
          pin: t.pin,
          signInButton: t.signInButton,
          wrongPin: t.wrongPin,
          missingPin: t.missingPin,
          pinLocked: t.pinLocked,
          forgotPin: t.forgotPin,
          deleteDigit: t.deleteDigit,
        }}
      />

      {/* Portfolio demo: open the app as any demo driver without a PIN. */}
      {demo && (
        <details className="rounded-2xl border bg-card p-4">
          <summary className="cursor-pointer font-medium">{t.orDemo}</summary>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            {t.demoHint} {t.pin}: <span dir="ltr" className="font-mono">{DEMO_PIN}</span>
          </p>
          <ul className="flex flex-col gap-2">
            {sorted.map(({ driver: d }) => (
              <li key={d.id}>
                <form action={driverDemoSignInAction.bind(null, d.id, lang)}>
                  <button
                    type="submit"
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-start transition hover:border-primary/50",
                      d.id === hero?.driver.id ? "border-primary bg-brand-subtle" : "bg-background"
                    )}
                  >
                    <span>
                      <span className="block font-medium">{lang === "ar" || lang === "ur" ? d.nameAr : d.nameEn}</span>
                      <span className="text-sm text-muted-foreground">
                        {LANGUAGE_NAMES[d.language]} · <span dir="ltr">{d.phone}</span>
                      </span>
                    </span>
                    {d.id === hero?.driver.id && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">★</span>}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
