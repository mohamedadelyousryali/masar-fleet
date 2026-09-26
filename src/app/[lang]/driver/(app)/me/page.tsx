import { getDriverHome } from "@/db/queries/ops";
import { daysUntil } from "@/domain/compliance/expiry";
import { driverSignOutAction } from "@/server/auth-actions";
import { fill } from "@/i18n/fill";
import { getRootLocale } from "@/i18n/dictionary";
import { LANGUAGE_NAMES, driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriver } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function DriverMe() {
  const [lang, driver] = await Promise.all([getRootLocale(), requireDriver()]);
  const t = driverDictionaries[lang];
  const home = await getDriverHome(driver.id);
  const arabicScript = lang === "ar" || lang === "ur";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xl font-semibold">{arabicScript ? driver.nameAr : driver.nameEn}</p>
        <p className="text-muted-foreground" dir="ltr">
          {driver.phone}
        </p>
      </div>

      <section>
        <h2 className="mb-2 font-semibold">{t.documents}</h2>
        <ul className="flex flex-col gap-2">
          {home.documents.map((d) => {
            const days = daysUntil(d.expiresAt);
            return (
              <li key={d.id} className="flex items-center justify-between rounded-xl border p-3">
                <span>{t.documentType[d.type as keyof typeof t.documentType] ?? d.type}</span>
                <span className={cn("text-sm", days < 0 ? "text-status-danger" : days <= 30 ? "text-status-warn-foreground" : "text-muted-foreground")}>
                  {days < 0 ? t.expired : fill(t.expiresIn, { days })}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{t.language}</h2>
        <p className="rounded-xl border p-3">{LANGUAGE_NAMES[driver.language]}</p>
      </section>

      <form action={driverSignOutAction.bind(null, lang)}>
        <button type="submit" className="h-12 w-full rounded-xl border text-muted-foreground">
          {t.logout}
        </button>
      </form>
    </div>
  );
}
