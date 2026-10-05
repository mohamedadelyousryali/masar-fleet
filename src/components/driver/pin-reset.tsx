"use client";

import { useActionState } from "react";
import { Loader2, Phone } from "lucide-react";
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

const field = "h-14 w-full rounded-2xl border bg-background px-4 text-start text-lg tracking-wide";
const submit =
  "flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-50";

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
            <Phone className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              key={sent?.phone ?? ""}
              defaultValue={sent?.phone}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="05x xxx xxxx"
              className={`${field} ps-11`}
            />
          </span>
        </label>
        {sent?.error && (
          <p role="alert" className="rounded-2xl bg-status-danger/10 px-4 py-3 text-status-danger">
            {labels.missingPin}
          </p>
        )}
        <button type="submit" disabled={sending} className={submit}>
          {sending && <Loader2 className="size-5 animate-spin" />}
          {labels.sendCode}
        </button>
      </form>
    );
  }

  return (
    <form action={reset} className="flex flex-col gap-5">
      <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
        {labels.codeSent} <span className="text-muted-foreground">{labels.noRealSms}</span>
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
        <p role="alert" className="rounded-2xl bg-status-danger/10 px-4 py-3 text-status-danger">
          {result.error === "invalid" ? labels.codeInvalid : labels.missingPin}
        </p>
      )}
      <button type="submit" disabled={saving} className={submit}>
        {saving && <Loader2 className="size-5 animate-spin" />}
        {labels.savePin}
      </button>
    </form>
  );
}
