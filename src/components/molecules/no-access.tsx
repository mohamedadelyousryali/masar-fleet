import Link from "next/link";
import { House, Lock } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { getCurrentUser } from "@/lib/session";
import { Alert } from "@/components/molecules/alert";
import { EmptyState } from "@/components/molecules/empty-state";

// A page the user's role can't open (deep link, old bookmark): say so kindly,
// inside the app shell, with the way back to their own Home.
export async function NoAccess() {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  const home = user ? ROLE_HOME[user.role] : "login";
  return (
    <EmptyState
      size="lg"
      icon={Lock}
      titleAs="h1"
      title={t.access.title}
      description={user ? fill(t.access.body, { role: t.roles[user.role] }) : t.access.bodySignedOut}
      action={
        <Link prefetch={false} href={`/${locale}/${home}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <House className="icon-size-md" />
          {t.access.home}
        </Link>
      }
    />
  );
}

// One line above a page the role can see but not change.
export async function ViewOnlyNote() {
  const t = await getDictionary();
  return (
    <Alert tone="neutral" icon={<Lock />} className="mb-6">
      {t.access.viewOnly}
    </Alert>
  );
}
