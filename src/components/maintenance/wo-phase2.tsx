// Phase 2 of a work order, shared by the WO page and the board panel: the
// workshop's quote and Finance's answer, the ready-by date, and Najm details
// for accidents (docs/ux/maintenance.md).
import { StatusBadge, type Tone } from "@/components/fleet/status-badge";
import { ApprovalButtons, EtaForm, InsuranceForm, QuoteForm } from "@/components/maintenance/wo-extras";
import type { getWorkOrder } from "@/db/queries/ops";
import type { QuoteApproval } from "@/db/schema";
import { isLate, quoteLevel } from "@/domain/maintenance/work-order";
import { fill } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";

type WorkOrder = NonNullable<Awaited<ReturnType<typeof getWorkOrder>>>;
type Limits = { approvalSar: number; financeApprovalSar: number };
type Props = { wo: WorkOrder; canAct: boolean; canApprove: boolean; limits: Limits; mt: MaintenanceDictionary; locale: Locale; now: number };

const approvalTone = { pending: "warn", approved: "ok", rejected: "danger" } as const satisfies Record<QuoteApproval, Tone>;
// The quote is set at check-in (or ahead of it), and again after a refused overrun.
const PLANNING = ["assigned", "in_progress"];
// Riyadh is UTC+3 all year: the stored 17:00 local time back to its day.
const day = (d: Date | null) => (d ? new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10) : "");

export function ApprovalBadge({ approval, mt }: { approval: QuoteApproval | null; mt: MaintenanceDictionary }) {
  if (!approval) return null;
  return <StatusBadge tone={approvalTone[approval]}>{mt.phase2.approval[approval]}</StatusBadge>;
}

export function LateBadge({ mt }: { mt: MaintenanceDictionary }) {
  return <StatusBadge tone="danger">{mt.phase2.late}</StatusBadge>;
}

/** Quote, approval and ETA forms. Finance only views maintenance, so the
 *  approve buttons sit outside the canAct check. */
export function WoPlanning({ wo, canAct, canApprove, limits, mt, locale }: Props) {
  // A refused overrun (repairing) or an older one (completed): a new quote.
  const planning = PLANNING.includes(wo.status) || (["repairing", "waiting_parts", "completed"].includes(wo.status) && wo.approval === "rejected");
  const deciding = wo.approval === "pending" && canApprove;
  if (!deciding && !(canAct && planning)) return null;
  return (
    <div className="space-y-4" data-testid="wo-planning">
      {deciding && (
        <div className="space-y-2 rounded-lg bg-warning-solid/10 p-3" data-testid="wo-approval">
          <p className="text-body-strong">{mt.phase2.levels[quoteLevel(wo, limits)]}</p>
          <p className="text-caption text-tertiary">
            {mt.phase2.total}: {formatNumber((wo.quotePartsSar ?? 0) + (wo.quoteLaborSar ?? 0), locale)} {mt.phase2.sar}
          </p>
          <ApprovalButtons id={wo.id} mt={mt} />
        </div>
      )}
      {canAct && planning && wo.approval === "rejected" && (
        <p className="rounded-lg bg-danger-solid/10 p-3 text-body" data-testid="wo-rejected">
          {mt.phase2.rejectedNext}
        </p>
      )}
      {canAct && planning && (
        <>
          <QuoteForm id={wo.id} parts={wo.quotePartsSar} labor={wo.quoteLaborSar} limits={limits} mt={mt} locale={locale} />
          <EtaForm id={wo.id} eta={day(wo.etaAt)} mt={mt} />
        </>
      )}
    </div>
  );
}

