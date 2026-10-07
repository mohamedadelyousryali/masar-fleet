"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Info, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableFilter } from "@/components/ui/data-table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { totalWork } from "@/domain/users/rules";
import type { Role } from "@/db/schema";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { bulkUsersAction, resendInviteAction, updateUserAction } from "@/server/user-actions";
import { InviteSheet, UserSheet, statusLabel, type HistoryLine, type UserRow, type UsersCtx } from "./user-sheets";

// Calmer look, piloted on this page only: quiet toolbar controls, no header
// band, faint row lines, more room between groups.
const AIRY = {
  toolbar: "mb-4 gap-3 [&_input]:border-transparent [&_input]:bg-muted/60 [&_select]:border-transparent [&_select]:bg-muted/60",
  box: "border-border/60 [&_thead]:bg-card",
  footer: "mt-4",
};

// Status as a colored dot and plain text; color stays for meaning only.
const DOT = { active: "bg-status-ok", invited: "bg-status-info", inactive: "bg-muted-foreground/40", expired: "bg-status-warn" } as const;

type TableProps = Omit<React.ComponentProps<typeof DataTable>, "children" | "actions" | "filters"> & { filters: DataTableFilter[] };

const keyOf = (r: UserRow) => `${r.kind}:${r.id}`;

