import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, incidentTone, severityTone } from "@/components/fleet/status-badge";
import { listIncidents } from "@/db/queries/ops";
import { describeTimeLeft } from "@/components/incidents/describe";
import { timeLeft } from "@/domain/incident/time-left";
import { LEVEL_ROLE } from "@/domain/incident/escalation";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { formatAgo, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const VIEWS = ["active", "mine", "all"] as const;

export default async function IncidentsPage({ searchParams }: PageProps<"/[lang]/incidents">) {
  const gate = await pageAccess("incidents", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const view = VIEWS.includes(sp.view as (typeof VIEWS)[number]) ? (sp.view as (typeof VIEWS)[number]) : "active";
  const [t, locale, user, rows] = await Promise.all([
    getDictionary(),
    getLocale(),
    getCurrentUser(),
    listIncidents(view === "all" ? "all" : "active"),
  ]);
  const ti = t.incidents;
  // "Mine" = assigned to me: the one named person on it. An incident that
  // climbed the escalation ladder is also on the plate of the Ops Manager /
  // Admin it was escalated to (Flow 3), for their branch or company-wide.
  const escalatedToMe = (r: (typeof rows)[number]) =>
    !!user &&
    r.incident.escalationLevel > 0 &&
    LEVEL_ROLE[Math.min(r.incident.escalationLevel, 2)] === user.role &&
    (!user.branchId || user.branchId === r.vehicle.branchId);
  const mine = rows.filter((r) => !!user && (r.incident.assigneeUserId === user.id || escalatedToMe(r)));
  const visible = view === "mine" ? mine : rows;
  const now = requestNow();
  const nowDate = new Date(now);

  return (
    <>
      <PageHeader title={ti.title} />
      <div className="mb-4 flex gap-1 border-b">
        {VIEWS.map((v) => (
          <Link prefetch={false}
            key={v}
            href={`?view=${v}`}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm",
              v === view ? "border-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {ti[v]}
            {v !== "all" && (
              <span className="ms-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
                {formatNumber(v === "mine" ? mine.length : rows.length, locale)}
              </span>
            )}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed py-16 text-center">
          <CheckCircle2 className="size-6 text-success" />
          <p className="mt-3 text-sm text-muted-foreground">{ti.empty}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                <th>{ti.number}</th>
                <th>{ti.type}</th>
                <th>{ti.vehicle}</th>
                <th>{ti.owner}</th>
                <th>{ti.assignee}</th>
                <th>{ti.opened}</th>
                <th>{ti.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {visible.map(({ incident: i, vehicle: v, assignee, alertCount }) => {
                // Time limit with office hours (low / medium wait for the morning).
                const tl = timeLeft(i, nowDate);
                return (
                  <tr key={i.id} className="hover:bg-muted/50 [&>td]:px-4 [&>td]:py-3">
                    <td>
                      <Link prefetch={false} href={`/${locale}/incidents/${i.id}`} className="font-medium hover:underline" dir="ltr">
                        INC-{i.number}
                      </Link>
                      <div className="mt-1">
                        <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
                      </div>
                    </td>
                    <td>
                      <Link prefetch={false} href={`/${locale}/incidents/${i.id}`} className="hover:underline">
                        {t.alertType[i.primaryType]}
                      </Link>
                      {alertCount > 1 && (
                        <div className="text-xs text-muted-foreground">{fill(ti.alerts, { count: formatNumber(alertCount, locale) })}</div>
                      )}
                    </td>
                    <td>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    </td>
                    <td className="whitespace-nowrap">
                      {t.roles[i.ownerRole]}
                      {i.ownerRole === user?.role && <span className="ms-1 text-xs text-muted-foreground">{ti.you}</span>}
                    </td>
                    <td className="whitespace-nowrap">
                      {assignee ? (
                        <>
                          {locale === "ar" ? assignee.nameAr : assignee.nameEn}
                          {assignee.id === user?.id && <span className="ms-1 text-xs text-muted-foreground">{ti.you}</span>}
                        </>
                      ) : (
                        <span className="text-muted-foreground">{ti.nobody}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground">{formatAgo(i.openedAt, locale, now)}</td>
                    <td>
                      <StatusBadge tone={incidentTone(i)}>{i.status === "open" && i.escalationLevel > 0 ? t.incidents.escalated : t.incidentStatus[i.status]}</StatusBadge>
                      {tl && (
                        <div className={cn("mt-1 text-xs whitespace-nowrap", tl.breached ? "text-danger" : "text-muted-foreground")}>
                          {tl.breached ? ti.slaBreached : describeTimeLeft(tl, t, locale)}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
