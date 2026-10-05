import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoAccess } from "@/components/fleet/no-access";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge } from "@/components/fleet/status-badge";
import { InviteForm, ResendButton } from "@/components/users/invite-form";
import * as s from "@/db/schema";
import { branchName, listBranches } from "@/db/queries/branches";
import { listOfficeUsers, listOpenInvites } from "@/db/queries/users";
import { INVITE_TTL_DAYS, inviteState } from "@/domain/users/rules";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber } from "@/lib/format";
import { pageAccess } from "@/lib/auth/guard";
import { MODULES, PERMISSIONS } from "@/lib/auth/permissions";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { cn } from "@/lib/utils";

const ROLES = s.roleEnum.enumValues;

// Users (Admin only): office staff and invites, and a read-only Roles tab
// generated from the permissions table the server enforces. Drivers aren't
// managed here; they stay in Drivers.
export default async function UsersPage({ searchParams }: PageProps<"/[lang]/users">) {
  const locale = await getLocale();
  const gate = await pageAccess("users", locale);
  if (!gate) return <NoAccess />;
  const [t, sp, users, invites, branches] = await Promise.all([getDictionary(), searchParams, listOfficeUsers(), listOpenInvites(), listBranches()]);
  const tu = t.users;
  const tab = sp.tab === "roles" ? "roles" : "users";
  const name = (u: { nameAr: string; nameEn: string }) => (locale === "ar" ? u.nameAr : u.nameEn);
  const branchLabel = (id: string | null) => {
    const b = branches.find((x) => x.id === id);
    return b ? branchName(b, locale) : tu.allBranches;
  };
  const n = (x: number) => formatNumber(x, locale);
  const now = new Date();

  return (
    <>
      <PageHeader title={tu.title} description={tu.subtitle} />
      <nav className="mb-6 flex gap-1 border-b" aria-label={tu.title}>
        {(["users", "roles"] as const).map((k) => (
          <Link
            key={k}
            href={`/${locale}/users${k === "roles" ? "?tab=roles" : ""}`}
            aria-current={tab === k ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm",
              tab === k ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tu.tabs[k]}
          </Link>
        ))}
      </nav>

      {tab === "users" ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-6">
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-muted-foreground">
                      <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                        <th>{tu.name}</th>
                        <th>{tu.role}</th>
                        <th>{tu.branch}</th>
                        <th>{tu.status}</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {users.map((u) => (
                        <tr key={u.id} className="[&>td]:px-4 [&>td]:py-2.5">
                          <td>
                            <span className="font-medium">{name(u)}</span>
                            {u.id === gate.user.id && <span className="ms-1.5 text-xs text-muted-foreground">({tu.you})</span>}
                            <span dir="ltr" className="block text-xs text-muted-foreground">
                              {u.email}
                            </span>
                          </td>
                          <td>{t.roles[u.role]}</td>
                          <td>{branchLabel(u.branchId)}</td>
                          <td>
                            <StatusBadge tone={u.active ? "ok" : "neutral"}>{u.active ? tu.active : tu.inactive}</StatusBadge>
                          </td>
                          <td className="text-end">
                            <Link href={`/${locale}/users/${u.id}`} className="text-sm font-medium text-primary hover:underline">
                              {tu.manage}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{tu.invites}</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {invites.length === 0 ? (
                  <p className="px-4 pb-2 text-sm text-muted-foreground">{tu.invitesEmpty}</p>
                ) : (
                  <ul className="divide-y border-t">
                    {invites.map((i) => {
                      const state = inviteState(i, now);
                      return (
                        <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">
                              {i.name} <span className="font-normal text-muted-foreground">· {t.roles[i.role]} · {branchLabel(i.branchId)}</span>
                            </p>
                            <p dir="ltr" className="text-xs text-muted-foreground [unicode-bidi:plaintext]">
                              {i.email}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {fill(tu.sentOn, { date: formatDate(i.sentAt, locale) })} ·{" "}
                              {fill(state === "pending" ? tu.expiresOn : tu.expiredOn, { date: formatDate(i.expiresAt, locale) })}
                            </p>
                          </div>
                          <StatusBadge tone={state === "pending" ? "info" : "warn"}>{state === "pending" ? tu.pending : tu.expired}</StatusBadge>
                          <ResendButton inviteId={i.id} locale={locale} label={tu.resend} t={tu} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="self-start">
            <CardHeader>
              <CardTitle>{tu.invite.title}</CardTitle>
              <CardDescription>{fill(tu.invite.desc, { days: n(INVITE_TTL_DAYS) })}</CardDescription>
            </CardHeader>
            <CardContent>
              <InviteForm
                locale={locale}
                roles={[...ROLES]}
                branches={branches.map((b) => ({ id: b.id, name: branchName(b, locale) }))}
                t={tu}
                roleLabels={t.roles}
              />
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">{tu.roles.intro}</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {ROLES.map((role) => {
              const modules = MODULES.filter((m) => PERMISSIONS[role][m]);
              const people = users.filter((u) => u.role === role && u.active).length;
              return (
                <Card key={role}>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2">
                      {t.roles[role]}
                      <span className="text-xs font-normal text-muted-foreground">
                        {fill(tu.roles.count, { n: n(modules.length) })} · {fill(tu.roles.people, { n: n(people) })}
                      </span>
                    </CardTitle>
                    <CardDescription>{tu.roles.notes[role]}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <p>
                      <span className="text-muted-foreground">{tu.roles.lands}: </span>
                      <span className="font-medium">{t.nav[ROLE_HOME[role] as keyof typeof t.nav]}</span>
                    </p>
                    <div>
                      <p className="mb-1.5 text-muted-foreground">{tu.roles.modules}</p>
                      <ul className="flex flex-wrap gap-1.5">
                        {modules.map((m) => {
                          const access = PERMISSIONS[role][m]!;
                          return (
                            <li key={m}>
                              <StatusBadge tone={access === "act" ? "ok" : "info"}>
                                {t.nav[m]}
                                <span className="font-normal opacity-80">· {tu.roles[access]}</span>
                              </StatusBadge>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
