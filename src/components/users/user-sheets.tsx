"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/molecules/alert-dialog";
import { Button } from "@/components/atoms/button";
import { SelectMenu, fieldSelect } from "@/components/molecules/select-menu";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/molecules/sheet";
import { StatusBadge } from "@/components/atoms/status-badge";
import { Field, inputClass } from "@/components/settings/field";
import type { Role } from "@/db/schema";
import { handOverCandidates, removesLastAdmin, workToHandOver, type OpenWork } from "@/domain/users/rules";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { inviteUserAction, resendInviteAction, revokeInviteAction, updateInviteAction, updateUserAction } from "@/server/user-actions";

export type T = Dictionary["users"];
export type Status = "active" | "invited" | "inactive" | "expired";

// One row of the Users list: an office user or an invite not accepted yet.
export type UserRow = {
  kind: "user" | "invite";
  id: string;
  name: string;
  nameAr: string;
  nameEn: string;
  email: string | null;
  role: Role;
  branchId: string | null;
  status: Status;
  ago: string | null;
  exact: string | null;
  self: boolean;
  work: OpenWork;
  // Invites: "Sent 3 Oct · link works until 10 Oct".
  inviteLine?: string;
};

export type Person = { id: string; name: string; role: Role; active: boolean };

export type UsersCtx = {
  locale: string;
  t: T;
  roles: Role[];
  roleLabels: Record<Role, string>;
  branches: { id: string; name: string }[];
  people: Person[];
  activeAdmins: number;
};

export const STATUS_TONE = { active: "ok", invited: "info", inactive: "neutral", expired: "warn" } as const;
export const statusLabel = (t: T, s: Status) => ({ active: t.active, invited: t.invited, inactive: t.inactive, expired: t.expired })[s];

// The sheet opens from the end of the page: the left in Arabic.
function SideSheet({ open, onClose, locale, children }: { open: boolean; onClose: () => void; locale: string; children: React.ReactNode }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side={locale === "ar" ? "left" : "right"}
        className="w-full gap-0 data-[side=left]:tablet:max-w-md data-[side=right]:tablet:max-w-md"
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}

// Role as radio cards, name only: whoever adds people knows the roles.
function RolePicker({ value, onChange, ctx, disabled }: { value: Role; onChange: (r: Role) => void; ctx: UsersCtx; disabled?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-body-strong">{ctx.t.role}</legend>
      {ctx.roles.map((r) => (
        <label
          key={r}
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-body transition-colors has-disabled:cursor-default has-disabled:opacity-60",
            value === r ? "border-brand bg-brand-subtle" : "hover:bg-neutral-subtle/60",
          )}
        >
          <input type="radio" name="role" value={r} checked={value === r} onChange={() => onChange(r)} className="accent-brand" />
          <span className="font-medium">{ctx.roleLabels[r]}</span>
        </label>
      ))}
    </fieldset>
  );
}

// One name, typed once as first + last, shown the same in Arabic and English.
const splitName = (full: string) => {
  const [first = "", ...rest] = full.trim().split(/\s+/);
  return { first, last: rest.join(" ") };
};
const joinName = (first: string, last: string) => `${first} ${last}`.trim().replace(/\s+/g, " ");

function NameFields({ first, last, onChange, ctx, disabled, error }: { first: string; last: string; onChange: (k: "first" | "last", v: string) => void; ctx: UsersCtx; disabled?: boolean; error?: string | null }) {
  const ts = ctx.t.sheet;
  return (
    <div className="grid gap-3 tablet:grid-cols-2">
      <Field label={ts.firstName} error={error}>
        <input value={first} disabled={disabled} onChange={(e) => onChange("first", e.target.value)} aria-invalid={!!error} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={ts.lastName}>
        <input value={last} disabled={disabled} onChange={(e) => onChange("last", e.target.value)} autoComplete="off" className={inputClass} />
      </Field>
    </div>
  );
}

function BranchField({ value, onChange, ctx, disabled }: { value: string; onChange: (v: string) => void; ctx: UsersCtx; disabled?: boolean }) {
  // One branch: nothing to choose.
  if (ctx.branches.length < 2) return null;
  return (
    <Field label={ctx.t.branch}>
      <SelectMenu
        value={value}
        options={[{ value: "", label: ctx.t.allBranches }, ...ctx.branches.map((b) => ({ value: b.id, label: b.name }))]}
        onChange={onChange}
        disabled={disabled}
        ariaLabel={ctx.t.branch}
        className={fieldSelect}
      />
    </Field>
  );
}

