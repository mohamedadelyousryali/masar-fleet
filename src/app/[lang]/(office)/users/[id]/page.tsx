import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { eq } from "drizzle-orm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoAccess } from "@/components/fleet/no-access";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge } from "@/components/fleet/status-badge";
import { UserAccessForm } from "@/components/users/user-access-form";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { branchName, listBranches } from "@/db/queries/branches";
import { activeAdminCount, listOfficeUsers, openWorkOf, userHistory } from "@/db/queries/users";
import { totalWork } from "@/domain/users/rules";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { pageAccess } from "@/lib/auth/guard";
import { WORK_KINDS } from "@/lib/auth/permissions";

export default async function UserPage({ params }: PageProps<"/[lang]/users/[id]">) {
  const locale = await getLocale();
  const gate = await pageAccess("users", locale);
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [[user], t, everyone, branches, work, admins, history] = await Promise.all([
    db.select().from(s.users).where(eq(s.users.id, id)),
    getDictionary(),
    listOfficeUsers(),
    listBranches(),
    openWorkOf(id),
    activeAdminCount(),
    userHistory(id),
  ]);
  if (!user) notFound();
  const tu = t.users;
  const td = tu.detail;
  const name = (u: { nameAr: string; nameEn: string }) => (locale === "ar" ? u.nameAr : u.nameEn);
  const personName = (uid: unknown) => {
    const u = everyone.find((x) => x.id === uid);
    return u ? name(u) : td.system;
  };
  const branchLabel = (bid: unknown) => {
    const b = branches.find((x) => x.id === bid);
    return b ? branchName(b, locale) : tu.allBranches;
  };
  const roleLabel = (r: unknown) => (typeof r === "string" && r in t.roles ? t.roles[r as s.Role] : String(r ?? ""));
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;

  // One line per change, in plain words.
  const describe = (e: typeof s.auditLog.$inferSelect) => {
    const d = e.data;
    const tpl = tu.log[e.action as keyof typeof tu.log] ?? e.action;
    return fill(tpl, {
      role: roleLabel(d.role),
      from: e.action === "user.branch_changed" ? branchLabel(d.from) : roleLabel(d.from),
      to: e.action === "user.branch_changed" ? branchLabel(d.to) : e.action === "work.handed_over" ? personName(d.to) : roleLabel(d.to),
      count: formatNumber(Number(d.count ?? 0), locale),
    });
  };

  return (
    <>
      <Link href={`/${locale}/users`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <Back className="size-4" />
        {td.back}
      </Link>
      <PageHeader title={name(user)} description={user.email ?? undefined}>
        <StatusBadge tone={user.active ? "ok" : "neutral"}>{user.active ? tu.active : tu.inactive}</StatusBadge>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{td.access}</CardTitle>
            <CardDescription>{td.accessDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <UserAccessForm
              user={{ id: user.id, name: name(user), role: user.role, branchId: user.branchId, active: user.active }}
              self={user.id === gate.user.id}
              activeAdmins={admins}
              work={work}
              people={everyone.map((u) => ({ id: u.id, name: name(u), role: u.role, active: u.active }))}
              roles={[...s.roleEnum.enumValues]}
              branches={branches.map((b) => ({ id: b.id, name: branchName(b, locale) }))}
              roleLabels={t.roles}
              t={tu}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{td.openWork}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {totalWork(work) === 0 ? (
                <p className="text-muted-foreground">{td.openWorkNone}</p>
              ) : (
                <ul className="space-y-1">
                  {WORK_KINDS.filter((k) => work[k] > 0).map((k) => (
                    <li key={k}>{fill(td.work[k], { n: formatNumber(work[k], locale) })}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{td.history}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {history.length === 0 ? (
                <p className="text-muted-foreground">{td.historyEmpty}</p>
              ) : (
                <ol className="space-y-2">
                  {history.map((e) => (
                    <li key={e.id}>
                      <p>{describe(e)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(e.at, locale)} {formatTime(e.at, locale)} · {fill(td.by, { name: personName(e.actorUserId) })}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
