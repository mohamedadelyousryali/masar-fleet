import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { PageHeader } from "@/components/organisms/page-header";
import { PlateNumber } from "@/components/atoms/plate-number";
import { StatusBadge, incidentTone, severityTone } from "@/components/atoms/status-badge";
import { listIncidents } from "@/db/queries/ops";
import { describeTimeLeft } from "@/components/incidents/describe";
import { timeLeft } from "@/domain/incident/time-left";
import { LEVEL_ROLE } from "@/domain/incident/escalation";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { formatAgo, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/molecules/no-access";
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
              "-mb-px border-b-medium px-3 py-2 text-body",
              v === view ? "border-brand font-medium" : "border-transparent text-tertiary hover:text-default"
            )}
          >
            {ti[v]}
            {v !== "all" && (
              <span className="ms-1.5 rounded-full bg-neutral-subtle px-1.5 text-caption tabular-nums">
                {formatNumber(v === "mine" ? mine.length : rows.length, locale)}
              </span>
            )}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed py-16 text-center">
          <CircleCheck className="icon-size-xl icon-success" />
          <p className="mt-3 text-body text-tertiary">{ti.empty}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong">
                <th>{ti.number}</th>
                <th>{ti.type}</th>
                <th>{ti.vehicle}</th>
                <th>{ti.owner}</th>
                <th>{ti.assignee}</th>
                <th>{ti.opened}</th>
                <th>{ti.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {visible.map(({ incident: i, vehicle: v, assignee, alertCount }) => {
                // Time limit with office hours (low / medium wait for the morning).
                const tl = timeLeft(i, nowDate);
                return (
                  <tr key={i.id} className="hover:bg-neutral-subtle/50 [&>td]:px-4 [&>td]:py-3">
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
                        <div className="text-caption text-tertiary">{fill(ti.alerts, { count: formatNumber(alertCount, locale) })}</div>
                      )}
                    </td>
                    <td>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    </td>
                    <td className="whitespace-nowrap">
                      {t.roles[i.ownerRole]}
                      {i.ownerRole === user?.role && <span className="ms-1 text-caption text-tertiary">{ti.you}</span>}
                    </td>
                    <td className="whitespace-nowrap">
                      {assignee ? (
                        <>
                          {locale === "ar" ? assignee.nameAr : assignee.nameEn}
                          {assignee.id === user?.id && <span className="ms-1 text-caption text-tertiary">{ti.you}</span>}
                        </>
                      ) : (
                        <span className="text-tertiary">{ti.nobody}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-tertiary">{formatAgo(i.openedAt, locale, now)}</td>
                    <td>
                      <StatusBadge tone={incidentTone(i)}>{i.status === "open" && i.escalationLevel > 0 ? t.incidents.escalated : t.incidentStatus[i.status]}</StatusBadge>
                      {tl && (
                        <div className={cn("mt-1 text-caption whitespace-nowrap", tl.breached ? "text-danger" : "text-tertiary")}>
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
