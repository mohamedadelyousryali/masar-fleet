import Link from "next/link";
import { Check } from "lucide-react";
import { NoAccess } from "@/components/fleet/no-access";
import { PageHeader } from "@/components/fleet/page-header";
import { UsersView } from "@/components/users/users-view";
import type { Status, UserRow } from "@/components/users/user-sheets";
import * as s from "@/db/schema";
import { branchName, listBranches } from "@/db/queries/branches";
import { activeAdminCount, listOfficeUsers, listOpenInvites, openWorkByUser } from "@/db/queries/users";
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
  const [t, users, invites, branches, work, admins] = await Promise.all([
    getDictionary(),
    listOfficeUsers(),
    listOpenInvites(),
    listBranches(),
    openWorkByUser(),
    activeAdminCount(),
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

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tu.title} />
      {/* Spacing: 24 under the tabs, 16 within a group. */}
      <nav className="mb-6 flex gap-2 border-b border-border/60 text-sm" aria-label={tu.title}>
        {(["users", "roles"] as const).map((k) => (
          <Link
            key={k}
            href={k === "roles" ? "?tab=roles" : "?"}
            aria-current={tab === k ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2",
              tab === k ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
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
        <RolesMatrix t={t} />
      )}
    </div>
  );
}

type Dict = Awaited<ReturnType<typeof getDictionary>>;

// Roles as columns, modules as rows (sidebar order). One value per cell.
// Only the table box scrolls (like the Users tab); its header row sticks.
function RolesMatrix({ t }: { t: Dict }) {
  const tr = t.users.roles;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="mb-4 text-sm text-foreground/60">{tr.intro}</p>
      <div className="min-h-0 shrink overflow-auto rounded-xl border border-transparent bg-card shadow-xs dark:border-border/60 dark:shadow-none">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted text-foreground/60 shadow-[inset_0_-1px_0_var(--border)]">
            <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-center [&>th]:text-[13px] [&>th]:font-medium">
              <th className="text-start!">{tr.module}</th>
              {ROLES.map((r) => (
                <th key={r} className="whitespace-nowrap text-foreground">
                  {t.roles[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {MODULES.map((m) => (
              <tr key={m} className="[&>td]:px-4 [&>td]:py-3 [&>td]:text-center">
                <td className="font-medium whitespace-nowrap text-start!">{t.nav[m]}</td>
                {ROLES.map((r) => {
                  const access = PERMISSIONS[r][m];
                  const scoped = m === "compliance" && access && DOCUMENT_SCOPE[r];
                  return (
                    <td key={r} className="whitespace-nowrap">
                      {access === "act" ? (
                        <span className="inline-flex items-center gap-0.5 text-status-ok">
                          <Check className="size-4" strokeWidth={2.5} aria-hidden />
                          <span className="sr-only">{tr.act}</span>
                          {scoped && <span aria-hidden>*</span>}
                        </span>
                      ) : access === "view" ? (
                        <span className="text-foreground/60">{tr.view}</span>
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
