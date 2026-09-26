"use client";

import { useActionState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <div role="status" className="rounded-lg bg-status-ok/10 p-4 text-sm">
        <MailCheck className="mb-2 size-5 text-status-ok" />
        <p>{labels.linkSent}</p>
        <p className="mt-2 text-xs text-muted-foreground">{labels.demoNoEmail}</p>
      </div>
    );
  }
  const error = state?.error ? labels.errors[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">{labels.email}</span>
        <input name="email" type="email" autoComplete="email" dir="ltr" required aria-invalid={!!error} className="h-11 rounded-lg border bg-background px-3 text-start" />
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-status-danger/10 px-3 py-2 text-sm text-status-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {labels.sendLink}
      </Button>
    </form>
  );
}
