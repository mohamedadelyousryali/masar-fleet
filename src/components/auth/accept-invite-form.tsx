"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { acceptInviteAction } from "@/server/user-actions";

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
        <input value={email} readOnly dir="ltr" autoComplete="username" className="h-11 rounded-lg border bg-neutral-subtle px-3 text-start text-tertiary" />
      </label>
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
        {labels.submit}
      </Button>
    </form>
  );
}
