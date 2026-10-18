import { Check } from "lucide-react";
import { getDriverHome } from "@/db/queries/ops";
import { isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriver } from "@/lib/session";

export default async function DriverMessages() {
  const [lang, driver] = await Promise.all([getRootLocale(), requireDriver()]);
  const t = driverDictionaries[lang];
  const home = await getDriverHome(driver.id);
  const time = (d: Date) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : lang, { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" }).format(d);

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-title">{t.messages}</h1>
      {home.messages.length === 0 && <p className="text-tertiary">{t.noMessages}</p>}
      {home.messages.map((m) => (
        <div key={m.id} className="rounded-2xl bg-neutral-subtle p-4">
          {m.templateKey ? (
            <p dir={isRtl(driver.language) ? "rtl" : "ltr"} className="text-subtitle font-normal">
              {renderTemplate(m.templateKey as TemplateKey, driver.language, m.params)}
            </p>
          ) : (
            <>
              <p dir="auto" className="text-subtitle font-normal">
                {m.body}
              </p>
              <p className="mt-1 text-caption text-tertiary">{t.notTranslated}</p>
            </>
          )}
          <p className="mt-2 flex items-center gap-1 text-caption text-tertiary" dir="ltr">
            {time(m.createdAt)}
            {m.acknowledgedAt && <Check className="icon-size-sm icon-success" />}
          </p>
        </div>
      ))}
    </div>
  );
}
