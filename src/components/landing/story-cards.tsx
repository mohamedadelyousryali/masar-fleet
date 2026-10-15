import { Check, CircleAlert, Fuel, MapPin, Volume2, Wrench, Truck, UserRound, CircleCheck } from "lucide-react";
import { renderTemplate } from "@/domain/messages/templates";
import type { LandingCopy } from "@/i18n/landing";

// Small product-UI cards for the scroll story. They echo the real app's
// screens (fuel check, incident, work order, dispatch, driver message) in
// the landing page's own palette.

type Cards = LandingCopy["story"]["cards"];

const card = "rounded-2xl border border-[var(--line-strong)] bg-[var(--background-color-surface)] p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]";

export function FuelCard({ c }: { c: Cards["fuel"] }) {
  const bars = [31, 33, 30, 32, 34, 31, 46];
  return (
    <div className={card}>
      <div className="flex items-center gap-2 text-sm text-[var(--background-color-neutral-subtle)]">
        <Fuel className="size-4" /> {c.label}
      </div>
      <div className="mt-6 flex h-40 items-end gap-3" dir="ltr">
        {bars.map((v, i) => {
          const last = i === bars.length - 1;
          return (
            <div key={i} className="relative flex-1">
              {last && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-full lp-grad-bg px-2 py-0.5 text-xs font-semibold text-white">
                  +42%
                </span>
              )}
              <div
                data-bar
                className={`w-full origin-bottom rounded-md ${last ? "lp-grad-bg" : "bg-[var(--fg)]/20"}`}
                style={{ height: `${(v / 46) * 150}px` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex justify-between text-xs text-[var(--background-color-neutral-subtle)]">
        <span>{c.norm}: 31.8</span>
        <span className="font-semibold text-[var(--route)]">{c.now}: 45.2</span>
      </div>
    </div>
  );
}

export function GroupedCard({ c, incidentId }: { c: Cards["grouped"]; incidentId: string }) {
  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-semibold" dir="ltr">{incidentId}</span>
        <span className="rounded-full bg-[var(--route)]/20 px-2.5 py-1 text-xs font-medium text-[var(--route)]">{c.owner}</span>
      </div>
      <div className="mt-5 space-y-2.5">
        {[c.a, c.b].map((t, i) => (
          <div key={t} data-merge={i} className="flex items-center gap-3 rounded-xl bg-[var(--fg)]/5 px-3.5 py-3">
            <span className="lp-icon size-8 rounded-lg">
              {i === 0 ? <Fuel className="size-4" /> : <CircleAlert className="size-4" />}
            </span>
            <span className="text-sm font-medium">{t}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[var(--fg)]/10">
        <div data-fill className="h-full w-2/3 ltr:origin-left rtl:origin-right rounded-full lp-grad-bg" />
      </div>
    </div>
  );
}

export function EvidenceCard({ c }: { c: Cards["evidence"] }) {
  return (
    <div className={card}>
      <div className="text-sm text-[var(--background-color-neutral-subtle)]">{c.title}</div>
      <svg viewBox="0 0 320 150" className="mt-3 w-full" aria-hidden>
        <path d="M10 130 60 120 90 80 150 70 190 40 250 45 310 20" fill="none" stroke="var(--fg)" strokeOpacity=".15" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path data-draw d="M10 130 60 120 90 80 150 70 190 40 250 45 310 20" fill="none" stroke="var(--route)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(150 118)">
          <circle r="16" fill="var(--fg)" fillOpacity=".08" />
          <path d="M-5-6h7v12h-7z M2-3h3v7" fill="none" stroke="var(--background-color-neutral-subtle)" strokeWidth="1.8" />
          <line x1="-14" y1="-14" x2="14" y2="14" stroke="var(--background-color-danger-solid)" strokeWidth="2" />
        </g>
      </svg>
      <div className="mt-2 flex items-center gap-2 text-sm">
        <MapPin className="size-4 text-[var(--background-color-neutral-subtle)]" /> {c.noStop}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-[var(--fg)]/10 px-3 py-1.5 text-sm font-semibold">{c.verdict}</span>
        <span className="flex items-center gap-1.5 rounded-lg lp-grad-bg px-3 py-2 text-sm font-semibold text-white">
          <Wrench className="size-4" /> {c.action}
        </span>
      </div>
    </div>
  );
}

export function DispatchCard({ c }: { c: Cards["dispatch"] }) {
  const trips = ["SH-4102", "SH-4107", "SH-4111"];
  const drivers = ["Imran", "Faisal", "Sabir"];
  return (
    <div className={card}>
      <div className="text-sm text-[var(--background-color-neutral-subtle)]">{c.title}</div>
      <div className="mt-4 space-y-2.5">
        {trips.map((t, i) => (
          <div key={t} data-row className="flex items-center gap-3 rounded-xl bg-[var(--fg)]/5 px-3.5 py-3">
            <span className="font-mono text-xs" dir="ltr">{t}</span>
            <span className="flex flex-1 items-center gap-2">
              <Truck className="size-4 text-[var(--background-color-neutral-subtle)] line-through" />
              <span className="h-px flex-1 bg-[var(--route)]/60" />
              <UserRound className="size-4 text-[var(--route)]" />
            </span>
            <span className="text-sm font-medium" dir="ltr">{drivers[i]}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 text-xs text-[var(--background-color-neutral-subtle)]">{c.reason}</div>
    </div>
  );
}

export function MessageCard({ c }: { c: Cards["message"] }) {
  const text = renderTemplate("go_to_workshop", "ur", { workshop_ar: "ورشة السلي", workshop_en: "Al Sulay Workshop" });
  return (
    <div className={`${card} mx-auto max-w-xs`}>
      <div className="text-xs text-[var(--background-color-neutral-subtle)]">{c.from}</div>
      <div className="mt-4 flex items-start gap-3" dir="rtl">
        <span className="lp-icon size-12 shrink-0 rounded-2xl">
          <Wrench className="size-6" />
        </span>
        <p lang="ur" className="text-lg leading-loose font-semibold">{text}</p>
      </div>
      <div className="mt-5 flex gap-2">
        <span className="grid size-11 place-items-center rounded-xl bg-[var(--fg)]/10"><Volume2 className="size-5" /></span>
        <span data-ack className="flex flex-1 items-center justify-center gap-2 rounded-xl lp-grad-bg text-sm font-semibold text-white">
          <Check className="size-4" /> {c.ack}
        </span>
      </div>
    </div>
  );
}

export function ResolvedCard({ c, incidentId }: { c: Cards["resolved"]; incidentId: string }) {
  return (
    <div className={card}>
      <div className="flex items-center gap-3">
        <span data-check className="lp-icon size-12 rounded-full">
          <CircleCheck className="size-6" />
        </span>
        <div>
          <div className="font-semibold">{c.title}</div>
          <div className="font-mono text-xs text-[var(--background-color-neutral-subtle)]" dir="ltr">{incidentId}</div>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--fg)]/5 p-3.5">
          <div className="text-xs text-[var(--background-color-neutral-subtle)]">{c.mttr}</div>
          <div className="font-display mt-1 text-2xl font-semibold">{c.mttrValue}</div>
        </div>
        <div className="rounded-xl bg-[var(--fg)]/5 p-3.5">
          <div className="text-xs text-[var(--background-color-neutral-subtle)]">{c.cost}</div>
          <div className="font-display mt-1 text-2xl font-semibold">{c.costValue}</div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-1.5">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="h-1.5 flex-1 rounded-full lp-grad-bg" />
        ))}
      </div>
    </div>
  );
}
