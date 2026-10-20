"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { Input } from "@/components/atoms/input";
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
        <Input
          size="lg"
          key={state?.email ?? ""}
          defaultValue={state?.email}
          name="email"
          type="email"
          autoComplete="username"
          required
          invalid={!!error}
          aria-describedby={error ? "signin-error" : undefined}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-body">
        <span className="flex items-center justify-between font-medium">
          {labels.password}
          <Link href={`/${locale}/forgot-password`} className="text-caption text-brand hover:underline">
            {labels.forgot}
          </Link>
        </span>
        <Input
          size="lg"
          name="password"
          type={show ? "text" : "password"}
          autoComplete="current-password"
          dir="ltr"
          required
          invalid={!!error}
          aria-describedby={error ? "signin-error" : undefined}
          trailingIcon={
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? labels.hidePassword : labels.showPassword}
              className="-me-2 grid size-(--control-touch-target) place-items-center rounded-md text-tertiary outline-none hover:text-default focus-visible:focus-ring"
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          }
        />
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
