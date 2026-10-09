import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoAccess } from "@/components/fleet/no-access";
import { StatusBadge, severityTone } from "@/components/fleet/status-badge";
import { ThresholdsForm } from "@/components/settings/thresholds-form";
import type { AlertType, IssueCategory, Severity } from "@/db/schema";
import { ALERT_DEFAULTS, ALSO_NOTIFY, DRIVER_REPORT_ROUTES, ESCALATION_LADDER, RUNS_24_7, SLA_MINUTES, slaMinutesFor } from "@/domain/incident/routing";
import { firstEscalation } from "@/domain/incident/escalation";
import { OFFICE_HOURS } from "@/domain/time/office-hours";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { pageAccess } from "@/lib/auth/guard";
import { getThresholds } from "@/server/settings";

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export default async function AlertRulesPage() {
  const locale = await getLocale();
  const gate = await pageAccess("workspace", locale);
  if (!gate) return <NoAccess />;
  const [t, thresholds] = await Promise.all([getDictionary(), getThresholds()]);
  const ta = t.settings.alertRules;
  const how = ta.how;
  const n = (x: number) => formatNumber(x, locale);
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;
  // Everything below comes from the constants the engine runs on, never from copy.
  const days = OFFICE_HOURS.days;
  const dayNames = fill(t.settings.dayRange, { from: t.settings.weekdays[days[0]], to: t.settings.weekdays[days[days.length - 1]] });
  const severities = Object.keys(SLA_MINUTES) as Severity[];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t.settings.nav.alertRules}</CardTitle>
          <CardDescription>{ta.desc}</CardDescription>
        </CardHeader>
        <CardContent>
          <ThresholdsForm
            initial={thresholds}
            locale={locale}
            labels={{ ...ta, save: t.settings.save, saving: t.settings.saving, cancel: t.settings.cancel }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{how.title}</CardTitle>
          <CardDescription>{how.desc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                  <th>{how.type}</th>
                  <th>{how.goesTo}</th>
                  <th>{how.alsoTold}</th>
                  <th>{how.severity}</th>
                  <th>{how.limit}</th>
                  <th>{how.escalatesTo}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {(Object.keys(ALERT_DEFAULTS) as AlertType[]).map((type) => {
                  const d = ALERT_DEFAULTS[type];
                  // The first step up the ladder when nobody acts in time.
                  const next = firstEscalation(d.owner);
                  return (
                    <tr key={type} className="[&>td]:px-4 [&>td]:py-3">
                      <td className="font-medium">
                        {t.alertType[type]}
                        {/* Driver reports: the team depends on the category picked in the app. */}
                        {type === "driver_issue" && (
                          <ul className="mt-1 space-y-0.5 text-xs font-normal text-muted-foreground">
                            {(Object.keys(DRIVER_REPORT_ROUTES) as IssueCategory[]).map((c) => (
                              <li key={c}>
                                {t.issueCategory[c]}: {t.roles[DRIVER_REPORT_ROUTES[c].owner]} · {t.severity[DRIVER_REPORT_ROUTES[c].severity]}
                              </li>
                            ))}
                          </ul>
                        )}
                        {(type === "fault_code" || type === "tracker_offline" || type === "wasl_not_transmitting") && (
                          <p className="mt-1 text-xs font-normal text-muted-foreground">{how.raised[type]}</p>
                        )}
                      </td>
                      <td>{t.roles[d.owner]}</td>
                      <td>{ALSO_NOTIFY[type]?.map((r) => t.roles[r]).join(", ") ?? "—"}</td>
                      <td>
                        <StatusBadge tone={severityTone[d.severity]}>{t.severity[d.severity]}</StatusBadge>
                      </td>
                      <td className="tabular-nums">{fill(how.minutes, { n: n(slaMinutesFor(type, d.severity)) })}</td>
                      <td>{next ? t.roles[next] : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <dl className="grid gap-4 px-4 pb-1 text-sm sm:grid-cols-3">
            <div>
              <dt className="font-medium">{how.ladder}</dt>
              <dd className="mt-1 text-muted-foreground">{how.ladderBody}</dd>
              <dd className="mt-1.5 flex flex-wrap items-center gap-1">
                {ESCALATION_LADDER.map((step, i) => (
                  <span key={step} className="flex items-center gap-1">
                    {i > 0 && <Arrow className="size-3.5 text-muted-foreground" />}
                    <StatusBadge tone="neutral">{step === "assignee" ? how.assignee : t.roles[step]}</StatusBadge>
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="font-medium">{how.limits}</dt>
              <dd className="mt-1">
                <ul className="space-y-0.5">
                  {severities.map((sev) => (
                    <li key={sev} className="flex flex-wrap gap-x-1.5">
                      <span>{t.severity[sev]}</span>
                      <span className="tabular-nums">{fill(how.minutes, { n: n(SLA_MINUTES[sev]) })}</span>
                      <span className="text-muted-foreground">· {RUNS_24_7[sev] ? how.always : how.officeOnly}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="font-medium">{how.officeHours}</dt>
              <dd className="mt-1 text-muted-foreground">
                {fill(how.officeHoursValue, {
                  days: dayNames,
                  from: hhmm(OFFICE_HOURS.startMin),
                  to: hhmm(OFFICE_HOURS.endMin),
                  tz: OFFICE_HOURS.timeZone,
                })}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
