"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <label className="flex flex-col gap-1.5 text-sm">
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
          className="h-11 rounded-lg border bg-background px-3 text-start"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="flex items-center justify-between font-medium">
          {labels.password}
          <Link href={`/${locale}/forgot-password`} className="text-xs font-normal text-brand-text hover:underline">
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
            className="h-11 w-full rounded-lg border bg-background ps-3 pe-11 text-start"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? labels.hidePassword : labels.showPassword}
            className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </span>
      </label>
      {error && (
        <p id="signin-error" role="alert" className="rounded-lg bg-status-danger/10 px-3 py-2 text-sm text-status-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {labels.submit}
      </Button>
    </form>
  );
}