// Who takes over the open work the person can no longer act on.
function HandOverField({ candidates, picked, onPick, ctx }: { candidates: Person[]; picked: string; onPick: (id: string) => void; ctx: UsersCtx }) {
  const td = ctx.t.detail;
  if (!candidates.length) return <p className="text-danger">{td.handoverNone}</p>;
  return (
    <Field label={td.handoverTo}>
      <SelectMenu
        value={picked}
        options={candidates.map((p) => ({ value: p.id, label: `${p.name} · ${ctx.roleLabels[p.role]}` }))}
        onChange={onPick}
        ariaLabel={td.handoverTo}
        testId="handover-to"
        className={fieldSelect}
      />
    </Field>
  );
}

// Row menu → Deactivate: a centered confirm. Open work the person had is
// handed over in the same step.
export function DeactivateDialog({ row, ctx, onClose }: { row: UserRow | null; ctx: UsersCtx; onClose: () => void }) {
  const { t } = ctx;
  const router = useRouter();
  const [handOverTo, setHandOverTo] = useState("");
  const { pending, run } = useAction();
  const kinds = row ? workToHandOver(row.work, { role: row.role, active: false }) : [];
  const candidates = row ? handOverCandidates(ctx.people, row.id, kinds) : [];
  const picked = handOverTo || candidates[0]?.id || "";
  const confirm = () =>
    row &&
    run(() => updateUserAction({ userId: row.id, role: row.role, branchId: row.branchId, active: false, handOverTo: kinds.length ? picked : null }), {
      failure: (x) => ({ self: t.act.selfNo, lastAdmin: t.act.lastAdminNo, handover: t.detail.handoverMissing })[(x as { code?: string }).code ?? ""],
      onDone: () => {
        toast.success(fill(t.act.deactivated, { name: row.name }));
        router.refresh();
        onClose();
      },
    });
  return (
    <ConfirmDialog
      open={!!row}
      onOpenChange={(o) => !o && onClose()}
      title={row ? fill(t.act.confirm, { name: row.name }) : ""}
      description={t.act.confirmBody}
      confirmLabel={t.act.yes}
      cancelLabel={t.act.cancel}
      destructive
      disabled={pending || (kinds.length > 0 && !picked)}
      onConfirm={confirm}
    >
      {row && kinds.length > 0 && (
        <div className="space-y-3 rounded-lg bg-neutral-subtle/60 p-3">
          <p>{fill(t.act.handoverBody, { name: row.name })}</p>
          <HandOverField candidates={candidates} picked={picked} onPick={setHandOverTo} ctx={ctx} />
        </div>
      )}
    </ConfirmDialog>
  );
}

// Row menu → Revoke invite.
export function RevokeDialog({ row, ctx, onClose }: { row: UserRow | null; ctx: UsersCtx; onClose: () => void }) {
  const { t } = ctx;
  const router = useRouter();
  const { pending, run } = useAction();
  return (
    <ConfirmDialog
      open={!!row}
      onOpenChange={(o) => !o && onClose()}
      title={row ? fill(t.act.revokeConfirm, { email: row.email ?? "" }) : ""}
      description={t.act.revokeBody}
      confirmLabel={t.act.revoke}
      cancelLabel={t.act.back}
      destructive
      disabled={pending}
      onConfirm={() =>
        row &&
        run(async () => {
          const r = await revokeInviteAction(row.id);
          toast.success(fill(t.sheet.revoked, { email: r.email }));
          router.refresh();
          onClose();
        })
      }
    />
  );
}

// Users → a user's row → this sheet: edit the person's details. Deactivate
// and reactivate live in the row menu, not here.
export function UserSheet({ row, ctx, onClose }: { row: UserRow | null; ctx: UsersCtx; onClose: () => void }) {
  return (
    <SideSheet open={!!row} onClose={onClose} locale={ctx.locale}>
      {row && <UserSheetBody key={row.id} row={row} ctx={ctx} onClose={onClose} />}
    </SideSheet>
  );
}

