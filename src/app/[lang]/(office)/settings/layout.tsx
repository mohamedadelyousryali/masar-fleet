import { PageHeader } from "@/components/organisms/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { canView } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/session";

// Settings, opened from the name menu. Account is everyone's; Workspace
// (alert rules, branches) only shows for roles the permissions table lets
// in, and each workspace page checks again on the server.
export default async function SettingsLayout({ children }: LayoutProps<"/[lang]/settings">) {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  const ts = t.settings;
  const groups = [
    {
      label: ts.groups.account,
      items: [
        { href: "profile", label: ts.nav.profile },
        { href: "notifications", label: ts.nav.notifications },
        { href: "password", label: ts.nav.password },
      ],
    },
    ...(user && canView(user.role, "workspace")
      ? [
          {
            label: ts.groups.workspace,
            items: [
              { href: "alert-rules", label: ts.nav.alertRules },
              { href: "branches", label: ts.nav.branches },
              { href: "workshops", label: ts.nav.workshops },
            ],
          },
        ]
      : []),
  ];
  return (
    <>
      <PageHeader title={ts.title} />
      <div className="grid gap-6 tablet:grid-cols-[12rem_minmax(0,1fr)]">
        <SettingsNav locale={locale} groups={groups} />
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
