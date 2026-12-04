import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/molecules/card";
import { PasswordForm } from "@/components/settings/account-forms";
import { getDictionary } from "@/i18n/dictionary";

export default async function PasswordPage() {
  const t = await getDictionary();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.nav.password}</CardTitle>
        <CardDescription>{t.settings.password.desc}</CardDescription>
      </CardHeader>
      <CardContent>
        <PasswordForm t={t.settings} />
      </CardContent>
    </Card>
  );
}
