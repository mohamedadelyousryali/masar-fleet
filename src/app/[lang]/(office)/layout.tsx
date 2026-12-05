import { OfficeSidebar } from "@/components/layout/office-sidebar";
import { HEADER_ACTIONS_ID, HEADER_TITLE_ID, PendingTitle } from "@/components/atoms/header-actions";
import { LivePulse } from "@/components/layout/live-pulse";
import { SidebarAutoCollapse } from "@/components/layout/sidebar-auto-collapse";
import { AppToaster } from "@/components/layout/app-toaster";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/organisms/sidebar";
import { sidebarCounts } from "@/db/queries/ops";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser, sessionWasDeactivated } from "@/lib/session";
import { listUntakenEmergencies } from "@/db/queries/emergencies";
import { EmergencyBanner } from "@/components/incidents/emergency-banner";
import { EMERGENCY_ROLES } from "@/domain/incident/sos";
import { redirectToSignIn } from "@/lib/auth/guard";
import { SIDEBAR_MODULES, canView } from "@/lib/auth/permissions";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { isDemoMode } from "@/lib/env";
import { THEME_COOKIE, isTheme } from "@/lib/theme";
import { signOutAction } from "@/server/auth-actions";
import { NotificationBell, type BellItem } from "@/components/layout/notification-bell";
import { isCriticalKind, listNotifications, unreadSummary } from "@/server/notifications";
import { formatAgo, requestNow } from "@/lib/format";
import { plateText } from "@/components/atoms/plate-number";

export default async function OfficeLayout({ children }: LayoutProps<"/[lang]">) {
  const [t, locale, user, counts] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), sidebarCounts()]);
  // Deactivated while signed in → signed out, and told why.
  if (!user && (await sessionWasDeactivated())) redirect(`/api/signed-out?locale=${locale}`);
  // Not signed in → the sign-in page (which also offers the demo), and back
  // to the requested page afterwards.
  if (!user) return redirectToSignIn(locale);
  const jar = await cookies();
  const theme = jar.get(THEME_COOKIE)?.value;
  // The sidebar's own cookie: a folded sidebar stays folded after a refresh.
  const sidebarOpen = jar.get("sidebar_state")?.value !== "false";
  const [notes, unread] = await Promise.all([listNotifications(user.id), unreadSummary(user.id)]);
  const now = requestNow();
  const kindLabel = (kind: string) => t.notifications.kinds[kind as keyof typeof t.notifications.kinds] ?? kind;
  // Incident rows link to the incident; work-order rows (wo_*) to the order.
  // Document rows (doc_due_*) to the document.
  const bellItems: BellItem[] = notes.map((r) => {
    const { type, notification: n, plate, by } = r;
    const plateTxt = plate ? plateText(plate.letters, plate.number, locale) : "";
    return {
    id: n.id,
    target: r.type === "incident" ? { type, id: r.incident.id } : r.type === "work_order" ? { type, id: r.workOrder.id } : { type, id: r.document.id },
    title:
      r.type === "incident"
        ? `INC-${r.incident.number} · ${t.alertType[r.incident.primaryType]}`
        : r.type === "work_order"
          ? `WO-${r.workOrder.number}${plateTxt ? ` · ${plateTxt}` : ""}`
          : `${t.documentType[r.document.type]} · ${r.driver ? (locale === "ar" ? r.driver.nameAr : r.driver.nameEn) : plateTxt}`,
    kind: n.kind === "assigned" && by ? fill(t.notifications.assignedBy, { name: locale === "ar" ? by.nameAr : by.nameEn }) : kindLabel(n.kind),
    critical: isCriticalKind(n.kind),
    push: n.push,
    ago: formatAgo(n.createdAt, locale, now),
    read: !!n.readAt,
    };
  });

  // SOS / hard impact: the Ops Manager and the Dispatcher see it together on
  // every page until someone takes it; the Admin once it has escalated.
  const emergencies = (await listUntakenEmergencies()).filter(
    (e) => EMERGENCY_ROLES.includes(user.role) || (user.role === "admin" && e.incident.escalationLevel > 0)
  );
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const te = t.incidents.emergency;

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <OfficeSidebar
        locale={locale}
        labels={t.nav}
        menuLabels={t.nameMenu}
        // Demo controls: demo mode and admins only (the actions check it too).
        demoLabels={isDemoMode() && (user.role === "admin" || user.role === "ops_manager") ? t.demo : undefined}
        theme={isTheme(theme) ? theme : "light"}
        appName={t.app.name}
        userName={locale === "ar" ? user.nameAr : user.nameEn}
        roleLabel={t.roles[user.role]}
        home={ROLE_HOME[user.role]}
        modules={SIDEBAR_MODULES.filter((m) => canView(user.role, m))}
        counts={counts}
        onLogout={signOutAction.bind(null, locale)}
      />
      {/* min-w-0: let wide tables scroll inside their card instead of stretching the page */}
      <SidebarInset className="h-svh min-w-0 overflow-hidden bg-page tablet:h-[calc(100svh-1rem)] tablet:border tablet:border-default tablet:shadow-none">
        <header data-print="hide" className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
          <SidebarTrigger className="-ms-1" />
          <div id={HEADER_TITLE_ID} className="peer flex min-w-0 shrink items-center" />
          <PendingTitle />
          <span className="ms-auto" />
          {/* Page actions portal in here; the divider sets them apart from the global bell. */}
          <div id={HEADER_ACTIONS_ID} className="me-1 flex items-center gap-2 border-e pe-3 empty:hidden" />
          <NotificationBell
            locale={locale}
            items={bellItems}
            unread={unread}
            labels={{ title: t.notifications.title, empty: t.notifications.empty, markAll: t.notifications.markAll, push: t.notifications.push, close: t.notifications.close }}
          />
        </header>
        <EmergencyBanner
          locale={locale}
          meId={user.id}
          items={emergencies.map((e) => ({
            id: e.incident.id,
            title: fill(te.banner, {
              driver: e.driver ? name(e.driver) : t.alertType[e.incident.primaryType],
              plate: `${e.vehicle.plateLetters} ${e.vehicle.plateNumber}`,
            }),
            detail: e.answer ? te.answer[e.answer as keyof typeof te.answer] ?? "" : t.alertType[e.incident.primaryType],
            secondsLeft: Math.round((e.incident.openedAt.getTime() + e.incident.slaMinutes * 60_000 - now) / 1000),
          }))}
          labels={{ take: t.incidents.assign.assignToMe, open: te.open, takeWithin: te.takeWithin, overdue: te.overdue, taken: t.incidents.assign.taken }}
        />
        {/* The content area scrolls, not the window, so a page can pin a table to the height left. */}
        <div data-print="flow" className="layout-page min-h-0 flex-1 overflow-y-auto">{children}</div>
      </SidebarInset>
      <LivePulse />
      <SidebarAutoCollapse />
      <AppToaster rtl={locale === "ar"} />
    </SidebarProvider>
  );
}
