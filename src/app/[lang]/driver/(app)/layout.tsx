import { redirect } from "next/navigation";
import { Siren } from "lucide-react";
import { BottomNav } from "@/components/driver/bottom-nav";
import { ChangeCard } from "@/components/driver/change-card";
import { LivePulse } from "@/components/layout/live-pulse";
import { getDriverHome } from "@/db/queries/ops";
import { SPEECH_LANG, TEMPLATE_ICON, isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { getCurrentDriver } from "@/lib/session";

export default async function DriverAppLayout({ children }: LayoutProps<"/[lang]/driver">) {
  const [lang, driver] = await Promise.all([getRootLocale(), getCurrentDriver()]);
  if (!driver) redirect(`/${lang}/driver/login`);
  // The app always speaks the driver's own language.
  if (driver.language !== lang) redirect(`/${driver.language}/driver`);
  const t = driverDictionaries[lang];
  const home = await getDriverHome(driver.id);
  const card = home.pendingCard;

  return (
    <>
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">{t.appName}</span>
        {/* SOS: always visible. Opens the safety screen; calling is a deliberate second tap. */}
        <a href={`/${lang}/driver/report?c=accident`} className="flex items-center gap-1.5 rounded-full bg-status-danger px-3 py-1.5 text-sm font-semibold text-white">
          <Siren className="size-4" />
          {t.sos}
        </a>
      </header>
      <main className="flex-1 p-4">{children}</main>
      <BottomNav lang={lang} labels={{ today: t.today, report: t.report, messages: t.messages, me: t.me }} />
      {card && card.templateKey && (
        <ChangeCard
          messageId={card.id}
          text={renderTemplate(card.templateKey as TemplateKey, driver.language, card.params)}
          icon={TEMPLATE_ICON[card.templateKey as TemplateKey]}
          speechLang={SPEECH_LANG[driver.language]}
          rtl={isRtl(driver.language)}
          labels={{ important: t.important, understood: t.understood, listen: t.listen }}
        />
      )}
      {/* New messages and reassignments show up within seconds */}
      <LivePulse intervalMs={5000} scope="driver" />
    </>
  );
}