function UserSheetBody({ row, ctx, onClose }: { row: UserRow; ctx: UsersCtx; onClose: () => void }) {
  const { t } = ctx;
  const td = t.detail;
  const ts = t.sheet;
  const ti = t.invite;
  const router = useRouter();
  const active = row.status === "active";
  const [v, setV] = useState({ ...splitName(row.name), email: row.email ?? "", role: row.role, branchId: row.branchId ?? "" });
  const [handOverTo, setHandOverTo] = useState("");
  const [askHandOver, setAskHandOver] = useState(false);
  const [error, setError] = useState<{ code: string; email?: string } | null>(null);
  const { pending, run } = useAction();

  const kinds = workToHandOver(row.work, { role: v.role, active });
  const candidates = handOverCandidates(ctx.people, row.id, kinds);
  const picked = handOverTo || candidates[0]?.id || "";
  const lastAdminRole = removesLastAdmin({ role: row.role, active }, { role: v.role, active }, ctx.activeAdmins);
  const email = v.email.trim().toLowerCase();
  const name = joinName(v.first, v.last);
  const renamed = name !== joinName(splitName(row.name).first, splitName(row.name).last);
  const dirty =
    renamed ||
    email !== (row.email ?? "") ||
    v.role !== row.role ||
    (v.branchId || null) !== row.branchId;
  const emailError = ["email", "alreadyUser", "pending"].includes(error?.code ?? "")
    ? fill(ti.errors[error!.code as keyof typeof ti.errors], { email: error!.email ?? "" })
    : null;

  const save = () =>
    run(async () => {
      const r = await updateUserAction({
        userId: row.id,
        role: v.role,
        branchId: v.branchId || null,
        active: true,
        // Renamed: the same name in both languages. Untouched: leave both as they are.
        ...(renamed ? { nameAr: name, nameEn: name } : {}),
        email: v.email,
        handOverTo: kinds.length ? picked : null,
      });
      if (!r.ok) {
        setAskHandOver(false);
        if (r.code === "noChange") return onClose();
        if (r.code === "email" || r.code === "alreadyUser" || r.code === "pending") return setError({ code: r.code, email: "email" in r ? r.email : undefined });
        if (r.code === "name") return setError({ code: "name" });
        return toast.error({ self: td.self, lastAdmin: td.lastAdmin, handover: td.handoverMissing }[r.code]);
      }
      toast.success(ts.saved);
      router.refresh();
      onClose();
    });

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (kinds.length) setAskHandOver(true);
        else save();
      }}
    >
      <SheetHeader className="border-b pe-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="text-body-large">{row.name}</SheetTitle>
          {row.self && <span className="text-caption text-tertiary">({t.you})</span>}
          <StatusBadge tone={STATUS_TONE[row.status]}>{statusLabel(t, row.status)}</StatusBadge>
        </div>
        <SheetDescription className="sr-only">{row.email}</SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {!active && <p className="rounded-lg bg-neutral-subtle px-3 py-2 text-body text-tertiary">{ts.inactiveNote}</p>}
        <NameFields
          first={v.first}
          last={v.last}
          disabled={!active}
          ctx={ctx}
          error={error?.code === "name" ? ts.nameMissing : null}
          onChange={(k, val) => {
            setError(null);
            setV((x) => ({ ...x, [k]: val }));
          }}
        />
        <Field label={t.email} error={emailError}>
          <input
            type="email"
            dir="ltr"
            value={v.email}
            disabled={!active}
            autoComplete="off"
            aria-invalid={!!emailError}
            onChange={(e) => {
              setError(null);
              setV((x) => ({ ...x, email: e.target.value }));
            }}
            className={`${inputClass} text-start`}
          />
        </Field>
        <div>
          <RolePicker value={v.role} onChange={(role) => setV((x) => ({ ...x, role }))} ctx={ctx} disabled={!active} />
          {lastAdminRole && (
            <p role="alert" className="mt-1.5 text-caption text-danger">
              {td.lastAdmin}
            </p>
          )}
        </div>
        <BranchField value={v.branchId} onChange={(branchId) => setV((x) => ({ ...x, branchId }))} ctx={ctx} disabled={!active} />
      </div>

      {active && (
        <SheetFooter className="flex-row border-t">
          <Button type="submit" disabled={pending || !dirty || lastAdminRole}>
            {pending ? ts.saving : ts.save}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.act.cancel}
          </Button>
        </SheetFooter>
      )}

      {/* A role with fewer rights: hand their open work over before saving. */}
      <ConfirmDialog
        open={askHandOver}
        onOpenChange={setAskHandOver}
        title={td.handoverTitle}
        description={fill(td.handoverBody, { name: row.name })}
        confirmLabel={td.handoverSave}
        cancelLabel={t.act.cancel}
        disabled={pending || !picked}
        onConfirm={save}
      >
        <HandOverField candidates={candidates} picked={picked} onPick={setHandOverTo} ctx={ctx} />
      </ConfirmDialog>
    </form>
  );
}

