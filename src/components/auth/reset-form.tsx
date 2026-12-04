"use client";

import { useActionState } from "react";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/atoms/input";
import { resetPasswordAction } from "@/server/auth-actions";
import { Alert } from "@/components/molecules/alert";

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
          <Input name={name} type="password" autoComplete="new-password" minLength={8} dir="ltr" required invalid={!!error} />
        </label>
      ))}
      {error && (
        <Alert tone="danger" role="alert">
          {error}
        </Alert>
      )}
      <Button type="submit" loading={pending}>
        {labels.savePassword}
      </Button>
    </form>
  );
}
