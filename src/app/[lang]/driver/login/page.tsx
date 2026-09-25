import { Truck } from "lucide-react";
import { listDriversForLogin } from "@/db/queries/ops";
import { findHeroVehicle } from "@/server/demo";
import { driverLoginAction } from "@/server/actions";
import { getRootLocale } from "@/i18n/dictionary";
import { LANGUAGE_NAMES, driverDictionaries } from "@/i18n/driver-dictionary";

export default async function DriverLogin() {
  const lang = await getRootLocale();
  const t = driverDictionaries[lang];
  const [rows, hero] = await Promise.all([listDriversForLogin(), findHeroVehicle()]);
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
      <div>
        <h1 className="text-xl font-semibold">{t.demoLogin}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.demoHint}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {sorted.map(({ driver: d }) => (
          <li key={d.id}>
            <form action={driverLoginAction.bind(null, d.id, lang)}>
              <button
                type="submit"
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-start transition hover:border-primary/50 ${
                  d.id === hero?.driver.id ? "border-primary bg-primary/5" : "bg-card"
                }`}
              >
                <span>
                  <span className="block font-medium">{lang === "ar" || lang === "ur" ? d.nameAr : d.nameEn}</span>
                  <span className="text-sm text-muted-foreground">{LANGUAGE_NAMES[d.language]}</span>
                </span>
                {d.id === hero?.driver.id && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">★</span>}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
