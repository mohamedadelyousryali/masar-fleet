import { redirect } from "next/navigation";
import { BottomNav } from "@/components/driver-app/bottom-nav";
import { ChangeCard } from "@/components/driver-app/change-card";
import { SafetyCheck, SosButton } from "@/components/driver-app/safety-check";
import { LivePulse } from "@/components/layout/live-pulse";
import { AppToaster } from "@/components/layout/app-toaster";
import { getDriverHome } from "@/db/queries/ops";
import { SPEECH_LANG, TEMPLATE_ICON, isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriverPage } from "@/lib/auth/guard";
import { OFFICE_SOS_NUMBER } from "@/integrations/sms";
import { driverSafetyState } from "@/server/sos";

export default async function DriverAppLayout({ children }: LayoutProps<"/[lang]/driver">) {
  const lang = await getRootLocale();
  // Not signed in → driver sign-in, then back to the page that was opened.
  const driver = await requireDriverPage(lang);
  // The app always speaks the driver's own language.
  if (driver.language !== lang) redirect(`/${driver.language}/driver`);
  const t = driverDictionaries[lang];
  const [home, safety] = await Promise.all([getDriverHome(driver.id), driverSafetyState(driver.id)]);
  const card = home.pendingCard;
  const arabicScript = lang === "ar" || lang === "ur";

  return (
    <>
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">{t.appName}</span>
        {/* SOS: opens "Are you OK?" right here, even without internet. */}
        <SosButton label={t.sos} />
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
      {/* "Are you OK?" after SOS, Accident or a hard impact (Flow 5): above everything else. */}
      <SafetyCheck
        state={
          safety && {
            id: safety.check.id,
            trigger: safety.check.trigger === "hard_impact" ? "hard_impact" : "sos",
            answer: safety.check.answer,
            secondsLeft: safety.secondsLeft,
            closed: !!safety.check.closedAt,
            takenBy: safety.incident?.nameEn ? (arabicScript ? safety.incident.nameAr : safety.incident.nameEn) : null,
            incidentOpen: !!safety.incident && safety.incident.status !== "closed",
          }
        }
        t={t}
        speechLang={SPEECH_LANG[driver.language]}
        rtl={isRtl(driver.language)}
        sms={{
          to: OFFICE_SOS_NUMBER,
          driverName: driver.nameEn,
          plate: home.vehicle ? `${home.vehicle.plateLetters} ${home.vehicle.plateNumber}` : "",
        }}
      />
      {/* New messages and reassignments show up within seconds */}
      <LivePulse intervalMs={5000} scope="driver" />
      <AppToaster rtl={isRtl(driver.language)} />
    </>
  );
}
