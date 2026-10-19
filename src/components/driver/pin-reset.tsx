"use client";

import { useActionState } from "react";
import { Phone } from "lucide-react";
import { Spinner } from "@/components/atoms/spinner";
import { requestPinCodeAction, resetPinAction } from "@/server/auth-actions";

type Labels = {
  phone: string;
  sendCode: string;
  codeSent: string;
  noRealSms: string;
  code: string;
  newPin: string;
  savePin: string;
  codeInvalid: string;
  missingPin: string;
};

const field = "h-14 w-full rounded-2xl border bg-surface px-4 text-start text-subtitle font-normal tracking-wide";
const submit =
  "flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-solid text-subtitle text-on-brand disabled:opacity-50";

// Forgot PIN: phone number → code by SMS → code + new PIN. On success the
// server sends the driver back to sign-in.
export function PinReset({ lang, labels }: { lang: string; labels: Labels }) {
  const [sent, request, sending] = useActionState(requestPinCodeAction, undefined);
  const [result, reset, saving] = useActionState(resetPinAction, undefined);

  if (!sent?.done) {
    return (
      <form action={request} className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="font-medium">{labels.phone}</span>
          <span className="relative">
            <Phone className="pointer-events-none absolute start-3 top-1/2 icon-size-lg -translate-y-1/2 icon-tertiary" />
            <input
              key={sent?.phone ?? ""}
              defaultValue={sent?.phone}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="05x xxx xxxx"
              className={`${field} ps-12`}
            />
          </span>
        </label>
        {sent?.error && (
          <p role="alert" className="rounded-2xl bg-danger-solid/10 px-4 py-3 text-danger">
            {labels.missingPin}
          </p>
        )}
        <button type="submit" disabled={sending} aria-busy={sending} className={submit}>
          {sending && <Spinner size="lg" decorative />}
          {labels.sendCode}
        </button>
      </form>
    );
  }

  return (
    <form action={reset} className="flex flex-col gap-5">
      <p role="status" className="rounded-2xl bg-neutral-subtle px-4 py-3 text-body">
        {labels.codeSent} <span className="text-tertiary">{labels.noRealSms}</span>
      </p>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="phone" value={sent.phone ?? ""} />
      <label className="flex flex-col gap-2">
        <span className="font-medium">{labels.code}</span>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-medium">{labels.newPin}</span>
        <input name="pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} dir="ltr" className={field} />
      </label>
      {result?.error && (
        <p role="alert" className="rounded-2xl bg-danger-solid/10 px-4 py-3 text-danger">
          {result.error === "invalid" ? labels.codeInvalid : labels.missingPin}
        </p>
      )}
      <button type="submit" disabled={saving} aria-busy={saving} className={submit}>
        {saving && <Spinner size="lg" decorative />}
        {labels.savePin}
      </button>
    </form>
  );
}
