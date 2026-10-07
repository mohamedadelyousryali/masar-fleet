import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { NoAccess } from "@/components/fleet/no-access";
import { PageHeader } from "@/components/fleet/page-header";
import { UsersView } from "@/components/users/users-view";
import type { HistoryLine, Status, UserRow } from "@/components/users/user-sheets";
import * as s from "@/db/schema";
import { branchName, listBranches } from "@/db/queries/branches";
import { activeAdminCount, listOfficeUsers, listOpenInvites, openWorkByUser, userHistory } from "@/db/queries/users";
import { matches, pageSize, paginate, param } from "@/domain/list/query";
import { inviteState } from "@/domain/users/rules";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { pageAccess } from "@/lib/auth/guard";
import { DOCUMENT_SCOPE, MODULES, PERMISSIONS } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

const ROLES = s.roleEnum.enumValues;
const STATUSES: Status[] = ["active", "invited", "inactive", "expired"];
const NO_WORK = { incidents: 0, workOrders: 0, trips: 0 };

// Users (Admin only): office staff and invites in one list, and a read-only
// Roles tab generated from the permissions table the server enforces.
// Drivers aren't managed here; they stay in Drivers.
export default async function UsersPage({ searchParams }: PageProps<"/[lang]/users">) {
  const locale = await getLocale();
  const gate = await pageAccess("users", locale);
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const focusId = param(sp, "user");
  const [t, users, invites, branches, work, admins, history] = await Promise.all([
    getDictionary(),
    listOfficeUsers(),
    listOpenInvites(),
    listBranches(),
    openWorkByUser(),
    activeAdminCount(),
    focusId ? userHistory(focusId) : Promise.resolve(null),
  ]);
  const tu = t.users;
  const tab = param(sp, "tab") === "roles" ? "roles" : "users";
  const name = (u: { nameAr: string; nameEn: string }) => (locale === "ar" ? u.nameAr : u.nameEn);
  const n = (x: number) => formatNumber(x, locale);
  const now = requestNow();
  const exact = (d: Date) => `${formatDate(d, locale)} ${formatTime(d, locale)}`;

  const all: UserRow[] = [
    ...users.map(
      (u): UserRow => ({
        kind: "user",
        id: u.id,
        name: name(u),
        nameAr: u.nameAr,
        nameEn: u.nameEn,
        email: u.email,
        role: u.role,
        branchId: u.branchId,
        status: u.active ? "active" : "inactive",
        ago: u.lastSeenAt ? formatAgo(u.lastSeenAt, locale, now) : tu.never,
        exact: u.lastSeenAt ? exact(u.lastSeenAt) : null,
        self: u.id === gate.user.id,
        work: work.get(u.id) ?? NO_WORK,
      }),
    ),
    ...invites.map((i): UserRow => {
      const expired = inviteState(i, new Date(now)) === "expired";
      return {
        kind: "invite",
        id: i.id,
        name: i.name,
        nameAr: i.name,
        nameEn: i.name,
        email: i.email,
        role: i.role,
        branchId: i.branchId,
        status: expired ? "expired" : "invited",
        ago: fill(tu.invitedAgo, { ago: formatAgo(i.sentAt, locale, now) }),
        exact: exact(i.sentAt),
        self: false,
        work: NO_WORK,
        inviteLine: fill(expired ? tu.sheet.inviteExpired : tu.sheet.inviteStatus, {
          sent: formatDate(i.sentAt, locale),
          until: formatDate(i.expiresAt, locale),
        }),
      };
    }),
  ];

  const q = param(sp, "q");
  const role = param(sp, "role");
  const status = param(sp, "status");
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    all.filter((r) => (!role || r.role === role) && (!status || r.status === status) && matches(q, r.nameAr, r.nameEn, r.email)),
    param(sp, "page"),
    size,
  );
  const focus = all.find((r) => r.kind === "user" && r.id === focusId) ?? null;

  // The open user's change log, one plain line per change.
  const personName = (uid: unknown) => {
    const u = users.find((x) => x.id === uid);
    return u ? name(u) : tu.detail.system;
  };
  const branchLabel = (bid: unknown) => {
    const b = branches.find((x) => x.id === bid);
    return b ? branchName(b, locale) : tu.allBranches;
  };
  const roleLabel = (r: unknown) => (typeof r === "string" && r in t.roles ? t.roles[r as s.Role] : String(r ?? ""));
  const lines: HistoryLine[] | null =
    focus && history
      ? history.map((e) => {
          const d = e.data;
          const branch = e.action === "user.branch_changed";
          return {
            id: e.id,
            text: fill(tu.log[e.action as keyof typeof tu.log] ?? e.action, {
              role: roleLabel(d.role),
              from: branch ? branchLabel(d.from) : roleLabel(d.from),
              to: branch ? branchLabel(d.to) : e.action === "work.handed_over" ? personName(d.to) : roleLabel(d.to),
              count: n(Number(d.count ?? 0)),
            }),
            meta: `${exact(e.at)} · ${fill(tu.detail.by, { name: personName(e.actorUserId) })}`,
          };
        })
      : null;

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      {/* Spacing steps on this page: 32 between sections, 16 within, 8 between small parts. */}
      <div className="pb-2">
        <PageHeader title={tu.title} description={tu.subtitle} />
      </div>
      <nav className="mb-6 flex gap-2 border-b border-border/60 text-sm" aria-label={tu.title}>
        {(["users", "roles"] as const).map((k) => (
          <Link
            key={k}
            href={k === "roles" ? "?tab=roles" : "?"}
            aria-current={tab === k ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2",
              tab === k ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tu.tabs[k]}
          </Link>
        ))}
      </nav>

      {tab === "users" ? (
        <UsersView
          table={{
            summary: fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) }),
            page: p.page,
            pages: p.pages,
            size,
            empty: p.total === 0,
            labels: { ...t.list, search: tu.searchHint },
            filters: [
              { key: "role", label: tu.role, options: ROLES.map((r) => ({ value: r, label: t.roles[r] })) },
              { key: "status", label: tu.status, options: STATUSES.map((x) => ({ value: x, label: { active: tu.active, invited: tu.invited, inactive: tu.inactive, expired: tu.expired }[x] })) },
            ],
          }}
          rows={p.rows}
          focus={focus}
          details={focus && lines ? { id: focus.id, history: lines } : null}
          ctx={{
            locale,
            t: tu,
            roles: [...ROLES],
            roleLabels: t.roles,
            branches: branches.map((b) => ({ id: b.id, name: branchName(b, locale) })),
            people: users.map((u) => ({ id: u.id, name: name(u), role: u.role, active: u.active })),
            activeAdmins: admins,
          }}
        />
      ) : (
        <RolesMatrix t={t} people={(r) => users.filter((u) => u.role === r && u.active).length} n={n} />
      )}
    </div>
  );
}

