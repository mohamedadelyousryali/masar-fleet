"use client";

import { SwitchTrack } from "@/components/ui/switch";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { changePasswordAction, updateNotificationsAction, updateProfileAction } from "@/server/settings-actions";
import { Field, FormStatus, inputClass } from "./field";

type T = Dictionary["settings"];

// Settings → Account → Profile: name in both languages, email, phone.
// A refused value stays in the field with the reason under it.
export function ProfileForm({ initial, t }: { initial: { nameAr: string; nameEn: string; email: string; phone: string }; t: T }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<keyof T["profile"]["errors"] | null>(null);
  const [saved, setSaved] = useState(false);
  const { pending, run } = useAction();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setV((x) => ({ ...x, [k]: e.target.value }));
  };
  const errFor = (...codes: (keyof T["profile"]["errors"])[]) => (error && codes.includes(error) ? t.profile.errors[error] : null);
  return (
    <form
      className="flex max-w-lg flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await updateProfileAction(v);
          if (!r.ok) return setError(r.code);
          setError(null);
          setSaved(true);
          if (r.phone !== undefined) setV((x) => ({ ...x, phone: r.phone ?? "" }));
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.profile.nameAr} error={errFor("name")}>
          <input value={v.nameAr} onChange={set("nameAr")} dir="rtl" lang="ar" aria-invalid={!!errFor("name") && !v.nameAr.trim()} className={inputClass} />
        </Field>
        <Field label={t.profile.nameEn}>
          <input value={v.nameEn} onChange={set("nameEn")} dir="ltr" lang="en" aria-invalid={!!errFor("name") && !v.nameEn.trim()} className={inputClass} />
        </Field>
      </div>
      <Field label={t.profile.email} hint={t.profile.emailHint} error={errFor("email", "emailTaken")}>
        <input type="email" value={v.email} onChange={set("email")} dir="ltr" autoComplete="email" aria-invalid={!!errFor("email", "emailTaken")} className={`${inputClass} text-start`} />
      </Field>
      <Field label={t.profile.phone} hint={t.profile.phoneHint} error={errFor("phone")}>
        <input type="tel" value={v.phone} onChange={set("phone")} dir="ltr" autoComplete="tel" aria-invalid={!!errFor("phone")} className={`${inputClass} text-start`} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t.saving : t.save}
        </Button>
        <FormStatus ok={saved ? t.profile.saved : null} />
      </div>
    </form>
  );
}

// Settings → Account → Notifications: push and in-app, each on or off.
export function NotificationsForm({ initial, t }: { initial: { push: boolean; inApp: boolean }; t: T }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { pending, run } = useAction();
  const toggle = (k: keyof typeof v, label: string, hint: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={v[k]}
      onClick={() => {
        setSaved(false);
        setV((x) => ({ ...x, [k]: !x[k] }));
      }}
      className="group/switch flex items-start justify-between gap-4 rounded-lg border p-3 text-start text-sm outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 aria-checked:border-primary/40"
    >
      <span>
        <span className="font-medium">{label}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
      </span>
      <SwitchTrack className="mt-0.5" />
    </button>
  );
  return (
    <form
      className="flex max-w-lg flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await updateNotificationsAction(v);
          setSaved(true);
        });
      }}
    >
      {toggle("push", t.notifications.push, t.notifications.pushHint)}
      {toggle("inApp", t.notifications.inApp, t.notifications.inAppHint)}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? t.saving : t.save}
        </Button>
        <FormStatus ok={saved ? t.notifications.saved : null} />
      </div>
    </form>
  );
}

// Settings → Account → Password: current one first, then the new one twice.
export function PasswordForm({ t }: { t: T }) {
  const empty = { current: "", next: "", confirm: "" };
  const [v, setV] = useState(empty);
  const [error, setError] = useState<keyof T["password"]["errors"] | null>(null);
  const [saved, setSaved] = useState(false);
  const { pending, run } = useAction();
  const field = (k: keyof typeof v, label: string, auto: string, err: boolean) => (
    <Field label={label} error={err && error ? t.password.errors[error] : null}>
      <input
        type="password"
        value={v[k]}
        autoComplete={auto}
        dir="ltr"
        aria-invalid={err && !!error}
        onChange={(e) => {
          setSaved(false);
          setV((x) => ({ ...x, [k]: e.target.value }));
        }}
        className={`${inputClass} text-start`}
      />
    </Field>
  );
  return (
    <form
      className="flex max-w-sm flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await changePasswordAction(v);
          if (!r.ok) return setError(r.code);
          setError(null);
          setV(empty);
          setSaved(true);
        });
      }}
    >
      {field("current", t.password.current, "current-password", error === "wrong")}
      {field("next", t.password.new, "new-password", error === "short")}
      {field("confirm", t.password.confirm, "new-password", error === "mismatch")}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !v.current || !v.next}>
          {t.password.submit}
        </Button>
        <FormStatus ok={saved ? t.password.saved : null} />
      </div>
    </form>
  );
}
