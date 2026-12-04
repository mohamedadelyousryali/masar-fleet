"use client";

import { useActionState } from "react";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/atoms/input";
import { acceptInviteAction } from "@/server/user-actions";
import { Alert } from "@/components/molecules/alert";

// The invite link's page: set a password, then straight to the role's home.
export function AcceptInviteForm({
  locale,
  token,
  email,
  labels,
}: {
  locale: string;
  token: string;
  email: string;
  labels: { email: string; newPassword: string; confirmPassword: string; submit: string; errors: Record<string, string> };
}) {
  const [state, action, pending] = useActionState(acceptInviteAction, undefined);
  const error = state?.error ? labels.errors[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      <label className="flex flex-col gap-1.5 text-body">
        <span className="font-medium">{labels.email}</span>
        <Input value={email} readOnly dir="ltr" autoComplete="username" />
      </label>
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
        {labels.submit}
      </Button>
    </form>
  );
}
