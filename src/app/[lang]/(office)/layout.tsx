import { OfficeSidebar } from "@/components/layout/office-sidebar";
import { DemoControls } from "@/components/layout/demo-controls";
import { LivePulse } from "@/components/layout/live-pulse";
import { SidebarAutoCollapse } from "@/components/layout/sidebar-auto-collapse";
import { AppToaster } from "@/components/layout/app-toaster";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { NotificationBell } from "@/components/layout/notification-bell";
import { sidebarCounts } from "@/db/queries/ops";
import { listUnreadNotifications } from "@/db/queries/notifications";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo } from "@/lib/format";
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
  const unread = await listUnreadNotifications(user.id);
  const bell = unread.map((n) => ({
    id: n.id,
    ago: formatAgo(n.createdAt, locale),
    text: fill(t.notifications.assigned, {
      actor: n.by ? (locale === "ar" ? n.by.nameAr : n.by.nameEn) : t.events.system,
      number: String(n.data.number ?? ""),
      type: t.alertType[n.data.type as keyof typeof t.alertType] ?? "",
    }),
  }));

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
          <NotificationBell locale={locale} items={bell} labels={t.notifications} />
          <DemoControls locale={locale} labels={t.demo} />
        </header>
        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </SidebarInset>
      <LivePulse />
      <SidebarAutoCollapse />
      <AppToaster rtl={locale === "ar"} />
    </SidebarProvider>
  );
}
