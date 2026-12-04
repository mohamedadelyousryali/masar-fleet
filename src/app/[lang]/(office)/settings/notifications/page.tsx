import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/molecules/card";
import { NotificationsForm } from "@/components/settings/account-forms";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { redirectToSignIn } from "@/lib/auth/guard";
import { getCurrentUser } from "@/lib/session";

export default async function NotificationsPage() {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  if (!user) return redirectToSignIn(locale);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.nav.notifications}</CardTitle>
        <CardDescription>{t.settings.notifications.desc}</CardDescription>
      </CardHeader>
      <CardContent>
        <NotificationsForm initial={{ push: user.notifyPush, inApp: user.notifyInApp }} t={t.settings} />
      </CardContent>
    </Card>
  );
}
