"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass } from "@/components/settings/field";
import type { Role } from "@/db/schema";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { inviteUserAction, resendInviteAction } from "@/server/user-actions";

type T = Dictionary["users"];

// Users → Invite: name, email, one role, branch. Already a user → an inline
// note. An invite already waiting → offer to send it again.
export function InviteForm({
  locale,
  roles,
  branches,
  t,
  roleLabels,
}: {
  locale: string;
  roles: Role[];
  branches: { id: string; name: string }[];
  t: T;
  roleLabels: Record<Role, string>;
}) {
  const ti = t.invite;
  const [v, setV] = useState({ name: "", email: "", role: roles.at(-1) ?? "dispatcher", branchId: "" });
  const [error, setError] = useState<{ code: keyof T["invite"]["errors"]; email?: string; inviteId?: string } | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const { pending, run } = useAction();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setSent(null);
    setV((x) => ({ ...x, [k]: e.target.value }));
  };
  const msg = (code: keyof T["invite"]["errors"]) => (error?.code === code ? fill(ti.errors[code], { email: error.email ?? "" }) : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await inviteUserAction({ ...v, branchId: v.branchId || null, locale });
          if (!r.ok) return setError({ code: r.code, email: r.email, inviteId: r.inviteId });
          setError(null);
          setSent(fill(ti.sent, { email: r.email, days: String(r.days) }));
          setV((x) => ({ ...x, name: "", email: "" }));
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={ti.name} error={msg("name")}>
          <input value={v.name} onChange={set("name")} aria-invalid={error?.code === "name"} autoComplete="off" className={inputClass} />
        </Field>
        <Field label={ti.email} error={msg("email") ?? msg("alreadyUser")}>
          <input
            type="email"
            value={v.email}
            onChange={set("email")}
            dir="ltr"
            autoComplete="off"
            aria-invalid={error?.code === "email" || error?.code === "alreadyUser"}
            className={`${inputClass} text-start`}
          />
        </Field>
        <Field label={ti.role}>
          <select value={v.role} onChange={set("role")} className={`${inputClass} px-2`}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {roleLabels[r]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={ti.branch}>
          <select value={v.branchId} onChange={set("branchId")} className={`${inputClass} px-2`}>
            <option value="">{t.allBranches}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {error?.code === "pending" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-status-warn/10 px-3 py-2 text-sm">
          <span>{msg("pending")}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(async () => {
                const r = await resendInviteAction(error.inviteId!, locale);
                setError(null);
                setSent(fill(t.resent, { email: r.email, days: String(r.days) }));
              })
            }
          >
            {t.resend}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Send className="size-4" />
          {pending ? ti.sending : ti.submit}
        </Button>
        <FormStatus ok={sent} />
      </div>
      <p className="text-xs text-muted-foreground">{ti.demoNoEmail}</p>
    </form>
  );
}

// Users → Invites: send a pending or expired invite again (a new 7-day link).
export function ResendButton({ inviteId, locale, label, t }: { inviteId: string; locale: string; label: string; t: T }) {
  const [sent, setSent] = useState<string | null>(null);
  const { pending, run } = useAction();
  if (sent) return <FormStatus ok={sent} />;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        run(async () => {
          const r = await resendInviteAction(inviteId, locale);
          setSent(fill(t.resent, { email: r.email, days: String(r.days) }));
        })
      }
    >
      {label}
    </Button>
  );
}
