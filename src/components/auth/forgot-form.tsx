"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { requestResetAction } from "@/server/auth-actions";

export function ForgotForm({
  locale,
  labels,
}: {
  locale: string;
  labels: { email: string; sendLink: string; linkSent: string; demoNoEmail: string; errors: Record<string, string> };
}) {
  const [state, action, pending] = useActionState(requestResetAction, undefined);
  if (state?.done) {
    return (
      <div role="status" className="rounded-lg bg-success-solid/10 p-4 text-body">
        <MailCheck className="mb-2 icon-size-lg icon-success" />
        <p>{labels.linkSent}</p>
        <p className="mt-2 text-caption text-tertiary">{labels.demoNoEmail}</p>
      </div>
    );
  }
  const error = state?.error ? labels.errors[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <label className="flex flex-col gap-1.5 text-body">
        <span className="font-medium">{labels.email}</span>
        <input name="email" type="email" autoComplete="email" dir="ltr" required aria-invalid={!!error} className="h-11 rounded-lg border bg-surface px-3 text-start" />
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-solid/10 px-3 py-2 text-body text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending} aria-busy={pending}>
        {pending && <Spinner decorative />}
        {labels.sendLink}
      </Button>
    </form>
  );
}
