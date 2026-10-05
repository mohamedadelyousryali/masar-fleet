import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Fuel, MessageSquare, Route, ShieldCheck, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import {
  StatusBadge,
  incidentTone,
  severityTone,
  tripTone,
  workOrderTone,
} from "@/components/fleet/status-badge";
import { IncidentActions } from "@/components/incidents/incident-actions";
import { describeAlert, describeClose, describeEvent } from "@/components/incidents/describe";
import { getIncident } from "@/db/queries/ops";
import { isActive, limitStartsAt, minutesToResolve } from "@/domain/incident/lifecycle";
import { assignCandidates, canReassign, canTakeIt } from "@/domain/incident/assign";
import { AssignIncident } from "@/components/incidents/assign-incident";
import { renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { formatAgo, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

export default async function IncidentPage({ params }: PageProps<"/[lang]/incidents/[id]">) {
  const gate = await pageAccess("incidents", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, user, inc] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), getIncident(id)]);
  if (!inc) notFound();
  const { incident: i, vehicle: v } = inc;
  const ti = t.incidents;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const actorName = (e: { actorUserId: string | null; actorDriverId: string | null }) => {
    const u = inc.users.find((x) => x.id === e.actorUserId);
    if (u) return name(u);
    const d = inc.drivers.find((x) => x.id === e.actorDriverId);
    return d ? `${t.events.driver} ${name(d)}` : t.events.system;
  };
  const active = isActive(i.status);
  const assignee = inc.users.find((u) => u.id === i.assigneeUserId);
  const needsTrips = inc.trips.filter((tr) => tr.needsReassignment && tr.status === "planned");
  const isFuel = inc.alerts.some((a) => a.type === "fuel_anomaly");
  const mechanical = inc.investigation?.verdict === "mechanical";
  const canCreateWo =
    active && inc.workOrders.length === 0 && (mechanical || inc.alerts.some((a) => a.type === "fault_code" || a.type === "driver_issue"));
  // WASL incidents link straight to the fix (the compliance WASL list).
  const isCompliance = inc.alerts.some((a) => a.type === "wasl_not_transmitting");
  const mttr = minutesToResolve(i.openedAt, i.closedAt);
  // The time limit restarts at each assignment; the incident's age doesn't.
  const slaLeft = Math.round((limitStartsAt(i).getTime() + i.slaMinutes * 60_000 - requestNow()) / 60_000);
  // Flow 4: who may assign, and to whom (own team first, never Finance).
  const me = user ? { id: user.id, role: user.role } : null;
  const assignGroups = assignCandidates(inc.users, i.ownerRole, locale).map((g) => ({
    role: g.role,
    label: g.role === i.ownerRole ? fill(ti.assign.ownTeam, { role: t.roles[g.role] }) : t.roles[g.role],
    people: g.people.map((p) => ({ id: p.id, name: name(p) })),
  }));
  const person = (id: string) => {
    const u = inc.users.find((x) => x.id === id);
    return u ? name(u) : undefined;
  };

  return (
    <>
      <Link href={`/${locale}/incidents`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {ti.back}
      </Link>

      <header className="mb-6 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">
            <span dir="ltr">INC-{i.number}</span>
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{t.alertType[i.primaryType]}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <StatusBadge tone={severityTone[i.severity]}>{t.severity[i.severity]}</StatusBadge>
            <StatusBadge tone={incidentTone(i)}>{i.status === "open" && i.escalationLevel > 0 ? t.incidents.escalated : t.incidentStatus[i.status]}</StatusBadge>
            <span className="text-muted-foreground">
              {fill(ti.ownedBy, { role: t.roles[i.ownerRole] })}
              {i.ownerRole === user?.role && ` ${ti.you}`} · {formatAgo(i.openedAt, locale)}
            </span>
            {assignee ? (
              <span className="text-muted-foreground" data-testid="assignee">
                · {ti.assignee}: <span className="text-foreground">{name(assignee)}</span>
                {assignee.id === user?.id && ` ${ti.you}`}
              </span>
            ) : (
              active && (
                <span className="text-muted-foreground" data-testid="assignee">
                  · {ti.assignee}: {ti.assign.nobody}
                </span>
              )
            )}
          </div>
          {i.status === "closed" && <p className="mt-2 text-sm text-muted-foreground">{describeClose(i, t)}</p>}
        </div>
        <Link href={`/${locale}/vehicles/${v.id}`} className="flex items-center gap-3 rounded-xl border bg-card p-3">
          <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
          <span className="text-sm">
            <span className="block font-medium">
              {v.make} {v.model}
            </span>
            {inc.driver && <span className="text-muted-foreground">{name(inc.driver)}</span>}
          </span>
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{ti.facts}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {inc.alerts.map((a) => (
                <div key={a.id} className="flex gap-3 rounded-lg bg-muted/50 p-3">
                  <StatusBadge tone={severityTone[a.severity]} className="self-start">
                    {t.alertType[a.type]}
                  </StatusBadge>
                  <div className="min-w-0 flex-1 text-sm">
                    {describeAlert(a, t, locale).map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    <p className="mt-1 text-xs text-muted-foreground">{formatTime(a.firedAt, locale)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{ti.timeline}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative border-s ps-5">
                {inc.events.map((e) => (
                  <li key={e.id} className="mb-4 last:mb-0">
                    <span
                      className={cn(
                        "absolute -start-1.5 mt-1.5 size-3 rounded-full border-2 border-background",
                        e.kind === "opened" ? "bg-status-warn" : e.kind === "closed" || (e.kind === "status" && e.data.to === "resolved") ? "bg-status-ok" : "bg-primary"
                      )}
                    />
                    <p className="text-sm">{describeEvent(e, actorName(e), t, locale, person)}</p>
                    <time className="text-xs text-muted-foreground">{formatTime(e.at, locale)}</time>
                  </li>
                ))}
              </ol>
              {mttr !== null && <p className="mt-4 text-sm font-medium text-status-ok">{fill(ti.mttr, { min: n(mttr) })}</p>}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{ti.actions}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {active && (
                <p className={cn("text-xs", slaLeft < 0 ? "text-status-danger" : "text-muted-foreground")}>
                  {slaLeft < 0 ? ti.slaBreached : fill(i.status === "open" ? ti.sla : ti.slaAssigned, { min: n(Math.max(slaLeft, 0)) })}
                </p>
              )}
              {active && me && gate.canAct && (
                <AssignIncident
                  id={i.id}
                  meId={me.id}
                  assigneeUserId={i.assigneeUserId}
                  canTake={canTakeIt(me, i)}
                  canReassign={canReassign(me, i)}
                  groups={assignGroups}
                  locale={locale}
                  labels={{ ...ti.assign, fresh: fill(ti.assign.fresh, { min: n(i.slaMinutes) }) }}
                />
              )}
              {user && i.ownerRole !== user.role && active && (
                <p className="rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">{fill(ti.notOwner, { role: t.roles[i.ownerRole] })}</p>
              )}

              {/* Shortcuts into the other modules: this is where "closing the loop" happens. */}
              {active && (
                <div className="flex flex-col gap-2">
                  {isFuel && (
                    <Shortcut href={`/${locale}/fuel/${i.id}`} icon={Fuel} label={ti.openInvestigation} primary={!inc.investigation?.verdict} />
                  )}
                  {canCreateWo && (
                    <Shortcut
                      href={`/${locale}/maintenance/new?vehicle=${v.id}&incident=${i.id}`}
                      icon={Wrench}
                      label={ti.createWorkOrder}
                      primary={mechanical}
                    />
                  )}
                  {isCompliance && (
                    <Shortcut
                      href={`/${locale}/compliance`}
                      icon={ShieldCheck}
                      label={t.compliance.fixIt}
                      primary
                    />
                  )}
                  {needsTrips.length > 0 && (
                    <Shortcut href={`/${locale}/dispatch`} icon={Route} label={`${ti.goDispatch} (${n(needsTrips.length)})`} primary />
                  )}
                  {inc.driver && <Shortcut href={`/${locale}/messages/${inc.driver.id}`} icon={MessageSquare} label={ti.messageDriver} />}
                </div>
              )}

              <IncidentActions
                id={i.id}
                status={i.status}
                labels={{
                  resolve: ti.resolve,
                  dismiss: ti.dismiss,
                  reasonLabel: ti.reasonLabel,
                  closeReasons: ti.closeReasons,
                  resolutionPlaceholder: ti.resolutionPlaceholder,
                  dismissPlaceholder: ti.dismissPlaceholder,
                  note: ti.note,
                  notePlaceholder: ti.notePlaceholder,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{ti.linked}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-sm">
              {inc.investigation?.verdict && (
                <Link href={`/${locale}/fuel/${i.id}`} className="flex items-center justify-between gap-2 hover:underline">
                  <span>{t.fuel.investigation}</span>
                  <StatusBadge tone={inc.investigation.verdict === "fraud" ? "danger" : "info"}>{t.verdict[inc.investigation.verdict]}</StatusBadge>
                </Link>
              )}
              {inc.workOrders.length > 0 && (
                <Section title={ti.workOrders}>
                  {inc.workOrders.map((w) => (
                    <Link key={w.id} href={`/${locale}/maintenance/${w.id}`} className="flex items-center justify-between gap-2 hover:underline">
                      <span dir="ltr">WO-{w.number}</span>
                      <StatusBadge tone={workOrderTone[w.status]}>{t.woStatus[w.status]}</StatusBadge>
                    </Link>
                  ))}
                </Section>
              )}
              {inc.trips.length > 0 && (
                <Section title={ti.trips}>
                  {inc.trips.map((tr) => (
                    <div key={tr.id} className="flex items-center justify-between gap-2">
                      <span>
                        <span dir="ltr">TR-{tr.number}</span> · {locale === "ar" ? tr.customerAr : tr.customerEn}
                      </span>
                      <StatusBadge tone={tripTone[tr.status]}>{t.tripStatus[tr.status]}</StatusBadge>
                    </div>
                  ))}
                </Section>
              )}
              {inc.messages.length > 0 && (
                <Section title={ti.messages}>
                  {inc.messages.map((m) => {
                    const driver = inc.drivers.find((d) => d.id === m.driverId);
                    return (
                      <div key={m.id}>
                        <p>{m.templateKey ? renderTemplate(m.templateKey as TemplateKey, locale, m.params) : m.body}</p>
                        <p className="text-xs text-muted-foreground">
                          {driver && name(driver)} ·{" "}
                          {m.requiresAck ? (m.acknowledgedAt ? `✓ ${t.messages.acked}` : t.messages.awaitingAck) : formatTime(m.createdAt, locale)}
                        </p>
                      </div>
                    );
                  })}
                </Section>
              )}
              {!inc.investigation?.verdict && !inc.workOrders.length && !inc.trips.length && !inc.messages.length && (
                <p className="text-muted-foreground">{ti.noLinked}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Shortcut({
  href,
  icon: Icon,
  label,
  primary,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
        primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border hover:bg-muted"
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}
