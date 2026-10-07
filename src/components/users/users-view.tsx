"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Info, MoreHorizontal, Pencil, Plus, RotateCcw, Send, UserX, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable, type DataTableFilter } from "@/components/ui/data-table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/db/schema";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { bulkUsersAction, resendInviteAction, updateUserAction } from "@/server/user-actions";
import { DeactivateDialog, InviteSheet, RevokeDialog, UserSheet, statusLabel, type UserRow, type UsersCtx } from "./user-sheets";

// Calmer look, piloted on this page only: quiet toolbar controls, a tinted
// header band, faint row lines, more room between groups.
const AIRY = {
  toolbar: "mb-4 gap-3 [&_input]:border-transparent [&_input]:bg-muted/60 [&_select]:border-transparent [&_select]:bg-muted/60",
  box: "border-border/60",
  footer: "mt-4",
};

// Status as a colored dot and plain text; color stays for meaning only.
const DOT = { active: "bg-status-ok", invited: "bg-status-info", inactive: "bg-muted-foreground/40", expired: "bg-status-warn" } as const;

type TableProps = Omit<React.ComponentProps<typeof DataTable>, "children" | "actions" | "filters"> & { filters: DataTableFilter[] };

const keyOf = (r: UserRow) => `${r.kind}:${r.id}`;

// Users tab: one list for people and invites. A row (or its name) opens the
// edit sheet; the "⋯" menu at the row's end holds the rest (resend, revoke,
// deactivate / reactivate). Checkboxes show on hover and stay once anything
// is picked, for the bulk bar.
export function UsersView({
  table,
  rows,
  focus,
  ctx,
}: {
  table: TableProps;
  rows: UserRow[];
  // The row ?user= points at, even when it isn't on this page.
  focus: UserRow | null;
  ctx: UsersCtx;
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
  const [dialog, setDialog] = useState<{ kind: "deactivate" | "revoke"; row: UserRow } | null>(null);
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
  const reactivate = (r: UserRow) =>
    run(() => updateUserAction({ userId: r.id, role: r.role, branchId: r.branchId, active: true, handOverTo: null }), {
      onDone: () => {
        toast.success(fill(t.act.activated, { name: r.name }));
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

  // The row menu: edit first, the destructive action last and in red.
  const menu = (r: UserRow) => {
    const blocked = r.self ? t.act.selfNo : isLastAdmin(r) ? t.act.lastAdminNo : null;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={fill(t.act.menu, { name: r.name })} />}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-40">
          <DropdownMenuItem onClick={() => openRow(r)}>
            <Pencil />
            {t.act.edit}
          </DropdownMenuItem>
          {r.kind === "invite" ? (
            <>
              <DropdownMenuItem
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
                <Send />
                {t.resend}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setDialog({ kind: "revoke", row: r })}>
                <XCircle />
                {t.act.revoke}
              </DropdownMenuItem>
            </>
          ) : r.status === "inactive" ? (
            <DropdownMenuItem disabled={pending} onClick={() => reactivate(r)}>
              <RotateCcw />
              {t.act.activate}
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" disabled={!!blocked} title={blocked ?? undefined} onClick={() => setDialog({ kind: "deactivate", row: r })}>
                <UserX />
                {t.act.deactivate}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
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
        <table className="w-full min-w-[56rem] table-fixed text-sm">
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
              {/* Fixed shares so no column hogs the row: name and email get the
                  most, the short ones a fair slice; long text truncates. */}
              <th className="w-[26%]">{t.user}</th>
              <th className="w-[28%]">{t.email}</th>
              <th className="w-[16%]">{t.role}</th>
              <th className="w-[13%]">{t.status}</th>
              <th className="w-[17%]">{t.latest}</th>
              <th className="w-14">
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
                  <td className="truncate" title={r.name}>
                    <span className="font-medium">{r.name}</span>
                    {r.self && <span className="ms-1.5 text-[13px] text-foreground/60">({t.you})</span>}
                  </td>
                  <td className="truncate text-foreground/60" title={r.email ?? undefined}>
                    <bdi dir="ltr">{r.email ?? "—"}</bdi>
                  </td>
                  <td className="truncate">{ctx.roleLabels[r.role]}</td>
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
                  <td className="py-0! text-end" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                    {menu(r)}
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

      <UserSheet row={open?.kind === "user" ? open : null} ctx={ctx} onClose={close} />
      <DeactivateDialog key={`d:${dialog?.row.id}`} row={dialog?.kind === "deactivate" ? dialog.row : null} ctx={ctx} onClose={() => setDialog(null)} />
      <RevokeDialog row={dialog?.kind === "revoke" ? dialog.row : null} ctx={ctx} onClose={() => setDialog(null)} />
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
