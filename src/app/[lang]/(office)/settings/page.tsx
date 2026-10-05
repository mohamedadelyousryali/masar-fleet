import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge, severityTone, type Tone } from "@/components/fleet/status-badge";
import { ThresholdsForm } from "@/components/settings/thresholds-form";
import { UserActiveToggle } from "@/components/settings/user-active-toggle";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { ALERT_DEFAULTS, RUNS_24_7, SLA_MINUTES } from "@/domain/incident/routing";
import { firstEscalation } from "@/domain/incident/escalation";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatNumber } from "@/lib/format";
import { getThresholds } from "@/server/settings";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { MODULES, PERMISSIONS } from "@/lib/auth/permissions";

// The roles matrix comes straight from the permissions table the server
// enforces (lib/auth/permissions.ts), so it can't drift from what really happens.
const ROLES = s.roleEnum.enumValues;
const ACCESS_TONE = { act: "ok", view: "info", none: "neutral" } as const satisfies Record<string, Tone>;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default async function SettingsPage() {
  const gate = await pageAccess("settings", await getLocale());
  if (!gate) return <NoAccess />;
  const { user, canAct: canEdit } = gate;
  const [t, locale, thresholds, branches, users, vehicles, drivers, workshops] = await Promise.all([
    getDictionary(),
    getLocale(),
    getThresholds(),
    db.select().from(s.branches),
    db.select().from(s.users),
    db.select({ branchId: s.vehicles.branchId }).from(s.vehicles),
    db.select({ branchId: s.drivers.branchId }).from(s.drivers),
    db.select({ branchId: s.workshops.branchId }).from(s.workshops),
  ]);
  const tt = getInsightsDictionary(locale).settings;
  const n =(x: number) => formatNumber(x, locale);
  const other = locale === "ar" ? "en" : "ar";
  const branchName = (id: string | null) => {
    const b = branches.find((x) => x.id === id);
    return b ? (locale === "ar" ? b.nameAr : b.nameEn) : tt.users.allBranches;
  };

  return (
    <>
      <PageHeader title={tt.title} description={tt.subtitle} />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{tt.thresholds.title}</CardTitle>
            <CardDescription>{tt.thresholds.desc}</CardDescription>
          </CardHeader>
          <CardContent>
            <ThresholdsForm initial={thresholds} canEdit={canEdit} locale={locale} labels={tt.thresholds} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{tt.company.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Row label={tt.company.name} value={tt.company.nameValue} />
                <Row label={tt.company.currency} value={tt.company.currencyValue} />
                <Row label={tt.company.vat} value={tt.company.vatValue} />
                <Row label={tt.company.timezone} value={tt.company.timezoneValue} />
                <Row label={tt.company.week} value={tt.company.weekValue} />
                <Row label={tt.company.units} value={tt.company.unitsValue} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{tt.language.title}</CardTitle>
              <CardDescription>{tt.language.body}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span>
                <span className="text-muted-foreground">{tt.language.current}: </span>
                <span className="font-medium">{tt.language.names[locale]}</span>
              </span>
              {/* Same switch as the sidebar: the URL decides the language. */}
              <Link
                href={`/${other}/settings`}
                lang={other}
                className="inline-flex h-8 items-center rounded-lg border px-2.5 font-medium hover:bg-muted"
              >
                {fill(tt.language.switchTo, { lang: tt.language.names[other] })}
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{tt.sla.title}</CardTitle>
          <CardDescription>{tt.sla.desc}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                  <th>{tt.sla.type}</th>
                  <th>{tt.sla.owner}</th>
                  <th>{tt.sla.severity}</th>
                  <th>{tt.sla.sla}</th>
                  <th>{tt.sla.escalatesTo}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(Object.keys(ALERT_DEFAULTS) as s.AlertType[]).map((type) => {
                  const d = ALERT_DEFAULTS[type];
                  const next = firstEscalation(d.owner);
                  return (
                    <tr key={type} className="[&>td]:px-4 [&>td]:py-2.5">
                      <td className="font-medium">{t.alertType[type]}</td>
                      <td>{t.roles[d.owner]}</td>
                      <td>
                        <StatusBadge tone={severityTone[d.severity]}>{t.severity[d.severity]}</StatusBadge>
                      </td>
                      <td className="tabular-nums">
                        {fill(tt.sla.minutes, { n: n(SLA_MINUTES[d.severity]) })}
                        {!RUNS_24_7[d.severity] && <span className="ms-1 text-xs text-muted-foreground">({tt.sla.officeHours})</span>}
                      </td>
                      <td>{next === "admin" ? t.roles.admin : `${t.roles[next]} ${locale === "ar" ? "←" : "→"} ${t.roles.admin}`}</td>
                    </tr>
                  );
                })}
                <tr className="text-muted-foreground [&>td]:px-4 [&>td]:py-2.5">
                  <td className="font-medium text-foreground">{tt.sla.serviceDue}</td>
                  <td>{t.roles.maintenance}</td>
                  <td colSpan={3}>{tt.sla.serviceDueNote}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tt.branches.title}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-y text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                  <th>{tt.branches.name}</th>
                  <th className="text-end!">{tt.branches.vehicles}</th>
                  <th className="text-end!">{tt.branches.drivers}</th>
                  <th className="text-end!">{tt.branches.users}</th>
                  <th className="text-end!">{tt.branches.workshops}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {branches.map((b) => (
                  <tr key={b.id} className="[&>td]:px-4 [&>td]:py-2.5">
                    <td className="font-medium">{locale === "ar" ? b.nameAr : b.nameEn}</td>
                    <td className="text-end tabular-nums">{n(vehicles.filter((v) => v.branchId === b.id).length)}</td>
                    <td className="text-end tabular-nums">{n(drivers.filter((d) => d.branchId === b.id).length)}</td>
                    <td className="text-end tabular-nums">{n(users.filter((u) => u.branchId === b.id).length)}</td>
                    <td className="text-end tabular-nums">{n(workshops.filter((w) => w.branchId === b.id).length)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{tt.users.title}</CardTitle>
            <CardDescription>{tt.users.note}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-y text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                  <th>{tt.users.name}</th>
                  <th>{tt.users.role}</th>
                  <th>{tt.users.branch}</th>
                  <th>{tt.users.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => (
                  <tr key={u.id} className="[&>td]:px-4 [&>td]:py-2.5">
                    <td className="font-medium">
                      {locale === "ar" ? u.nameAr : u.nameEn}
                      {u.id === user.id && <span className="ms-2 text-xs font-normal text-muted-foreground">({t.incidents.you})</span>}
                    </td>
                    <td>{t.roles[u.role]}</td>
                    <td>{branchName(u.branchId)}</td>
                    <td>
                      <span className="flex items-center gap-2">
                        <StatusBadge tone={u.active ? "ok" : "neutral"}>{u.active ? tt.users.active : tt.users.inactive}</StatusBadge>
                        {canEdit && u.id !== user.id && (
                          <UserActiveToggle userId={u.id} active={u.active} labels={{ activate: tt.users.activate, deactivate: tt.users.deactivate }} />
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{tt.users.matrix}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
                  <th>{tt.users.area}</th>
                  {ROLES.map((r) => (
                    <th key={r}>{t.roles[r]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {MODULES.map((m) => (
                  <tr key={m} className="[&>td]:px-4 [&>td]:py-2">
                    <td className="font-medium whitespace-nowrap">{t.nav[m]}</td>
                    {ROLES.map((r) => {
                      const a = PERMISSIONS[r][m] ?? "none";
                      return (
                        <td key={r}>
                          <StatusBadge tone={ACCESS_TONE[a]}>{tt.users[a]}</StatusBadge>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-xs text-muted-foreground">{tt.users.matrixNote}</p>
        </CardContent>
      </Card>
    </>
  );
}
