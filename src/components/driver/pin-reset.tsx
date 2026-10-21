"use client";

import { useActionState } from "react";
import { Phone } from "lucide-react";
import { Input } from "@/components/atoms/input";
import { Button } from "@/components/atoms/button";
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
          <Input
            size="lg"
            leadingIcon={<Phone />}
            key={sent?.phone ?? ""}
            defaultValue={sent?.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="05x xxx xxxx"
            className="tracking-wide"
          />
        </label>
        {sent?.error && (
          <p role="alert" className="rounded-2xl bg-danger-solid/10 px-4 py-3 text-danger">
            {labels.missingPin}
          </p>
        )}
        <Button type="submit" size="lg" loading={sending}>
          {labels.sendCode}
        </Button>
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
        <Input size="lg" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="tracking-wide" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-medium">{labels.newPin}</span>
        <Input size="lg" name="pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} dir="ltr" className="tracking-wide" />
      </label>
      {result?.error && (
        <p role="alert" className="rounded-2xl bg-danger-solid/10 px-4 py-3 text-danger">
          {result.error === "invalid" ? labels.codeInvalid : labels.missingPin}
        </p>
      )}
      <Button type="submit" size="lg" loading={saving}>
        {labels.savePin}
      </Button>
    </form>
  );
}
