"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { resetPasswordAction } from "@/server/auth-actions";

export function ResetForm({
  locale,
  token,
  labels,
}: {
  locale: string;
  token: string;
  labels: { newPassword: string; confirmPassword: string; savePassword: string; errors: Record<string, string> };
}) {
  const [state, action, pending] = useActionState(resetPasswordAction, undefined);
  const error = state?.error ? labels.errors[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {(["password", "confirm"] as const).map((name) => (
        <label key={name} className="flex flex-col gap-1.5 text-body">
          <span className="font-medium">{name === "password" ? labels.newPassword : labels.confirmPassword}</span>
          <input name={name} type="password" autoComplete="new-password" minLength={8} dir="ltr" required aria-invalid={!!error} className="h-11 rounded-lg border bg-surface px-3 text-start" />
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-solid/10 px-3 py-2 text-body text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <LoaderCircle className="icon-size-md animate-spin" />}
        {labels.savePassword}
      </Button>
    </form>
  );
}