// Users tab: one list for people and invites. A row opens its sheet; one
// action shows on hover (deactivate / activate / resend); checkboxes show on
// hover and stay once anything is picked, for the bulk bar.
export function UsersView({
  table,
  rows,
  focus,
  ctx,
  details,
}: {
  table: TableProps;
  rows: UserRow[];
  // The row ?user= points at, even when it isn't on this page.
  focus: UserRow | null;
  ctx: UsersCtx;
  details: { id: string; history: HistoryLine[] } | null;
}) {
  const { t, locale } = ctx;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { pending, run } = useAction();

  const [openKey, setOpenKey] = useState<string | null>(focus ? keyOf(focus) : null);
  const [inviteNew, setInviteNew] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);

  const all = focus && !rows.some((r) => keyOf(r) === keyOf(focus)) ? [...rows, focus] : rows;
  const open = all.find((r) => keyOf(r) === openKey) ?? null;
  const picked = rows.filter((r) => selected.has(keyOf(r)));
  const any = picked.length > 0;
  const allPicked = rows.length > 0 && picked.length === rows.length;

  // A user's sheet lives in the URL (?user=), so the server loads its history
  // and the link can be shared. Invites open from local state only.
  const setUserParam = (id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("user", id);
    else next.delete("user");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const openRow = (r: UserRow) => {
    setConfirmKey(null);
    setOpenKey(keyOf(r));
    if (r.kind === "user") setUserParam(r.id);
  };
  const close = () => {
    if (open?.kind === "user") setUserParam(null);
    setOpenKey(null);
  };

  const toggle = (i: number, shift: boolean) => {
    const k = keyOf(rows[i]);
    const on = !selected.has(k);
    const next = new Set(selected);
    const [from, to] = shift && anchor !== null ? [Math.min(anchor, i), Math.max(anchor, i)] : [i, i];
    for (let j = from; j <= to; j++) {
      if (on) next.add(keyOf(rows[j]));
      else next.delete(keyOf(rows[j]));
    }
    setSelected(next);
    setAnchor(i);
  };
  const clear = () => {
    setSelected(new Set());
    setBulkConfirm(false);
  };

  const isLastAdmin = (r: UserRow) => r.role === "admin" && r.status === "active" && ctx.activeAdmins <= 1;
  const setActive = (r: UserRow, active: boolean) =>
    run(() => updateUserAction({ userId: r.id, role: r.role, branchId: r.branchId, active, handOverTo: null }), {
      failure: (x) => ({ self: t.act.selfNo, lastAdmin: t.act.lastAdminNo, handover: t.act.handoverFirst })[(x as { code?: string }).code ?? ""],
      onDone: () => {
        setConfirmKey(null);
        toast.success(fill(active ? t.act.activated : t.act.deactivated, { name: r.name }));
        router.refresh();
      },
    });
  const bulk = (op: "role" | "activate" | "deactivate", role?: Role) =>
    run(
      () =>
        bulkUsersAction({
          userIds: picked.filter((r) => r.kind === "user").map((r) => r.id),
          inviteIds: picked.filter((r) => r.kind === "invite").map((r) => r.id),
          op,
          role,
        }),
      {
        onDone: (r) => {
          const n = { done: String(r.done), skipped: String(r.skipped) };
          (r.done ? toast.success : toast.info)(fill(r.skipped ? t.bulk.result : t.bulk.resultNone, n));
          clear();
          router.refresh();
        },
      },
    );

  // The one action a row offers on hover.
  const action = (r: UserRow) => {
    const k = keyOf(r);
    const ghost = "h-7 px-2 text-xs";
    if (r.kind === "invite")
      return (
        <Button
          variant="ghost"
          size="sm"
          className={ghost}
          disabled={pending}
          onClick={() =>
            run(() => resendInviteAction(r.id, locale), {
              onDone: (x) => {
                toast.success(fill(t.act.resent, { email: x.email }));
                router.refresh();
              },
            })
          }
        >
          {t.resend}
        </Button>
      );
    if (r.status === "inactive")
      return (
        <Button variant="ghost" size="sm" className={ghost} disabled={pending} onClick={() => setActive(r, true)}>
          {t.act.activate}
        </Button>
      );
    if (confirmKey === k)
      return (
        <span className="flex items-center justify-end gap-1">
          <span className="text-xs text-muted-foreground">{fill(t.act.confirm, { name: r.name })}</span>
          <Button variant="destructive" size="sm" className={ghost} disabled={pending} onClick={() => setActive(r, false)}>
            {t.act.yes}
          </Button>
          <Button variant="ghost" size="sm" className={ghost} onClick={() => setConfirmKey(null)}>
            {t.act.cancel}
          </Button>
        </span>
      );
    const blocked = r.self ? t.act.selfNo : isLastAdmin(r) ? t.act.lastAdminNo : null;
    const hasWork = totalWork(r.work) > 0;
    return (
      <Button
        variant="ghost"
        size="sm"
        className={cn(ghost, "text-status-danger hover:bg-status-danger/10 hover:text-status-danger")}
        disabled={pending || !!blocked}
        title={blocked ?? (hasWork ? t.act.handoverFirst : undefined)}
        onClick={() => (hasWork ? openRow(r) : setConfirmKey(k))}
      >
        {t.act.deactivate}
      </Button>
    );
  };

  const box = "size-4 cursor-pointer accent-primary align-middle transition-opacity";
  const th = "[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-4 [&>td]:py-3";

  return (
    <>
      <DataTable
        {...table}
        classNames={AIRY}
        actions={
          <Button size="sm" onClick={() => setInviteNew(true)}>
            <Plus className="size-4" />
            {t.inviteUser}
          </Button>
        }
      >
        <table className="w-full text-sm">
          <thead className="group/head text-muted-foreground">
            <tr className={th}>
              <th className="w-10">
                <input
                  type="checkbox"
                  aria-label={t.selectAll}
                  checked={allPicked}
                  ref={(el) => {
                    if (el) el.indeterminate = any && !allPicked;
                  }}
                  onChange={() => (allPicked ? clear() : setSelected(new Set(rows.map(keyOf))))}
                  className={cn(box, !any && "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100")}
                />
              </th>
              <th className="w-px">{t.user}</th>
              <th>{t.email}</th>
              <th className="w-px">{t.role}</th>
              <th className="w-px">{t.status}</th>
              <th className="w-px">{t.latest}</th>
              <th className="w-px">
                <span className="sr-only">{t.manage}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {rows.map((r, i) => {
              const k = keyOf(r);
              const on = selected.has(k);
              return (
                <tr
                  key={k}
                  tabIndex={0}
                  aria-label={fill(t.openRow, { name: r.name })}
                  aria-selected={on}
                  onClick={() => openRow(r)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter") openRow(r);
                    if (e.key === " ") {
                      e.preventDefault();
                      toggle(i, e.shiftKey);
                    }
                  }}
                  className={cn(
                    "group cursor-pointer outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                    on && "bg-primary/5 hover:bg-primary/10",
                    openKey === k && "bg-muted",
                    td,
                  )}
                >
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={fill(t.selectRow, { name: r.name })}
                      checked={on}
                      onChange={(e) => toggle(i, (e.nativeEvent as MouseEvent).shiftKey)}
                      className={cn(box, !any && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 focus-visible:opacity-100")}
                    />
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="font-medium">{r.name}</span>
                    {r.self && <span className="ms-1.5 text-[13px] text-foreground/60">({t.you})</span>}
                  </td>
                  <td className="text-foreground/60">
                    <bdi dir="ltr">{r.email ?? "—"}</bdi>
                  </td>
                  <td className="whitespace-nowrap">{ctx.roleLabels[r.role]}</td>
                  <td className="whitespace-nowrap">
                    <span className={cn("inline-flex items-center gap-2", r.status === "inactive" && "text-foreground/60")}>
                      <span className={cn("size-2 rounded-full", DOT[r.status])} aria-hidden />
                      {statusLabel(t, r.status)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-foreground/60">
                    {r.exact ? (
                      <Tooltip>
                        <TooltipTrigger render={<span className="cursor-default" />}>{r.ago}</TooltipTrigger>
                        <TooltipContent>{r.exact}</TooltipContent>
                      </Tooltip>
                    ) : (
                      r.ago
                    )}
                  </td>
                  <td className="whitespace-nowrap text-end" onClick={(e) => e.stopPropagation()}>
                    <span
                      className={cn(
                        "inline-flex transition-opacity",
                        confirmKey !== k && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 focus-within:opacity-100",
                      )}
                    >
                      {action(r)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {any && (
          <div className="pointer-events-none sticky bottom-3 z-20 flex justify-center px-3 pt-3">
            <div
              role="toolbar"
              aria-label={fill(t.bulk.selected, { n: String(picked.length) })}
              className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border bg-popover px-3 py-2 text-sm shadow-lg"
            >
              <span className="font-medium tabular-nums">{fill(t.bulk.selected, { n: String(picked.length) })}</span>
              <span className="h-5 w-px bg-border" />
              {bulkConfirm ? (
                <>
                  <span className="max-w-sm text-xs text-muted-foreground">{t.bulk.note}</span>
                  <Button variant="destructive" size="sm" disabled={pending} onClick={() => bulk("deactivate")}>
                    {fill(t.bulk.confirm, { n: String(picked.length) })}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setBulkConfirm(false)}>
                    {t.act.cancel}
                  </Button>
                </>
              ) : (
                <>
                  <select
                    value=""
                    disabled={pending}
                    onChange={(e) => e.target.value && bulk("role", e.target.value as Role)}
                    className="h-8 rounded-lg border bg-background px-2 text-sm"
                  >
                    <option value="">{t.bulk.changeRole}</option>
                    {ctx.roles.map((role) => (
                      <option key={role} value={role}>
                        {ctx.roleLabels[role]}
                      </option>
                    ))}
                  </select>
                  <Button variant="outline" size="sm" disabled={pending} onClick={() => bulk("activate")}>
                    {t.bulk.activate}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    className="text-status-danger hover:text-status-danger"
                    onClick={() => setBulkConfirm(true)}
                  >
                    {t.bulk.deactivate}
                  </Button>
                  <Tooltip>
                    <TooltipTrigger render={<span className="text-muted-foreground" />}>
                      <Info className="size-4" aria-label={t.bulk.note} />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">{t.bulk.note}</TooltipContent>
                  </Tooltip>
                </>
              )}
              <Button variant="ghost" size="icon-sm" aria-label={t.bulk.clear} onClick={clear}>
                <X className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </DataTable>

      <UserSheet
        row={open?.kind === "user" ? open : null}
        ctx={ctx}
        history={open && details?.id === open.id ? details.history : null}
        onClose={close}
      />
      <InviteSheet
        open={inviteNew || open?.kind === "invite"}
        row={open?.kind === "invite" ? open : null}
        ctx={ctx}
        onClose={() => {
          setInviteNew(false);
          if (open?.kind === "invite") setOpenKey(null);
        }}
      />
    </>
  );
}