/** Rows for the work order's details list. */
export function WoPhase2Rows({ wo, mt, locale, now, Row }: Props & { Row: (p: { label: string; children: React.ReactNode }) => React.ReactNode }) {
  const sar = (n: number) => `${formatNumber(n, locale)} ${mt.phase2.sar}`;
  const quote = wo.quotePartsSar !== null && wo.quoteLaborSar !== null ? wo.quotePartsSar + wo.quoteLaborSar : null;
  return (
    <>
      {wo.etaAt && (
        <Row label={mt.phase2.eta}>
          <span className="inline-flex items-center gap-2" data-testid="wo-eta-row">
            {formatDate(wo.etaAt, locale)}
            {isLate(wo.etaAt, wo.status, new Date(now)) && <LateBadge mt={mt} />}
          </span>
        </Row>
      )}
      {quote !== null && (
        <Row label={mt.phase2.quote}>
          <span className="inline-flex flex-wrap items-center justify-end gap-2">
            {sar(quote)}
            <ApprovalBadge approval={wo.approval} mt={mt} />
          </span>
        </Row>
      )}
      {wo.partsSar !== null && wo.laborSar !== null && (
        <Row label={mt.phase2.finalCost}>
          {fill(`${mt.phase2.parts} {p} · ${mt.phase2.labor} {l}`, { p: sar(wo.partsSar), l: sar(wo.laborSar) })}
        </Row>
      )}
      {wo.invoiceNo && (
        <Row label={mt.wo.invoiceNo}>
          <span dir="auto" data-testid="wo-invoice-no">
            {wo.invoiceNo}
          </span>
        </Row>
      )}
      {wo.resolution && <Row label={mt.phase2.resolution}>{mt.phase2.resolutions[wo.resolution]}</Row>}
      {wo.pickupOdometerKm !== null && <Row label={mt.wo.pickupOdometer}>{fill(mt.wo.km, { n: formatNumber(wo.pickupOdometerKm, locale) })}</Row>}
      {wo.pickupOk !== null && (
        <Row label={mt.wo.pickupOk}>
          <span className="inline-flex flex-col items-end gap-1" data-testid="wo-pickup-ok">
            <StatusBadge tone={wo.pickupOk ? "ok" : "danger"}>{wo.pickupOk ? mt.wo.okYes : mt.wo.okNo}</StatusBadge>
            {wo.pickupNote && <span dir="auto">{wo.pickupNote}</span>}
          </span>
        </Row>
      )}
    </>
  );
}

/** The workshop's name with its phone and map links. */
export function WorkshopContact({ wo, locale, mt }: Pick<Props, "wo" | "locale" | "mt">) {
  const w = wo.workshop;
  if (!w) return <>—</>;
  const map = w.lat !== null && w.lng !== null ? `https://maps.google.com/?q=${w.lat},${w.lng}` : w.address ? `https://maps.google.com/?q=${encodeURIComponent(w.address)}` : null;
  const link = "text-brand hover:underline";
  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      {locale === "ar" ? w.nameAr : w.nameEn}
      {(w.phone || map) && (
        <span className="inline-flex flex-wrap justify-end gap-x-3 text-caption" data-testid="wo-workshop-contact">
          {w.phone && (
            <a href={`tel:${w.phone}`} className={link} dir="ltr" aria-label={`${mt.wo.phone} ${w.phone}`}>
              {w.phone}
            </a>
          )}
          {map && (
            <a href={map} target="_blank" rel="noreferrer" className={link}>
              {mt.wo.map}
            </a>
          )}
        </span>
      )}
    </span>
  );
}

/** When each step of the cycle happened, and who confirmed the drop-off and pickup. */
export function WoTimelineRows({ wo, mt, locale, Row }: Pick<Props, "wo" | "mt" | "locale"> & { Row: (p: { label: string; children: React.ReactNode }) => React.ReactNode }) {
  const at = (d: Date) => `${formatDate(d, locale)} ${formatTime(d, locale)}`;
  const by = (b: string | null) => (b === "driver" ? mt.wo.byDriver : b === "office" ? mt.wo.byOffice : null);
  const steps: [string, Date | null, string | null][] = [
    [mt.wo.arrived, wo.startedAt, by(wo.arrivedBy)],
    [mt.wo.quoted, wo.quotedAt, null],
    [mt.wo.repairStarted, wo.repairStartedAt, null],
    [mt.wo.ready, wo.completedAt, null],
    [mt.wo.collected, wo.collectedBy ? wo.closedAt : null, by(wo.collectedBy)],
  ];
  return (
    <>
      {steps.map(([label, d, who]) =>
        d ? (
          <Row key={label} label={label}>
            {at(d)}
            {who && <span className="block text-caption text-tertiary">{who}</span>}
          </Row>
        ) : null
      )}
    </>
  );
}

/** Najm and insurance, only for work orders opened from an accident. */
export function WoInsurance({ wo, canAct, mt }: Pick<Props, "wo" | "canAct" | "mt">) {
  if (!wo.incidentId) return null;
  if (!canAct || wo.status === "cancelled")
    return wo.najmReportNo || wo.insurer || wo.claimNo ? (
      <dl className="grid gap-1 text-body tablet:grid-cols-3">
        {[
          [mt.phase2.najm, wo.najmReportNo],
          [mt.phase2.insurer, wo.insurer],
          [mt.phase2.claim, wo.claimNo],
        ].map(([l, v]) => (
          <div key={l}>
            <dt className="text-caption text-tertiary">{l}</dt>
            <dd dir="auto">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    ) : null;
  return <InsuranceForm id={wo.id} najm={wo.najmReportNo ?? ""} insurer={wo.insurer ?? ""} claim={wo.claimNo ?? ""} mt={mt} />;
}
