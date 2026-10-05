import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Clock, ExternalLink, MapPin, Phone, Route, ShieldCheck, Siren } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import {
  StatusBadge,
  incidentTone,
  severityTone,
  tripTone,
  workOrderTone,
} from "@/components/fleet/status-badge";
import { IncidentActions, type HandleProps } from "@/components/incidents/incident-actions";
import { describeAlert, describeClose, describeEvent, describeTimeLeft, describeWhy } from "@/components/incidents/describe";
import { getIncident, nextStepInput } from "@/db/queries/ops";
import { getEmergencyInfo } from "@/db/queries/emergencies";
import { isEmergency, mapLink, notifiedRoles } from "@/domain/incident/sos";
import { isActive, minutesToResolve } from "@/domain/incident/lifecycle";
import { canClose } from "@/domain/incident/authority";
import { HAND_OFF_MODULE, availableHandOffs, suggestNextStep } from "@/domain/incident/next-step";
import { timeLeft } from "@/domain/incident/time-left";
import { canAct } from "@/lib/auth/permissions";
import { LEVEL_ROLE } from "@/domain/incident/escalation";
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
  const userName = (id: string) => {
    const u = inc.users.find((x) => x.id === id);
    return u ? name(u) : "";
  };
  const needsTrips = inc.trips.filter((tr) => tr.needsReassignment && tr.status === "planned");
  // WASL incidents link straight to the fix (the compliance WASL list).
  const isCompliance = inc.alerts.some((a) => a.type === "wasl_not_transmitting");
  const mttr = minutesToResolve(i.openedAt, i.closedAt);
  const tl = timeLeft(i, new Date(requestNow()));

  // Flow 2: who may take / close it (authority.ts), and the next step the
  // system suggests (next-step.ts). The server checks all of it again.
  const me = gate.canAct ? gate.user : null;
  // Flow 4: who may take or assign it (assign.ts), and to whom (own team
  // first, never Finance).
  const mayTake = !!me && canTakeIt(me, i);
  const mayReassign = !!me && canReassign(me, i);
  const mayClose = !!me && canClose(me, i, assignee?.role ?? null);
  const input = nextStepInput(inc);
  const handOffs = me ? availableHandOffs(input).filter((target) => canAct(me.role, HAND_OFF_MODULE[target])) : [];
  const step = active ? suggestNextStep(input) : { kind: "none" as const };
  const nn = ti.nextStep;
  const suggestion: HandleProps["suggestion"] =
    step.kind === "hand_off"
      ? {
          kind: "hand_off",
          target: step.target,
          why: describeWhy(step.why, t, locale),
          action: nn.action[step.target],
          editHref: step.target === "work_order" ? `/${locale}/maintenance/new?vehicle=${v.id}&incident=${i.id}` : null,
          confirmable: mayClose && handOffs.includes(step.target),
        }
      : step.kind === "contact_driver"
        ? { kind: "contact_driver", why: describeWhy(step.why, t, locale), action: nn.action.contact_driver, confirmable: mayClose }
        : null;
  const closeBlocked =
    !active || mayClose || !me
      ? null
      : mayTake && !assignee
        ? ti.takeFirst
        : assignee
          ? fill(ti.onlyAssignee, { name: name(assignee) })
          : fill(ti.onlyTeam, { role: t.roles[i.ownerRole] });
  // Where a hand-off went: the closed incident links to it.
  const handedTo =
    i.closeKind === "hand_off"
      ? [
          ...inc.workOrders.map((w) => ({ href: `/${locale}/maintenance/${w.id}`, label: `${ti.targets.work_order} WO-${w.number}` })),
          ...(inc.investigation ? [{ href: `/${locale}/fuel/${i.id}`, label: ti.targets.fuel_check }] : []),
          ...(inc.trips.length && !inc.workOrders.length && !inc.investigation ? [{ href: `/${locale}/shipments?f=needs&why=vehicle_down`, label: ti.targets.trip_cover }] : []),
        ]
      : [];
  // Escalated: who it climbed to on the ladder (they see it under "Mine" too).
  const escalatedTo = active && i.escalationLevel > 0 ? LEVEL_ROLE[Math.min(i.escalationLevel, 2)] : null;
  const assignGroups = assignCandidates(inc.users, i.ownerRole, locale).map((g) => ({
    role: g.role,
    label: g.role === i.ownerRole ? fill(ti.assign.ownTeam, { role: t.roles[g.role] }) : t.roles[g.role],
    people: g.people.map((p) => ({ id: p.id, name: name(p) })),
  }));
  // SOS / hard impact (Flow 5): call the driver first, the location to read to 911 if they don't answer.
  const emergency = active && (isEmergency(i.primaryType) || inc.alerts.some((a) => isEmergency(a.type)));
  const sos = emergency ? await getEmergencyInfo(v.id, inc.alerts, requestNow()) : null;
  const te = ti.emergency;
  const teams = notifiedRoles(i);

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
            {escalatedTo && <StatusBadge tone="danger">{fill(ti.escalatedTo, { role: t.roles[escalatedTo] })}</StatusBadge>}
            <span className="text-muted-foreground">
              {fill(ti.ownedBy, { role: teams.map((r) => t.roles[r]).join(" + ") })}
              {user && teams.includes(user.role) && ` ${ti.you}`} · {formatAgo(i.openedAt, locale)}
            </span>
            <span className="text-muted-foreground" data-testid="assignee">
              · {ti.assignee}: <span className="text-foreground">{assignee ? name(assignee) : ti.nobody}</span>
              {assignee && assignee.id === user?.id && ` ${ti.you}`}
            </span>
            {tl && (
              <span className={cn("inline-flex items-center gap-1", tl.breached ? "text-status-danger" : "text-muted-foreground")}>
                · <Clock className="size-3.5" />
                {describeTimeLeft(tl, t, locale)}
              </span>
            )}
          </div>
          {i.status === "closed" && (
            <p className="mt-2 text-sm text-muted-foreground" data-testid="close-outcome">
              {describeClose(i, t)}
              {handedTo.map((h) => (
                <span key={h.href}>
                  {" · "}
                  {ti.handedOffTo}{" "}
                  <Link href={h.href} className="font-medium text-foreground underline-offset-2 hover:underline">
                    {h.label}
                  </Link>
                </span>
              ))}
            </p>
          )}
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

      {sos && (
        <section aria-labelledby="sos-title" className="mb-6 rounded-xl border-2 border-status-danger bg-status-danger/5 p-4 sm:p-5">
          <h2 id="sos-title" className="flex flex-wrap items-center gap-2 text-lg font-semibold text-status-danger">
            <Siren className="size-5" />
            {te.title}
            {sos.answer && sos.answer !== "ok" && <span className="font-normal text-foreground">· {te.answer[sos.answer]}</span>}
          </h2>
          {sos.channel === "sms" && <p className="mt-1 text-sm text-muted-foreground">{te.viaSms}</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              {inc.driver ? (
                <a
                  href={`tel:${inc.driver.phone}`}
                  className="flex min-h-14 flex-wrap items-center justify-center gap-x-2 rounded-xl bg-status-danger px-4 py-2 text-lg font-semibold text-white hover:bg-status-danger/90"
                >
                  <Phone className="size-5" />
                  {te.callDriver}
                  <span className="font-normal opacity-90" dir="ltr">
                    {inc.driver.phone}
                  </span>
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">{te.noDriver}</p>
              )}
              <ol className="list-decimal ps-5 text-sm">
                <li>{te.step1}</li>
                <li>{te.step2}</li>
              </ol>
              <p className="text-xs text-muted-foreground">{te.never911}</p>
            </div>
            {sos.live && (
              <div className="rounded-lg border bg-card p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <MapPin className="size-3.5" />
                  {te.liveLocation}
                </p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums" dir="ltr">
                  {sos.live.lat.toFixed(5)}, {sos.live.lng.toFixed(5)}
                </p>
                {sos.live.near && (
                  <p className="text-sm">{fill(te.near, { km: n(+sos.live.near.km.toFixed(1)), place: name(sos.live.near.place) })}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {sos.live.lastUpdate && <span>{fill(te.updated, { ago: formatAgo(new Date(sos.live.lastUpdate), locale) })}</span>}
                  <a href={mapLink(sos.live.lat, sos.live.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                    {te.openMap}
                    <ExternalLink className="size-3" />
                  </a>
                </div>
                {sos.phone && (
                  <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                    {fill(te.phoneGps, { lat: sos.phone.lat.toFixed(5), lng: sos.phone.lng.toFixed(5) })}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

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
                    <p className="text-sm">{describeEvent(e, actorName(e), t, locale, userName)}</p>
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
              {tl && (
                <p className={cn("flex items-center gap-1.5 text-xs", tl.breached ? "text-status-danger" : "text-muted-foreground")} data-testid="time-left">
                  <Clock className="size-3.5" />
                  {ti.timeLimit}: {describeTimeLeft(tl, t, locale)}
                </p>
              )}
              {active && me && (
                <AssignIncident
                  id={i.id}
                  meId={me.id}
                  assigneeUserId={i.assigneeUserId}
                  canTake={mayTake}
                  canReassign={mayReassign}
                  groups={assignGroups}
                  locale={locale}
                  labels={{ ...ti.assign, fresh: fill(ti.assign.fresh, { min: n(i.slaMinutes) }) }}
                />
              )}

              <IncidentActions
                id={i.id}
                active={active}
                canClose={mayClose}
                closeBlocked={closeBlocked}
                suggestion={suggestion}
                handOffs={handOffs}
                driver={
                  inc.driver
                    ? {
                        call: fill(ti.need.callDriver, { name: name(inc.driver) }),
                        phone: inc.driver.phone,
                        messageHref: `/${locale}/messages/${inc.driver.id}`,
                        message: ti.messageDriver,
                      }
                    : null
                }
                labels={{
                  suggestedTitle: nn.title,
                  confirm: nn.confirm,
                  editFirst: nn.editFirst,
                  needTitle: ti.need.title,
                  nothing: ti.need.nothing,
                  quickFix: ti.need.quickFix,
                  handOff: ti.need.handOff,
                  quickFixHint: ti.need.quickFixHint,
                  handOffHint: ti.need.handOffHint,
                  noHandOff: ti.need.noHandOff,
                  close: ti.need.close,
                  reasonLabel: ti.reasonLabel,
                  closeReasons: ti.closeReasons,
                  quickFixPlaceholder: ti.need.quickFixPlaceholder,
                  nothingPlaceholder: ti.need.nothingPlaceholder,
                  targets: ti.targets,
                  note: ti.note,
                  notePlaceholder: ti.notePlaceholder,
                  // Najm (accident report): its number goes in the closing note.
                  ...(isEmergency(i.primaryType) ? { najm: te.najm, najmPlaceholder: te.najmPlaceholder } : {}),
                }}
              />

              {/* Where the work continues outside this page. */}
              {active && (isCompliance || needsTrips.length > 0) && (
                <div className="flex flex-col gap-2 border-t pt-3">
                  {isCompliance && <Shortcut href={`/${locale}/compliance`} icon={ShieldCheck} label={t.compliance.fixIt} />}
                  {needsTrips.length > 0 && (
                    <Shortcut href={`/${locale}/shipments?f=needs&why=vehicle_down`} icon={Route} label={`${ti.goDispatch} (${n(needsTrips.length)})`} />
                  )}
                </div>
              )}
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
                      <Link href={`/${locale}/shipments/${tr.id}`} className="hover:underline">
                        <span dir="ltr">SH-{tr.number}</span> · {locale === "ar" ? tr.customerAr : tr.customerEn}
                      </Link>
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
