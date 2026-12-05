"use client";

import { useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { LandingCopy } from "@/i18n/landing";

// Aramco retail prices, November 2026 (SAR per litre).
const PRICE = { diesel: 1.79, g91: 2.18, g95: 2.33 } as const;
type FuelKind = keyof typeof PRICE;

function Slider({ label, hint, value, min, max, step, onChange, format }: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        <output htmlFor={id} className="font-display text-lg font-semibold tabular-nums" dir="ltr">{format(value)}</output>
      </div>
      {hint && <p className="mt-0.5 text-xs text-[var(--muted)]">{hint}</p>}
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-3 w-full" />
    </div>
  );
}

export function FuelCalculator({ t, locale }: { t: LandingCopy["calc"]; locale: Locale }) {
  const [vehicles, setVehicles] = useState(60);
  const [litres, setLitres] = useState(700);
  const [fuel, setFuel] = useState<FuelKind>("diesel");
  const [leak, setLeak] = useState(8);

  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", { maximumFractionDigits: 0 });
  const monthly = vehicles * litres * PRICE[fuel];
  const yearly = monthly * 12;
  const atRisk = yearly * (leak / 100);
  const sar = (v: number) => (locale === "ar" ? `${nf.format(v)} ${t.sar}` : `${t.sar} ${nf.format(v)}`);

  return (
    <div className="grid gap-6 laptop:grid-cols-[1.1fr_1fr]">
      <div className="space-y-7 rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-6 tablet:p-8">
        <Slider label={t.vehicles} value={vehicles} min={10} max={500} step={5} onChange={setVehicles} format={(v) => nf.format(v)} />
        <Slider label={t.litres} value={litres} min={100} max={2500} step={50} onChange={setLitres} format={(v) => nf.format(v)} />
        <div>
          <div className="text-sm font-medium">{t.fuel}</div>
          <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.fuel}>
            {(Object.keys(PRICE) as FuelKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={fuel === k}
                onClick={() => setFuel(k)}
                className={`rounded-xl border px-3 py-2.5 text-sm transition ${
                  fuel === k ? "border-transparent bg-(--colors-white) font-semibold text-(--colors-brand-950)" : "border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {t.fuels[k]}
                <span className="mt-0.5 block text-xs opacity-70" dir="ltr">{PRICE[k].toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
        <Slider label={t.leak} hint={t.leakHint} value={leak} min={2} max={20} step={1} onChange={setLeak} format={(v) => `${v}%`} />
      </div>

      <div className="flex flex-col justify-between gap-6 rounded-2xl lp-grad-bg p-6 text-white tablet:p-8">
        <dl className="grid gap-5 tablet:grid-cols-2 laptop:grid-cols-1">
          <div>
            <dt className="text-sm text-white/75">{t.monthly}</dt>
            <dd className="font-display mt-1 text-2xl font-semibold tabular-nums">{sar(monthly)}</dd>
          </div>
          <div>
            <dt className="text-sm text-white/75">{t.yearly}</dt>
            <dd className="font-display mt-1 text-2xl font-semibold tabular-nums">{sar(yearly)}</dd>
          </div>
        </dl>
        <div className="border-t border-white/20 pt-6">
          <div className="text-sm text-white/80">{t.atRisk}</div>
          <div className="font-display mt-1 text-5xl font-semibold tabular-nums [&:lang(en)]:tracking-tight tablet:text-6xl" aria-live="polite">{sar(atRisk)}</div>
          <p className="mt-4 text-xs leading-relaxed text-white/70">{t.note}</p>
        </div>
      </div>
    </div>
  );
}
