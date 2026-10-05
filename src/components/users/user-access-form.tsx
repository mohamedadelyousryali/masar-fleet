"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass } from "@/components/settings/field";
import type { Role } from "@/db/schema";
import { handOverCandidates, removesLastAdmin, totalWork, workToHandOver, type OpenWork } from "@/domain/users/rules";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import type { WorkKind } from "@/lib/auth/permissions";
import { useAction } from "@/lib/use-action";
import { updateUserAction } from "@/server/user-actions";

type T = Dictionary["users"];
type Person = { id: string; name: string; role: Role; active: boolean };

// A user's page: change role / branch, deactivate or reactivate. The same
// rules as the server (domain/users/rules.ts) decide what shows: the last
// Admin guard, and a hand-over picker when the change takes away open work.
export function UserAccessForm({
  user,
  self,
  activeAdmins,
  work,
  people,
  roles,
  branches,
  roleLabels,
  t,
}: {
  user: { id: string; name: string; role: Role; branchId: string | null; active: boolean };
  self: boolean;
  activeAdmins: number;
  work: OpenWork;
  people: Person[];
  roles: Role[];
  branches: { id: string; name: string }[];
  roleLabels: Record<Role, string>;
  t: T;
}) {
  const td = t.detail;
  const router = useRouter();
  const [role, setRole] = useState<Role>(user.role);
  const [branchId, setBranchId] = useState(user.branchId ?? "");
  const [handOverTo, setHandOverTo] = useState("");
  const [message, setMessage] = useState<{ ok?: string; error?: string } | null>(null);
  const { pending, run } = useAction();

  // What saving the role would need, and what deactivating would need.
  const roleKinds = workToHandOver(work, { role, active: user.active });
  const offKinds = workToHandOver(work, { role: user.role, active: false });
  const kindsNow = roleKinds.length ? roleKinds : offKinds;
  const candidates = handOverCandidates(people, user.id, kindsNow);
  // Ops Manager by default.
  const picked = handOverTo || candidates[0]?.id || "";

  const save = (change: { role: Role; branchId: string | null; active: boolean }, kinds: WorkKind[], ok: string) => {
    if (removesLastAdmin(user, change, activeAdmins)) return setMessage({ error: td.lastAdmin });
    if (kinds.length && !picked) return setMessage({ error: td.handoverMissing });
    run(async () => {
      const r = await updateUserAction({ userId: user.id, ...change, handOverTo: kinds.length ? picked : null });
      if (!r.ok) return setMessage({ error: { self: td.self, lastAdmin: td.lastAdmin, handover: td.handoverMissing, noChange: td.noChange }[r.code] });
      setMessage({ ok });
      setHandOverTo("");
      router.refresh();
    });
  };

  const lastAdminRole = removesLastAdmin(user, { role, active: user.active }, activeAdmins);
  const lastAdminOff = removesLastAdmin(user, { role: user.role, active: false }, activeAdmins);

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.role} error={lastAdminRole ? td.lastAdmin : null}>
            <select
              value={role}
              onChange={(e) => {
                setMessage(null);
                setRole(e.target.value as Role);
              }}
              disabled={!user.active}
              aria-invalid={lastAdminRole}
              className={`${inputClass} px-2`}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.branch}>
            <select
              value={branchId}
              onChange={(e) => {
                setMessage(null);
                setBranchId(e.target.value);
              }}
              disabled={!user.active}
              className={`${inputClass} px-2`}
            >
              <option value="">{t.allBranches}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      {/* Hand-over: shown when the change at hand takes work away from them. */}
      {user.active && totalWork(work) > 0 && (roleKinds.length > 0 || (!self && !lastAdminOff)) && (
        <section className="space-y-3 rounded-lg border border-status-warn/40 bg-status-warn/10 p-3 text-sm">
          <h3 className="font-medium">{td.handover}</h3>
          <p className="text-muted-foreground">{fill(td.handoverBody, { name: user.name })}</p>
          {candidates.length ? (
            <Field label={td.handoverTo}>
              <select value={picked} onChange={(e) => setHandOverTo(e.target.value)} className={`${inputClass} max-w-xs px-2`} data-testid="handover-to">
                {candidates.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {roleLabels[p.role]}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <p className="text-status-danger">{td.handoverNone}</p>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {user.active && (
          <Button
            disabled={pending || lastAdminRole || (role === user.role && (branchId || null) === user.branchId)}
            onClick={() => save({ role, branchId: branchId || null, active: true }, roleKinds, td.saved)}
          >
            {pending ? td.saving : td.save}
          </Button>
        )}
        <FormStatus ok={message?.ok} error={message?.error} />
      </div>

      <section className="space-y-2 border-t pt-4">
        <h3 className="text-sm font-medium">{td.account}</h3>
        {user.active ? (
          <>
            <p className="text-sm text-muted-foreground">{self ? td.self : lastAdminOff ? td.lastAdmin : td.deactivateHint}</p>
            <Button
              variant="destructive"
              disabled={pending || self || lastAdminOff}
              onClick={() => save({ role: user.role, branchId: user.branchId, active: false }, offKinds, td.deactivated)}
            >
              {td.deactivate}
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{td.reactivateHint}</p>
            <Button variant="outline" disabled={pending} onClick={() => save({ role: user.role, branchId: user.branchId, active: true }, [], td.reactivated)}>
              {td.reactivate}
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
