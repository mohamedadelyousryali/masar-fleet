import Link from "next/link";
import { ArrowLeft, Truck } from "lucide-react";
import { PinReset } from "@/components/driver-app/pin-reset";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";

// Forgot PIN (docs/ux/sign-in-and-roles.md, driver sign-in): a code by SMS to
// the registered phone, then a new PIN. This also lifts the lock after 5 wrong PINs.
export default async function ForgotPin() {
  const lang = await getRootLocale();
  const t = driverDictionaries[lang];
  return (
    <main className="flex flex-1 flex-col gap-6 p-5">
      <div className="flex items-center gap-2 pt-4 text-lg font-semibold">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Truck className="size-5" />
        </span>
        {t.appName}
      </div>
      <div>
        <h1 className="text-2xl font-semibold">{t.forgotTitle}</h1>
        <p className="mt-1 text-muted-foreground">{t.forgotHint}</p>
      </div>
      <PinReset
        lang={lang}
        labels={{
          phone: t.phone,
          sendCode: t.sendCode,
          codeSent: t.codeSent,
          noRealSms: t.noRealSms,
          code: t.code,
          newPin: t.newPin,
          savePin: t.savePin,
          codeInvalid: t.codeInvalid,
          missingPin: t.missingPin,
        }}
      />
      <Link prefetch={false} href={`/${lang}/driver/login`} className="flex items-center gap-2 self-start text-brand-text hover:underline">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t.backToSignIn}
      </Link>
    </main>
  );
}
