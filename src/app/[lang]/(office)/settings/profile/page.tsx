import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/molecules/card";
import { ProfileForm } from "@/components/settings/account-forms";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { redirectToSignIn } from "@/lib/auth/guard";
import { getCurrentUser } from "@/lib/session";

export default async function ProfilePage() {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  if (!user) return redirectToSignIn(locale);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.nav.profile}</CardTitle>
        <CardDescription>{t.settings.profile.desc}</CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm initial={{ nameAr: user.nameAr, nameEn: user.nameEn, email: user.email ?? "", phone: user.phone ?? "" }} t={t.settings} />
      </CardContent>
    </Card>
  );
}
