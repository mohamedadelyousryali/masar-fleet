"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Delete, Phone } from "lucide-react";
import { Spinner } from "@/components/atoms/spinner";
import { driverSignInAction } from "@/server/auth-actions";
import { cn } from "@/lib/utils";

type Labels = {
  phone: string;
  pin: string;
  signInButton: string;
  wrongPin: string;
  missingPin: string;
  pinLocked: string;
  forgotPin: string;
  deleteDigit: string;
};

// Phone number, then the PIN on a big on-screen keypad: large targets, no
// small keyboard, digits always in the same place whatever the language.
export function PinSignIn({ lang, next, labels }: { lang: string; next?: string; labels: Labels }) {
  const [state, action, pending] = useActionState(driverSignInAction, undefined);
  const [pin, setPin] = useState("");
  // A wrong attempt clears the PIN so the next try starts fresh.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    setPin("");
  }
  const error =
    state?.error === "invalid" ? labels.wrongPin : state?.error === "locked" ? labels.pinLocked : state?.error ? labels.missingPin : null;
  const press = (d: string) => setPin((p) => (p.length < 4 ? p + d : p));

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="pin" value={pin} />
      {next && <input type="hidden" name="next" value={next} />}
      <label className="flex flex-col gap-2">
        <span className="font-medium">{labels.phone}</span>
        <span className="relative">
          <Phone className="pointer-events-none absolute start-3 top-1/2 icon-size-lg -translate-y-1/2 icon-tertiary" />
          <input
            key={state?.phone ?? ""}
            defaultValue={state?.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="05x xxx xxxx"
            className="h-14 w-full rounded-2xl border bg-surface ps-12 pe-3 text-start text-subtitle font-normal tracking-wide"
          />
        </span>
      </label>

      <div>
        <p className="mb-2 flex items-center justify-between font-medium">
          {labels.pin}
          <Link prefetch={false} href={`/${lang}/driver/forgot-pin`} className="text-body text-brand hover:underline">
            {labels.forgotPin}
          </Link>
        </p>
        <div className="mb-3 flex justify-center gap-3" aria-live="polite" aria-label={`${pin.length}/4`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("size-4 rounded-full border-medium border-brand", i < pin.length && "bg-brand-solid")} />
          ))}
        </div>
        {/* Always laid out like a phone keypad, left to right. */}
        <div dir="ltr" className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => press(d)} className="h-14 rounded-2xl border bg-surface text-heading active:bg-neutral-subtle">
              {d}
            </button>
          ))}
          <span />
          <button type="button" onClick={() => press("0")} className="h-14 rounded-2xl border bg-surface text-heading active:bg-neutral-subtle">
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((p) => p.slice(0, -1))}
            aria-label={labels.deleteDigit}
            className="grid h-14 place-items-center rounded-2xl text-tertiary active:bg-neutral-subtle"
          >
            <Delete className="icon-size-xl" />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-danger-solid/10 px-4 py-3 text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || pin.length !== 4}
        aria-busy={pending}
        className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-solid text-subtitle text-on-brand disabled:opacity-50"
      >
        {pending && <Spinner size="lg" decorative />}
        {labels.signInButton}
      </button>
    </form>
  );
}
