import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Fuel, MapPin, MessageSquare, Phone, Route, ShieldCheck, Siren, Wrench } from "lucide-react";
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
import { getEmergencyInfo } from "@/db/queries/emergencies";
import { isEmergency, mapLink, notifiedRoles } from "@/domain/incident/sos";
import { isActive, minutesToResolve } from "@/domain/incident/lifecycle";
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
  const slaLeft = Math.round((i.openedAt.getTime() + i.slaMinutes * 60_000 - requestNow()) / 60_000);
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
            <span className="text-muted-foreground">
              {fill(ti.ownedBy, { role: teams.map((r) => t.roles[r]).join(" + ") })}
              {user && teams.includes(user.role) && ` ${ti.you}`} · {formatAgo(i.openedAt, locale)}
            </span>
            {assignee && (
              <span className="text-muted-foreground">
                · {ti.assignee}: <span className="text-foreground">{name(assignee)}</span>
                {assignee.id === user?.id && ` ${ti.you}`}
              </span>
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
                    <p className="text-sm">{describeEvent(e, actorName(e), t, locale)}</p>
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
              {active && i.status === "open" && (
                <p className={cn("text-xs", slaLeft < 0 ? "text-status-danger" : "text-muted-foreground")}>
                  {slaLeft < 0 ? ti.slaBreached : fill(ti.sla, { min: n(Math.max(slaLeft, 0)) })}
                </p>
              )}
              {user && !teams.includes(user.role) && active && (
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
                  acknowledge: ti.acknowledge,
                  resolve: ti.resolve,
                  dismiss: ti.dismiss,
                  reasonLabel: ti.reasonLabel,
                  closeReasons: ti.closeReasons,
                  resolutionPlaceholder: ti.resolutionPlaceholder,
                  dismissPlaceholder: ti.dismissPlaceholder,
                  note: ti.note,
                  notePlaceholder: ti.notePlaceholder,
                  // Najm (accident report): its number goes in the closing note.
                  ...(isEmergency(i.primaryType) ? { najm: te.najm, najmPlaceholder: te.najmPlaceholder } : {}),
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
