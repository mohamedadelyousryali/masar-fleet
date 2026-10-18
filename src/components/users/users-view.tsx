"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Ellipsis, Pencil, Plus, RotateCcw, SendHorizontal, UserX, CircleX } from "lucide-react";
import { HeaderActions } from "@/components/atoms/header-actions";
import { toast } from "sonner";
import { Button } from "@/components/atoms/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/molecules/dropdown-menu";
import { DataTable, type DataTableFilter } from "@/components/organisms/data-table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/atoms/tooltip";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { resendInviteAction, updateUserAction } from "@/server/user-actions";
import { DeactivateDialog, InviteSheet, RevokeDialog, UserSheet, statusLabel, type UserRow, type UsersCtx } from "./user-sheets";

// Status as a colored dot and plain text; color stays for meaning only.
const DOT = { active: "bg-success-solid", invited: "bg-info-solid", inactive: "bg-(--color-text-tertiary)/40", expired: "bg-warning-solid" } as const;

type TableProps = Omit<React.ComponentProps<typeof DataTable>, "children" | "actions" | "filters"> & { filters: DataTableFilter[] };

const keyOf = (r: UserRow) => `${r.kind}:${r.id}`;

// Users tab: one list for people and invites. A row (or its name) opens the
// edit sheet; the "⋯" menu at the row's end holds the rest (resend, revoke,
// deactivate / reactivate). Multi-select and bulk actions are paused until
// the actions get their own pass (bulkUsersAction stays on the server).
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
  const [dialog, setDialog] = useState<{ kind: "deactivate" | "revoke"; row: UserRow } | null>(null);

  const all = focus && !rows.some((r) => keyOf(r) === keyOf(focus)) ? [...rows, focus] : rows;
  const open = all.find((r) => keyOf(r) === openKey) ?? null;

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


  const isLastAdmin = (r: UserRow) => r.role === "admin" && r.status === "active" && ctx.activeAdmins <= 1;
  const reactivate = (r: UserRow) =>
    run(() => updateUserAction({ userId: r.id, role: r.role, branchId: r.branchId, active: true, handOverTo: null }), {
      onDone: () => {
        toast.success(fill(t.act.activated, { name: r.name }));
        router.refresh();
      },
    });

  // The row menu: edit first, the destructive action last and in red.
  const menu = (r: UserRow) => {
    const blocked = r.self ? t.act.selfNo : isLastAdmin(r) ? t.act.lastAdminNo : null;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" className="text-tertiary" aria-label={fill(t.act.menu, { name: r.name })} />}
        >
          <Ellipsis className="icon-size-md" />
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
                <SendHorizontal className="rtl:rotate-180" />
                {t.resend}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setDialog({ kind: "revoke", row: r })}>
                <CircleX />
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

  const th = "[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-4 [&>td]:py-3";

  return (
    <>
      <HeaderActions>
        <Button size="sm" onClick={() => setInviteNew(true)}>
          <Plus className="icon-size-md" />
          {t.inviteUser}
        </Button>
      </HeaderActions>
      <DataTable {...table}>
        <table className="w-full min-w-[56rem] table-fixed text-body">
          <thead className="text-tertiary">
            <tr className={th}>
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
          <tbody className="divide-y divide-subtle">
            {rows.map((r) => {
              const k = keyOf(r);
              return (
                <tr
                  key={k}
                  tabIndex={0}
                  aria-label={fill(t.openRow, { name: r.name })}
                  onClick={() => openRow(r)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter") openRow(r);
                  }}
                  className={cn(
 "group cursor-pointer outline-none hover:bg-neutral-subtle/50 focus-visible:bg-neutral-subtle/50 focus-visible:focus-ring-inset",
                    openKey === k && "bg-neutral-subtle",
                    td,
                  )}
                >
                  <td className="truncate" title={r.name}>
                    <span className="font-medium">{r.name}</span>
                    {r.self && <span className="ms-1.5 text-body text-default/60">({t.you})</span>}
                  </td>
                  <td className="truncate text-default/60" title={r.email ?? undefined}>
                    <bdi dir="ltr">{r.email ?? "—"}</bdi>
                  </td>
                  <td className="truncate">{ctx.roleLabels[r.role]}</td>
                  <td className="whitespace-nowrap">
                    <span className={cn("inline-flex items-center gap-2", r.status === "inactive" && "text-default/60")}>
                      <span className={cn("size-2 rounded-full", DOT[r.status])} aria-hidden />
                      {statusLabel(t, r.status)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-default/60">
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