// Invite a user (row = null, open = true) or edit a waiting invite (row
// set): name, email, role, branch. A changed email sends a new invite.
// Resend and revoke live in the row menu.
export function InviteSheet({ open, row, ctx, onClose }: { open: boolean; row: UserRow | null; ctx: UsersCtx; onClose: () => void }) {
  return (
    <SideSheet open={open} onClose={onClose} locale={ctx.locale}>
      {open && <InviteSheetBody key={row?.id ?? "new"} row={row} ctx={ctx} onClose={onClose} />}
    </SideSheet>
  );
}

function InviteSheetBody({ row, ctx, onClose }: { row: UserRow | null; ctx: UsersCtx; onClose: () => void }) {
  const { t, locale } = ctx;
  const ti = t.invite;
  const ts = t.sheet;
  const router = useRouter();
  const [v, setV] = useState({
    ...splitName(row?.name ?? ""),
    email: row?.email ?? "",
    role: row?.role ?? ctx.roles.at(-1) ?? ("dispatcher" as Role),
    branchId: row?.branchId ?? "",
  });
  const [error, setError] = useState<{ code: string; email?: string; inviteId?: string } | null>(null);
  const { pending, run } = useAction();
  const errText = (code: string) =>
    error?.code === code ? fill(ti.errors[code as keyof typeof ti.errors] ?? ti.errors.failed, { email: error.email ?? "" }) : null;
  const set = (k: "email" | "branchId") => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setError(null);
    setV((x) => ({ ...x, [k]: e.target.value }));
  };
  const emailChanged = !!row && v.email.trim().toLowerCase() !== row.email;
  const done = (msg: string) => {
    toast.success(msg);
    router.refresh();
    onClose();
  };

  const submit = () => {
    const input = { name: joinName(v.first, v.last), email: v.email, role: v.role, branchId: v.branchId || null, locale };
    if (!row)
      return run(async () => {
        const r = await inviteUserAction(input);
        if (!r.ok) return setError({ code: r.code, email: r.email, inviteId: r.inviteId });
        done(fill(ti.sent, { email: r.email, days: String(r.days) }));
      });
    run(async () => {
      const r = await updateInviteAction({ inviteId: row.id, ...input });
      if (!r.ok) {
        if (r.code === "noChange") return onClose();
        return setError({ code: r.code, email: r.email });
      }
      done(r.resent ? fill(ts.inviteResent, { email: r.email }) : ts.inviteSaved);
    });
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <SheetHeader className="border-b pe-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="text-body-large">{row ? row.name : ti.title}</SheetTitle>
          {row && <StatusBadge tone={STATUS_TONE[row.status]}>{statusLabel(t, row.status)}</StatusBadge>}
        </div>
        {row && <SheetDescription>{row.inviteLine}</SheetDescription>}
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <NameFields
          first={v.first}
          last={v.last}
          ctx={ctx}
          error={errText("name")}
          onChange={(k, val) => {
            setError(null);
            setV((x) => ({ ...x, [k]: val }));
          }}
        />
        <Field label={ti.email} hint={row ? ts.emailResends : undefined} error={errText("email") ?? errText("alreadyUser") ?? errText("pending")}>
          <input
            type="email"
            dir="ltr"
            value={v.email}
            onChange={set("email")}
            autoComplete="off"
            aria-invalid={["email", "alreadyUser", "pending"].includes(error?.code ?? "")}
            className={`${inputClass} text-start`}
          />
        </Field>
        {!row && error?.code === "pending" && error.inviteId && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(async () => {
                const r = await resendInviteAction(error.inviteId!, locale);
                done(fill(t.resent, { email: r.email, days: String(r.days) }));
              })
            }
          >
            {t.resend}
          </Button>
        )}
        <RolePicker value={v.role} onChange={(role) => setV((x) => ({ ...x, role }))} ctx={ctx} />
        <BranchField value={v.branchId} onChange={(branchId) => setV((x) => ({ ...x, branchId }))} ctx={ctx} />

      </div>

      <SheetFooter className="flex-row border-t">
        <Button type="submit" disabled={pending}>
          {!row && <SendHorizontal className="icon-size-md rtl:rotate-180" />}
          {row ? (pending ? ts.saving : emailChanged ? ti.submit : ts.save) : pending ? ti.sending : ti.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          {t.act.cancel}
        </Button>
      </SheetFooter>
    </form>
  );
}
