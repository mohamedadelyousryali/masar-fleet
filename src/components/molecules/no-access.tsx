import Link from "next/link";
import { House, Lock } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { getCurrentUser } from "@/lib/session";

// A page the user's role can't open (deep link, old bookmark): say so kindly,
// inside the app shell, with the way back to their own Home.
export async function NoAccess() {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  const home = user ? ROLE_HOME[user.role] : "login";
  return (
    <div className="grid place-items-center rounded-xl border border-dashed py-20 text-center">
      <Lock className="icon-size-xl icon-tertiary" />
      <h1 className="mt-3 font-medium">{t.access.title}</h1>
      <p className="mt-1 max-w-sm text-body text-tertiary">
        {user ? fill(t.access.body, { role: t.roles[user.role] }) : t.access.bodySignedOut}
      </p>
      <Link prefetch={false} href={`/${locale}/${home}`} className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-4" })}>
        <House className="icon-size-md" />
        {t.access.home}
      </Link>
    </div>
  );
}

// One line above a page the role can see but not change.
export async function ViewOnlyNote() {
  const t = await getDictionary();
  return (
    <p className="mb-6 flex items-center gap-2 rounded-lg bg-neutral-subtle px-3 py-2 text-body text-tertiary">
      <Lock className="icon-size-md shrink-0" />
      {t.access.viewOnly}
    </p>
  );
}
