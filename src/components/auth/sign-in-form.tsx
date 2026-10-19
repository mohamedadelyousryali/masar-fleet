"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { signInAction } from "@/server/auth-actions";

type Labels = {
  email: string;
  password: string;
  submit: string;
  forgot: string;
  showPassword: string;
  hidePassword: string;
  errors: Record<string, string>;
};

export function SignInForm({ locale, next, labels }: { locale: string; next?: string; labels: Labels }) {
  const [state, action, pending] = useActionState(signInAction, undefined);
  const [show, setShow] = useState(false);
  const error = state?.error ? labels.errors[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      <label className="flex flex-col gap-1.5 text-body">
        <span className="font-medium">{labels.email}</span>
        <input
          key={state?.email ?? ""}
          defaultValue={state?.email}
          name="email"
          type="email"
          autoComplete="username"
          dir="ltr"
          required
          aria-invalid={!!error}
          aria-describedby={error ? "signin-error" : undefined}
          className="h-11 rounded-lg border bg-surface px-3 text-start"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-body">
        <span className="flex items-center justify-between font-medium">
          {labels.password}
          <Link href={`/${locale}/forgot-password`} className="text-caption text-brand hover:underline">
            {labels.forgot}
          </Link>
        </span>
        <span className="relative">
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            dir="ltr"
            required
            aria-invalid={!!error}
            aria-describedby={error ? "signin-error" : undefined}
            className="h-11 w-full rounded-lg border bg-surface ps-3 pe-12 text-start"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? labels.hidePassword : labels.showPassword}
            className="absolute inset-y-0 end-0 grid w-11 place-items-center text-tertiary hover:text-default"
          >
            {show ? <EyeOff className="icon-size-md" /> : <Eye className="icon-size-md" />}
          </button>
        </span>
      </label>
      {error && (
        <p id="signin-error" role="alert" className="rounded-lg bg-danger-solid/10 px-3 py-2 text-body text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending} aria-busy={pending}>
        {pending && <Spinner decorative />}
        {labels.submit}
      </Button>
    </form>
  );
}
