"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/settings/field";
import { decideQuoteAction, setQuoteAction, setWorkOrderDetailsAction } from "@/server/actions";
import { fill } from "@/i18n/fill";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { useAction } from "@/lib/use-action";

type Mt = Pick<MaintenanceDictionary, "phase2" | "errors">;
const num = (v: number | null) => (v === null ? "" : String(v));
const amount = (v: string) => (v.trim() === "" ? NaN : Number(v));

// The workshop's quote, split into parts and labor. Above the limits it goes
// to the Ops manager or Finance (domain approvalLevel).
export function QuoteForm({ id, parts, labor, limits, mt, locale }: { id: string; parts: number | null; labor: number | null; limits: { approvalSar: number; financeApprovalSar: number }; mt: Mt; locale: string }) {
  const { pending, run } = useAction();
  const [p, setP] = useState(num(parts));
  const [l, setL] = useState(num(labor));
  const total = (Number(p) || 0) + (Number(l) || 0);
  const ok = Number.isFinite(amount(p)) && Number.isFinite(amount(l)) && amount(p) >= 0 && amount(l) >= 0;
  const failure = (r: { code?: string }) => mt.errors[r.code as keyof typeof mt.errors];
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) run(() => setQuoteAction(id, amount(p), amount(l)), { success: "saved", failure });
      }}
    >
      <span className="block text-sm font-medium">{mt.phase2.quote}</span>
      <div className="grid grid-cols-2 gap-2">
        <Money label={mt.phase2.parts} value={p} onChange={setP} testId="quote-parts" />
        <Money label={mt.phase2.labor} value={l} onChange={setL} testId="quote-labor" />
      </div>
      <p className="text-xs text-muted-foreground">
        {mt.phase2.total}: <span className="tabular-nums">{total.toLocaleString(locale === "ar" ? "ar-SA" : "en-US")}</span> {mt.phase2.sar} ·{" "}
        {fill(mt.phase2.quoteHint, { limit: limits.approvalSar.toLocaleString(locale === "ar" ? "ar-SA" : "en-US"), finance: limits.financeApprovalSar.toLocaleString(locale === "ar" ? "ar-SA" : "en-US") })}
      </p>
      <Button type="submit" variant="outline" size="sm" disabled={pending || !ok} data-testid="quote-save">
        {mt.phase2.saveQuote}
      </Button>
    </form>
  );
}

// The Ops manager or Finance (by level) answers a quote above the limit. Refusing needs a reason.
export function ApprovalButtons({ id, mt }: { id: string; mt: Mt }) {
  const { pending, run } = useAction();
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState("");
  const failure = (r: { code?: string }) => mt.errors[r.code as keyof typeof mt.errors];
  if (refusing)
    return (
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => decideQuoteAction(id, false, reason), { success: "saved", failure, onDone: () => setRefusing(false) });
        }}
      >
        <textarea
          autoFocus
          rows={2}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={mt.phase2.rejectReason}
          aria-label={mt.phase2.rejectReason}
          className={inputClass + " h-auto py-2"}
        />
        <div className="flex gap-2">
          <Button type="submit" variant="destructive" size="sm" disabled={pending || !reason.trim()} data-testid="quote-reject-confirm">
            {mt.phase2.reject}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setRefusing(false)}>
            ✕
          </Button>
        </div>
      </form>
    );
  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={pending} onClick={() => run(() => decideQuoteAction(id, true), { success: "saved", failure })} data-testid="quote-approve">
        {mt.phase2.approve}
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => setRefusing(true)} data-testid="quote-reject">
        {mt.phase2.reject}
      </Button>
    </div>
  );
}

// "Ready by": a day, saved on its own.
export function EtaForm({ id, eta, mt }: { id: string; eta: string; mt: Mt }) {
  const { pending, run } = useAction();
  const [v, setV] = useState(eta);
  return (
    <form
      className="space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setWorkOrderDetailsAction(id, { eta: v }), { success: "saved" });
      }}
    >
      <span className="block text-sm font-medium">{mt.phase2.eta}</span>
      <span className="block text-xs text-muted-foreground">{mt.phase2.etaHint}</span>
      <div className="flex gap-2">
        <input type="date" value={v} onChange={(e) => setV(e.target.value)} className={inputClass + " min-w-0 flex-1"} aria-label={mt.phase2.eta} data-testid="wo-eta" />
        <Button type="submit" variant="outline" disabled={pending || v === eta} data-testid="wo-eta-save">
          {mt.phase2.save}
        </Button>
      </div>
    </form>
  );
}

// Accidents: Najm report and the insurance claim, filled in as they arrive.
export function InsuranceForm({ id, najm, insurer, claim, mt }: { id: string; najm: string; insurer: string; claim: string; mt: Mt }) {
  const { pending, run } = useAction();
  const [v, setV] = useState({ najm, insurer, claim });
  const changed = v.najm !== najm || v.insurer !== insurer || v.claim !== claim;
  const field = (key: keyof typeof v, label: string) => (
    <label className="block space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input value={v[key]} maxLength={60} onChange={(e) => setV({ ...v, [key]: e.target.value })} className={inputClass} dir="auto" data-testid={`ins-${key}`} />
    </label>
  );
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setWorkOrderDetailsAction(id, { najmReportNo: v.najm, insurer: v.insurer, claimNo: v.claim }), { success: "saved" });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {field("najm", mt.phase2.najm)}
        {field("insurer", mt.phase2.insurer)}
        {field("claim", mt.phase2.claim)}
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={pending || !changed} data-testid="ins-save">
        {mt.phase2.save}
      </Button>
    </form>
  );
}

export function Money({ label, value, onChange, testId }: { label: string; value: string; onChange: (v: string) => void; testId?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input type="number" min={0} step="any" inputMode="decimal" dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} className={inputClass + " w-full min-w-0 tabular-nums"} data-testid={testId} />
    </label>
  );
}
