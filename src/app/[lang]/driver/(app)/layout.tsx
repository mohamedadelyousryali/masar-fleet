import { redirect } from "next/navigation";
import { Siren } from "lucide-react";
import { BottomNav } from "@/components/driver/bottom-nav";
import { ChangeCard } from "@/components/driver/change-card";
import { LivePulse } from "@/components/layout/live-pulse";
import { AppToaster } from "@/components/layout/app-toaster";
import { getDriverHome } from "@/db/queries/ops";
import { SPEECH_LANG, TEMPLATE_ICON, isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriverPage } from "@/lib/auth/guard";

export default async function DriverAppLayout({ children }: LayoutProps<"/[lang]/driver">) {
  const lang = await getRootLocale();
  // Not signed in → driver sign-in, then back to the page that was opened.
  const driver = await requireDriverPage(lang);
  // The app always speaks the driver's own language.
  if (driver.language !== lang) redirect(`/${driver.language}/driver`);
  const t = driverDictionaries[lang];
  const home = await getDriverHome(driver.id);
  const card = home.pendingCard;

  return (
    <>
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">{t.appName}</span>
        {/* SOS: always visible and at least 48 px tall, the easiest target on the
            screen. Opens the safety screen; calling is a deliberate second tap. */}
        <a href={`/${lang}/driver/report?c=accident`} className="flex min-h-12 items-center gap-2 rounded-full bg-status-danger px-5 text-base font-bold text-white shadow-sm">
          <Siren className="size-5" />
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
      <AppToaster rtl={isRtl(driver.language)} />
    </>
  );
}
