"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/fleet/status-badge";
import { Field, inputClass } from "@/components/settings/field";
import type { Role } from "@/db/schema";
import { handOverCandidates, removesLastAdmin, totalWork, workToHandOver, type OpenWork } from "@/domain/users/rules";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { WORK_KINDS, type WorkKind } from "@/lib/auth/permissions";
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
export type HistoryLine = { id: string; text: string; meta: string };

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
        className="w-full gap-0 data-[side=left]:sm:max-w-md data-[side=right]:sm:max-w-md"
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}

// Role as radio cards: the name and one line on what it's for.
function RolePicker({ value, onChange, ctx, disabled }: { value: Role; onChange: (r: Role) => void; ctx: UsersCtx; disabled?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium">{ctx.t.role}</legend>
      {ctx.roles.map((r) => (
        <label
          key={r}
          className={cn(
            "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors has-disabled:cursor-default has-disabled:opacity-60",
            value === r ? "border-primary bg-primary/5" : "hover:bg-muted/60",
          )}
        >
          <input type="radio" name="role" value={r} checked={value === r} onChange={() => onChange(r)} className="mt-0.5 accent-primary" />
          <span className="min-w-0">
            <span className="block font-medium">{ctx.roleLabels[r]}</span>
            <span className="block text-xs text-muted-foreground">{ctx.t.roles.notes[r]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function BranchField({ value, onChange, ctx, disabled }: { value: string; onChange: (v: string) => void; ctx: UsersCtx; disabled?: boolean }) {
  // One branch: nothing to choose.
  if (ctx.branches.length < 2) return null;
  return (
    <Field label={ctx.t.branch}>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={`${inputClass} px-2`}>
        <option value="">{ctx.t.allBranches}</option>
        {ctx.branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

function HandOver({ name, candidates, picked, onPick, ctx }: { name: string; candidates: Person[]; picked: string; onPick: (id: string) => void; ctx: UsersCtx }) {
  const td = ctx.t.detail;
  return (
    <section className="space-y-3 rounded-lg border border-status-warn/40 bg-status-warn/10 p-3 text-sm">
      <h3 className="font-medium">{td.handover}</h3>
      <p className="text-muted-foreground">{fill(td.handoverBody, { name })}</p>
      {candidates.length ? (
        <Field label={td.handoverTo}>
          <select value={picked} onChange={(e) => onPick(e.target.value)} className={`${inputClass} px-2`} data-testid="handover-to">
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {ctx.roleLabels[p.role]}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <p className="text-status-danger">{td.handoverNone}</p>
      )}
    </section>
  );
}

const sectionTitle = "mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase";

// Users → a user's row → this sheet: name, role, branch, deactivate /
// reactivate, their open work and the change log. The same rules as the
// server (domain/users/rules.ts) decide what shows.
export function UserSheet({
  row,
  ctx,
  history,
  onClose,
}: {
  row: UserRow | null;
  ctx: UsersCtx;
  history: HistoryLine[] | null;
  onClose: () => void;
}) {
  return (
    <SideSheet open={!!row} onClose={onClose} locale={ctx.locale}>
      {row && <UserSheetBody key={row.id} row={row} ctx={ctx} history={history} onClose={onClose} />}
    </SideSheet>
  );
}

function UserSheetBody({ row, ctx, history, onClose }: { row: UserRow; ctx: UsersCtx; history: HistoryLine[] | null; onClose: () => void }) {
  const { t } = ctx;
  const td = t.detail;
  const ts = t.sheet;
  const router = useRouter();
  const active = row.status === "active";
  const [v, setV] = useState({ nameAr: row.nameAr, nameEn: row.nameEn, role: row.role, branchId: row.branchId ?? "" });
  const [handOverTo, setHandOverTo] = useState("");
  const [confirmOff, setConfirmOff] = useState(false);
  const { pending, run } = useAction();

  const user = { role: row.role, active };
  const roleKinds = workToHandOver(row.work, { role: v.role, active });
  const offKinds = workToHandOver(row.work, { role: row.role, active: false });
  const kindsNow = confirmOff ? offKinds : roleKinds;
  const candidates = handOverCandidates(ctx.people, row.id, kindsNow);
  const picked = handOverTo || candidates[0]?.id || "";
  const lastAdminRole = removesLastAdmin(user, { role: v.role, active }, ctx.activeAdmins);
  const lastAdminOff = removesLastAdmin(user, { role: row.role, active: false }, ctx.activeAdmins);
  const dirty = v.nameAr.trim() !== row.nameAr || v.nameEn.trim() !== row.nameEn || v.role !== row.role || (v.branchId || null) !== row.branchId;
  const failure = (r: { code?: string }) =>
    ({ name: ts.nameMissing, self: td.self, lastAdmin: td.lastAdmin, handover: td.handoverMissing, noChange: td.noChange })[r.code ?? ""];

  const save = (change: { role: Role; branchId: string | null; active: boolean; nameAr?: string; nameEn?: string }, kinds: WorkKind[], ok: string) =>
    run(() => updateUserAction({ userId: row.id, ...change, handOverTo: kinds.length ? picked : null }), {
      failure,
      onDone: () => {
        toast.success(ok);
        router.refresh();
        if (!change.active || !active) onClose();
      },
    });

  return (
    <>
      <SheetHeader className="border-b pe-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="text-base">{row.name}</SheetTitle>
          {row.self && <span className="text-xs text-muted-foreground">({t.you})</span>}
          <StatusBadge tone={STATUS_TONE[row.status]}>{statusLabel(t, row.status)}</StatusBadge>
        </div>
        <SheetDescription>
          <bdi dir="ltr">{row.email ?? "—"}</bdi>
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {!active && <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{ts.inactiveNote}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={ts.nameAr}>
            <input dir="rtl" value={v.nameAr} disabled={!active} onChange={(e) => setV((x) => ({ ...x, nameAr: e.target.value }))} className={inputClass} />
          </Field>
          <Field label={ts.nameEn}>
            <input dir="ltr" value={v.nameEn} disabled={!active} onChange={(e) => setV((x) => ({ ...x, nameEn: e.target.value }))} className={inputClass} />
          </Field>
        </div>
        <Field label={t.email} hint={ts.emailLocked}>
          <input dir="ltr" value={row.email ?? ""} readOnly disabled className={`${inputClass} text-start`} />
        </Field>
        <div>
          <RolePicker value={v.role} onChange={(role) => setV((x) => ({ ...x, role }))} ctx={ctx} disabled={!active} />
          {lastAdminRole ? (
            <p role="alert" className="mt-1.5 text-xs text-status-danger">
              {td.lastAdmin}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-muted-foreground">{ts.roleHint}</p>
          )}
        </div>
        <BranchField value={v.branchId} onChange={(branchId) => setV((x) => ({ ...x, branchId }))} ctx={ctx} disabled={!active} />

        {active && !confirmOff && roleKinds.length > 0 && <HandOver name={row.name} candidates={candidates} picked={picked} onPick={setHandOverTo} ctx={ctx} />}

        <section>
          <h3 className={sectionTitle}>{td.openWork}</h3>
          {totalWork(row.work) === 0 ? (
            <p className="text-sm text-muted-foreground">{td.openWorkNone}</p>
          ) : (
            <ul className="space-y-0.5 text-sm">
              {WORK_KINDS.filter((k) => row.work[k] > 0).map((k) => (
                <li key={k}>{fill(td.work[k], { n: String(row.work[k]) })}</li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3 className={sectionTitle}>{td.account}</h3>
          {active ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{row.self ? td.self : lastAdminOff ? td.lastAdmin : td.deactivateHint}</p>
              {confirmOff && offKinds.length > 0 && <HandOver name={row.name} candidates={candidates} picked={picked} onPick={setHandOverTo} ctx={ctx} />}
              {confirmOff ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="destructive"
                    disabled={pending || (offKinds.length > 0 && !picked)}
                    onClick={() => save({ role: row.role, branchId: row.branchId, active: false }, offKinds, fill(t.act.deactivated, { name: row.name }))}
                  >
                    {fill(t.act.confirm, { name: row.name })}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmOff(false)}>
                    {t.act.cancel}
                  </Button>
                </div>
              ) : (
                <Button variant="destructive" disabled={pending || row.self || lastAdminOff} onClick={() => setConfirmOff(true)}>
                  {td.deactivate}
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{td.reactivateHint}</p>
              <Button
                variant="outline"
                disabled={pending}
                onClick={() => save({ role: row.role, branchId: row.branchId, active: true }, [], fill(t.act.activated, { name: row.name }))}
              >
                {td.reactivate}
              </Button>
            </div>
          )}
        </section>

        <section>
          <h3 className={sectionTitle}>{td.history}</h3>
          {history === null ? (
            <div className="h-10 animate-pulse rounded-lg bg-muted" />
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">{td.historyEmpty}</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {history.map((e) => (
                <li key={e.id}>
                  <p>{e.text}</p>
                  <p className="text-xs text-muted-foreground">{e.meta}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {active && (
        <SheetFooter className="flex-row border-t">
          <Button
            disabled={pending || !dirty || lastAdminRole || (roleKinds.length > 0 && !picked)}
            onClick={() =>
              save({ role: v.role, branchId: v.branchId || null, active: true, nameAr: v.nameAr, nameEn: v.nameEn }, roleKinds, ts.saved)
            }
          >
            {pending ? ts.saving : ts.save}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t.act.cancel}
          </Button>
        </SheetFooter>
      )}
    </>
  );
}

// Invite a user (row = null, open = true) or edit a waiting invite (row
// set): name, email, role, branch. A changed email sends a new invite.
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
    name: row?.name ?? "",
    email: row?.email ?? "",
    role: row?.role ?? ctx.roles.at(-1) ?? ("dispatcher" as Role),
    branchId: row?.branchId ?? "",
  });
  const [error, setError] = useState<{ code: string; email?: string; inviteId?: string } | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const { pending, run } = useAction();
  const errText = (code: string) =>
    error?.code === code ? fill(ti.errors[code as keyof typeof ti.errors] ?? ti.errors.failed, { email: error.email ?? "" }) : null;
  const set = (k: "name" | "email" | "branchId") => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
    const input = { name: v.name, email: v.email, role: v.role, branchId: v.branchId || null, locale };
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
          <SheetTitle className="text-base">{row ? row.name : ti.title}</SheetTitle>
          {row && <StatusBadge tone={STATUS_TONE[row.status]}>{statusLabel(t, row.status)}</StatusBadge>}
        </div>
        <SheetDescription>{row ? row.inviteLine : fill(ti.desc, { days: "7" })}</SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <Field label={ti.name} error={errText("name")}>
          <input value={v.name} onChange={set("name")} aria-invalid={error?.code === "name"} autoComplete="off" autoFocus={!row} className={inputClass} />
        </Field>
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

        {row && (
          <section className="space-y-2 border-t pt-4">
            <h3 className={sectionTitle}>{ts.revoke}</h3>
            <p className="text-sm text-muted-foreground">{ts.revokeHint}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await resendInviteAction(row.id, locale);
                    done(fill(t.resent, { email: r.email, days: String(r.days) }));
                  })
                }
              >
                <Send className="size-4" />
                {t.resend}
              </Button>
              {confirmRevoke ? (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={pending}
                    onClick={() =>
                      run(async () => {
                        const r = await revokeInviteAction(row.id);
                        done(fill(ts.revoked, { email: r.email }));
                      })
                    }
                  >
                    {ts.revokeConfirm}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmRevoke(false)}>
                    {t.act.cancel}
                  </Button>
                </>
              ) : (
                <Button type="button" variant="destructive" disabled={pending} onClick={() => setConfirmRevoke(true)}>
                  {ts.revoke}
                </Button>
              )}
            </div>
          </section>
        )}
        {!row && <p className="text-xs text-muted-foreground">{ti.demoNoEmail}</p>}
      </div>

      <SheetFooter className="flex-row border-t">
        <Button type="submit" disabled={pending}>
          {!row && <Send className="size-4" />}
          {row ? (pending ? ts.saving : emailChanged ? ti.submit : ts.save) : pending ? ti.sending : ti.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          {t.act.cancel}
        </Button>
      </SheetFooter>
    </form>
  );
}