type Dict = Awaited<ReturnType<typeof getDictionary>>;

// Roles as columns, modules as rows (sidebar order). One value per cell.
function RolesMatrix({ t, people, n }: { t: Dict; people: (r: s.Role) => number; n: (x: number) => string }) {
  const tr = t.users.roles;
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <p className="mb-4 text-sm text-foreground/60">{tr.intro}</p>
      <div className="overflow-auto rounded-xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border/60 text-foreground/60">
            <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
              <th>{tr.module}</th>
              {ROLES.map((r) => (
                <th key={r} className="whitespace-nowrap">
                  <span className="block text-foreground">{t.roles[r]}</span>
                  <span className="mt-0.5 block font-normal">{fill(tr.people, { n: n(people(r)) })}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {MODULES.map((m) => (
              <tr key={m} className="[&>td]:px-4 [&>td]:py-3">
                <td className="font-medium whitespace-nowrap">{t.nav[m]}</td>
                {ROLES.map((r) => {
                  const access = PERMISSIONS[r][m];
                  const scoped = m === "compliance" && access && DOCUMENT_SCOPE[r];
                  return (
                    <td key={r} className="whitespace-nowrap">
                      {access === "act" ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                          <Pencil className="size-3.5" />
                          {tr.act}
                          {scoped && <span aria-hidden>*</span>}
                        </span>
                      ) : access === "view" ? (
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <Eye className="size-3.5" />
                          {tr.view}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">
                          <span aria-hidden>—</span>
                          <span className="sr-only">{tr.none}</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-foreground/60">* {tr.scope}</p>
    </div>
  );
}
