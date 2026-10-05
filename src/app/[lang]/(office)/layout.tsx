import { OfficeSidebar } from "@/components/layout/office-sidebar";
import { DemoControls } from "@/components/layout/demo-controls";
import { LivePulse } from "@/components/layout/live-pulse";
import { SidebarAutoCollapse } from "@/components/layout/sidebar-auto-collapse";
import { AppToaster } from "@/components/layout/app-toaster";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { sidebarCounts } from "@/db/queries/ops";
import { listUntakenEmergencies } from "@/db/queries/emergencies";
import { EmergencyBanner } from "@/components/incidents/emergency-banner";
import { EMERGENCY_ROLES } from "@/domain/incident/sos";
import { fill } from "@/i18n/fill";
import { requestNow } from "@/lib/format";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { redirectToSignIn } from "@/lib/auth/guard";
import { MODULES, canView } from "@/lib/auth/permissions";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { signOutAction } from "@/server/auth-actions";

export default async function OfficeLayout({ children }: LayoutProps<"/[lang]">) {
  const [t, locale, user, counts] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), sidebarCounts()]);
  // Not signed in → the sign-in page (which also offers the demo), and back
  // to the requested page afterwards.
  if (!user) return redirectToSignIn(locale);

  // SOS / hard impact: the Ops Manager and the Dispatcher see it together on
  // every page until someone takes it; the Admin once it has escalated.
  const now = requestNow();
  const emergencies = (await listUntakenEmergencies()).filter(
    (e) => EMERGENCY_ROLES.includes(user.role) || (user.role === "admin" && e.incident.escalationLevel > 0)
  );
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const te = t.incidents.emergency;

  return (
    <SidebarProvider>
      <OfficeSidebar
        locale={locale}
        labels={t.nav}
        appName={t.app.name}
        userName={locale === "ar" ? user.nameAr : user.nameEn}
        roleLabel={t.roles[user.role]}
        home={ROLE_HOME[user.role]}
        modules={MODULES.filter((m) => canView(user.role, m))}
        counts={counts}
        onLogout={signOutAction.bind(null, locale)}
      />
      {/* min-w-0: let wide tables scroll inside their card instead of stretching the page */}
      <SidebarInset className="min-w-0">
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ms-1" />
          <span className="ms-auto hidden rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground sm:inline">
            {t.app.simulated}
          </span>
          <DemoControls locale={locale} labels={t.demo} />
        </header>
        <EmergencyBanner
          locale={locale}
          items={emergencies.map((e) => ({
            id: e.incident.id,
            title: fill(te.banner, {
              driver: e.driver ? name(e.driver) : t.alertType[e.incident.primaryType],
              plate: `${e.vehicle.plateLetters} ${e.vehicle.plateNumber}`,
            }),
            detail: e.answer ? te.answer[e.answer as keyof typeof te.answer] ?? "" : t.alertType[e.incident.primaryType],
            secondsLeft: Math.round((e.incident.openedAt.getTime() + e.incident.slaMinutes * 60_000 - now) / 1000),
          }))}
          labels={{ take: t.incidents.acknowledge, open: te.open, takeWithin: te.takeWithin, overdue: te.overdue }}
        />
        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </SidebarInset>
      <LivePulse />
      <SidebarAutoCollapse />
      <AppToaster rtl={locale === "ar"} />
    </SidebarProvider>
  );
}
