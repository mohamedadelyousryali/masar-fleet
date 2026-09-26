"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CircleAlert,
  Clock3,
  Fuel,
  Globe2,
  Languages,
  MessageCircle,
  Plus,
  Receipt,
  Route,
  ShieldCheck,
  Truck,
  Wrench,
  MapPin,
  Volume2,
  Check,
  Ban,
  Package,
  Warehouse,
  HardHat,
} from "lucide-react";
import { renderTemplate } from "@/domain/messages/templates";
import type { Language } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import type { LandingCopy } from "@/i18n/landing";
import { Logo, LogoMark } from "@/components/brand/logo";
import { RouteMap } from "./route-map";
import { DispatchCard, EvidenceCard, FuelCard, GroupedCard, MessageCard, ResolvedCard } from "./story-cards";
import "./landing.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);
// Dev only: lets the browser tools fast-forward animations in a hidden tab.
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as unknown as { __gsap: typeof gsap }).__gsap = gsap;

const DRIVER_LANGS: { code: Language; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
];

const ALERT_ICON = { fuel: Fuel, engine: CircleAlert, trips: Truck, driver: MessageCircle } as const;
const MODULE_ICON = { incidents: CircleAlert, fuel: Fuel, maintenance: Wrench, dispatch: Route, compliance: ShieldCheck } as const;
const SAUDI_ICON = [Languages, ShieldCheck, Clock3, Globe2, Building2, Receipt];
const WHO_ICON = [Package, Warehouse, HardHat];

// Where the scattered alerts sit around the hero stage before they converge
// (percent of the stage box).
const ALERT_POS: React.CSSProperties[] = [
  { top: "8%", insetInlineStart: "0%" },
  { top: "8%", insetInlineEnd: "0%" },
  { bottom: "8%", insetInlineStart: "0%" },
  { bottom: "8%", insetInlineEnd: "0%" },
];

const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative z-[2] mx-auto w-full max-w-6xl ps-14 pe-5 sm:ps-20 sm:pe-8 ${className}`}>{children}</div>
);

// The waypoint on the route spine for each section, sitting in the gutter.
function Waypoint({ n, label }: { n: string; label: string }) {
  return (
    <div className="relative mb-8 flex items-center gap-3">
      <span
        data-wp
        className="absolute -start-[42px] grid size-7 place-items-center rounded-full border border-[var(--route)] bg-[var(--bg)] font-mono text-[10px] font-semibold text-[var(--route)] sm:-start-[58px]"
      >
        {n}
      </span>
      <span className="text-sm font-medium tracking-wide text-[var(--route)]">{label}</span>
    </div>
  );
}

export function MasarLanding({ locale, t, appName }: { locale: Locale; t: LandingCopy; appName: string }) {
  const root = useRef<HTMLDivElement>(null);
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;
  const other = locale === "ar" ? "en" : "ar";
  const demo = `/${locale}/demo`;

  // Driver section: the same instruction cycles through five languages.
  const [langIdx, setLangIdx] = useState(0);
  const phoneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(() => setLangIdx((i) => (i + 1) % DRIVER_LANGS.length), 2200);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      // Nav turns solid once the page scrolls.
      ScrollTrigger.create({
        start: 40,
        end: "max",
        onToggle: (self) => q("[data-nav]")[0]?.toggleAttribute("data-solid", self.isActive),
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ——— Hero: text in, then four alerts converge into one incident, on a loop.
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(q("[data-hero]"), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.09 });

        const stage = q("[data-stage]")[0];
        const alerts = q("[data-alert]");
        const incident = q("[data-incident]")[0];
        if (stage && incident) {
          const core = q("[data-core]")[0] ?? stage;
          // The core drifts slowly, like a vehicle on the map.
          gsap.to(core, { x: 18, y: -12, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
          const toCenter = (el: Element) => {
            const s = core.getBoundingClientRect();
            const r = el.getBoundingClientRect();
            return { x: s.left + s.width / 2 - (r.left + r.width / 2), y: s.top + s.height / 2 - (r.top + r.height / 2) };
          };
          gsap.set(incident, { opacity: 0, scale: 0.85 });
          const loop = gsap.timeline({ repeat: -1, repeatDelay: 1.2, delay: 0.6 });
          loop
            .fromTo(alerts, { opacity: 0, scale: 0.7, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, stagger: 0.18, ease: "back.out(1.6)" })
            .to(alerts, { y: "-=8", duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: 1, stagger: 0.1 })
            .to(alerts, {
              x: (_i: number, el: Element) => toCenter(el).x,
              y: (_i: number, el: Element) => toCenter(el).y,
              scale: 0.6,
              opacity: 0,
              duration: 0.7,
              ease: "power3.in",
              stagger: 0.06,
            })
            .to(incident, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.4)" }, "-=0.15")
            .fromTo(q("[data-incident-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: "power2.inOut" })
            .to({}, { duration: 2.2 })
            .to(incident, { opacity: 0, scale: 0.92, duration: 0.45 })
            .set(alerts, { x: 0, y: 0 });
        }
        gsap.to(q("[data-hero-map]"), {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: q("[data-section='hero']")[0], start: "top top", end: "bottom top", scrub: true },
        });

        // ——— Generic reveals.
        ScrollTrigger.batch(q("[data-reveal]"), {
          start: "top 86%",
          once: true,
          onEnter: (els) => gsap.fromTo(els, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out" }),
        });

        // ——— Sadu bands draw in.
        q("[data-band]").forEach((band) => {
          const line = band.querySelector("[data-draw]") as SVGPolylineElement | null;
          if (!line) return;
          const len = line.getTotalLength();
          gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: { trigger: band, start: "top 95%", end: "top 45%", scrub: true },
          });
          gsap.fromTo(band.querySelectorAll("[data-diamond]"), { scale: 0, transformOrigin: "center" }, {
            scale: 1,
            stagger: 0.02,
            scrollTrigger: { trigger: band, start: "top 90%", end: "top 45%", scrub: true },
          });
        });

        // ——— Problem: fragments drift apart as you scroll past.
        q("[data-fragment]").forEach((el, i) => {
          gsap.to(el, {
            x: (i % 2 ? 1 : -1) * (30 + i * 12),
            y: (i % 3) * -26 - 20,
            rotate: (i % 2 ? 1 : -1) * (4 + i),
            opacity: 0.35,
            ease: "none",
            scrollTrigger: { trigger: q("[data-section='problem']")[0], start: "top 70%", end: "bottom 30%", scrub: true },
          });
        });

        // ——— Modules: route lines draw out from the hub, then cards arrive.
        const hubLines = q("[data-hub-line]") as unknown as SVGPathElement[];
        hubLines.forEach((p) => {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        });
        gsap
          .timeline({ scrollTrigger: { trigger: q("[data-section='modules']")[0], start: "top 60%", once: true } })
          .fromTo(q("[data-hub]"), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.6)" })
          .to(hubLines, { strokeDashoffset: 0, duration: 0.9, stagger: 0.1, ease: "power2.inOut" }, "-=0.2")
          .fromTo(q("[data-module]"), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power3.out" }, "-=0.7");

        // ——— Compliance: gauge fills and the number counts up.
        const gauge = q("[data-gauge]")[0] as unknown as SVGCircleElement | undefined;
        const score = q("[data-score]")[0];
        if (gauge && score) {
          const c = 2 * Math.PI * 70;
          const counter = { v: 0 };
          gsap.set(gauge, { strokeDasharray: c, strokeDashoffset: c });
          gsap
            .timeline({ scrollTrigger: { trigger: gauge, start: "top 80%", once: true } })
            .to(gauge, { strokeDashoffset: c * (1 - 0.92), duration: 1.6, ease: "power3.out" })
            .to(counter, { v: 92, duration: 1.6, ease: "power3.out", onUpdate: () => (score.textContent = String(Math.round(counter.v))) }, 0)
            .fromTo(q("[data-doc-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 1, stagger: 0.12, ease: "power2.out" }, 0.2)
            .fromTo(q("[data-blocked]"), { x: 0 }, { keyframes: { x: [0, -8, 8, -5, 5, 0] }, duration: 0.5 }, 1.2);
        }

        // ——— CTA destination pin drops in.
        gsap.fromTo(q("[data-pin]"), { y: -40, opacity: 0 }, {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: "bounce.out",
          scrollTrigger: { trigger: q("[data-section='cta']")[0], start: "top 60%", once: true },
        });
      });

      // ——— The story: pinned and scrubbed on desktop, a plain timeline on mobile.
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const steps = q("[data-step]");
        const cards = q("[data-card]");
        const n = steps.length;
        let active = -1;
        const setActive = (i: number) => {
          if (i === active) return;
          active = i;
          steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
        };
        setActive(0);
        gsap.set(cards, { opacity: 0, y: 40, scale: 0.96 });
        gsap.set(cards[0], { opacity: 1, y: 0, scale: 1 });
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: q("[data-story-pin]")[0],
            start: "top top",
            end: `+=${n * 70}%`,
            pin: true,
            scrub: 0.6,
            onUpdate: (self) => setActive(Math.min(n - 1, Math.floor(self.progress * n * 0.999))),
          },
        });
        tl.fromTo(q("[data-rail]"), { scaleY: 0 }, { scaleY: 1, ease: "none", duration: n }, 0);
        for (let i = 1; i < n; i++) {
          tl.to(cards[i - 1], { opacity: 0, y: -40, scale: 0.96, duration: 0.35 }, i - 0.2).to(
            cards[i],
            { opacity: 1, y: 0, scale: 1, duration: 0.35 },
            i - 0.05
          );
        }
        // Small inner moments on some cards.
        tl.fromTo(q("[data-card='0'] [data-bar]"), { scaleY: 0.2 }, { scaleY: 1, stagger: 0.04, duration: 0.5 }, 0);
        tl.fromTo(q("[data-card='2'] [data-draw]"), { strokeDasharray: 400, strokeDashoffset: 400 }, { strokeDashoffset: 0, duration: 0.6 }, 2);
        tl.fromTo(q("[data-card='3'] [data-row]"), { x: 30, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.12, duration: 0.4 }, 3);
        tl.fromTo(q("[data-card='5'] [data-check]"), { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(2)" }, 5);
        return () => setActive(-1);
      });

      // ——— The route spine: one line through the whole page, drawn to follow the reader.
      const svg = q("[data-spine]")[0] as unknown as SVGSVGElement | undefined;
      const track = q("[data-spine-track]")[0] as unknown as SVGPathElement | undefined;
      const line = q("[data-spine-line]")[0] as unknown as SVGPathElement | undefined;
      const car = q("[data-spine-car]")[0] as unknown as SVGGElement | undefined;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let samples: { y: number; len: number; x: number }[] = [];
      let total = 0;
      let wpLens: { el: Element; len: number }[] = [];

      const build = () => {
        if (!root.current || !svg || !track || !line) return;
        const box = root.current.getBoundingClientRect();
        const pts = q("[data-wp]").map((el) => {
          const r = el.getBoundingClientRect();
          return { el, x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
        });
        const end = q("[data-pin-anchor]")[0]?.getBoundingClientRect();
        if (pts.length < 2 || !end) return;
        svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
        const gx = pts[0].x;
        const last = pts[pts.length - 1];
        const ex = end.left + end.width / 2 - box.left;
        const ey = end.top + end.height / 2 - box.top;
        // Down the gutter, then a road-like 45° turn to the destination pin.
        const dx = ex - gx;
        const turnY = Math.max(last.y + 60, ey - Math.abs(dx) - 20);
        const r = 28;
        const s = Math.sign(dx) || 1;
        const d = [
          `M ${gx} ${pts[0].y}`,
          `L ${gx} ${turnY - r}`,
          `Q ${gx} ${turnY} ${gx + s * r * 0.7} ${turnY + r * 0.7}`,
          `L ${ex - s * r * 0.7} ${ey - 24 - r * 0.7}`,
          `Q ${ex} ${ey - 24} ${ex} ${ey - 24 + r}`,
          `L ${ex} ${ey}`,
        ].join(" ");
        track.setAttribute("d", d);
        line.setAttribute("d", d);
        total = line.getTotalLength();
        samples = [];
        for (let l = 0; l <= total; l += 6) {
          const p = line.getPointAtLength(l);
          samples.push({ y: p.y, x: p.x, len: l });
        }
        wpLens = pts.map((p) => ({ el: p.el, len: lengthAtY(p.y) }));
        line.style.strokeDasharray = `${total}`;
        update();
      };

      const lengthAtY = (y: number) => {
        let lo = 0;
        let hi = samples.length - 1;
        if (!samples.length) return 0;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (samples[mid].y <= y) lo = mid;
          else hi = mid - 1;
        }
        return samples[lo].len;
      };

      const progress = { len: 0 };
      const render = () => {
        // Nothing to draw until build() has made the path (it can run first,
        // e.g. on a scroll event during load); an empty path throws.
        if (!line || !car || !total) return;
        line.style.strokeDashoffset = `${total - progress.len}`;
        const p = line.getPointAtLength(progress.len);
        car.setAttribute("transform", `translate(${p.x} ${p.y})`);
        wpLens.forEach((w) => w.el.classList.toggle("is-reached", progress.len >= w.len - 2));
      };
      const target = () => {
        if (!root.current || !samples.length) return 0;
        const top = root.current.getBoundingClientRect().top;
        return reduced ? total : lengthAtY(-top + window.innerHeight * 0.55);
      };
      const tween = gsap.quickTo(progress, "len", { duration: 0.5, ease: "power3.out", onUpdate: render });
      function update() {
        tween(target());
      }

      ScrollTrigger.addEventListener("refresh", build);
      ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: update });
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      build();
      return () => ScrollTrigger.removeEventListener("refresh", build);
    },
    { scope: root }
  );

  const s = t.story;
  const storyCards = [
    <FuelCard key="0" c={s.cards.fuel} />,
    <GroupedCard key="1" c={s.cards.grouped} incidentId={t.hero.incident.id} />,
    <EvidenceCard key="2" c={s.cards.evidence} />,
    <DispatchCard key="3" c={s.cards.dispatch} />,
    <MessageCard key="4" c={s.cards.message} />,
    <ResolvedCard key="5" c={s.cards.resolved} incidentId={t.hero.incident.id} />,
  ];
  const lang = DRIVER_LANGS[langIdx];
  const driverText = renderTemplate("go_to_workshop", lang.code, { workshop_ar: "ورشة السلي", workshop_en: "Al Sulay Workshop" });

  return (
    <div ref={root} data-anim className="landing relative">
      {/* The route spine. */}
      <svg data-spine className="pointer-events-none absolute inset-0 z-[1] h-full w-full" aria-hidden preserveAspectRatio="none">
        <path data-spine-track fill="none" stroke="var(--route)" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="2 8" strokeLinecap="round" />
        <path data-spine-line fill="none" stroke="var(--route)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <g data-spine-car>
          <circle r="10" fill="var(--route)" fillOpacity="0.2" />
          <circle r="5" fill="var(--route)" />
        </g>
      </svg>

      {/* Nav */}
      <header
        data-nav
        className="group/nav fixed inset-x-0 top-0 z-50 text-[var(--fg-nav)] transition-colors duration-300 data-[solid]:border-b data-[solid]:border-black/5 data-[solid]:bg-[var(--fg)]/80 data-[solid]:backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link href={`/${locale}`} aria-label={appName}>
            <Logo name={appName} className="font-display text-xl" markClassName="size-8" />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-[var(--fg-nav)]/70 lg:flex">
            {(["story", "modules", "driver", "compliance", "faq"] as const).map((k) => (
              <a key={k} href={`#${k}`} className="transition hover:text-[var(--fg-nav)]">
                {t.nav[k]}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href={`/${other}`} className="rounded-lg px-3 py-2 text-sm text-[var(--fg-nav)]/70 transition hover:text-[var(--fg-nav)]">
              {t.nav.language}
            </Link>
            <Link href={demo} className="rounded-lg lp-grad-bg px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110">
              {t.nav.demo}
            </Link>
          </div>
        </div>
      </header>

      {/* 01 · Hero */}
      <section data-section="hero" className="t-dark relative overflow-hidden pt-28 pb-24 sm:pt-36 sm:pb-32">
        {/* Keep the text side calm: the map fades out under the copy. */}
        <div className="pointer-events-none absolute inset-0 bg-[var(--bg)]/70 lg:bg-transparent lg:from-[var(--bg)] lg:via-[var(--bg)]/75 lg:to-transparent lg:ltr:bg-gradient-to-r lg:rtl:bg-gradient-to-l" />
        {/* Soft light from the brand gradient. */}
        <div className="pointer-events-none absolute -top-48 end-[8%] size-[560px] rounded-full bg-[var(--aqua)]/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 start-[10%] size-[480px] rounded-full bg-[var(--cyan)]/15 blur-[120px]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[var(--bg)] to-transparent" />
        <Container className="grid items-center gap-14 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div data-hero className="relative mb-7 flex items-center gap-3">
              <span data-wp className="absolute -start-[42px] grid size-7 place-items-center rounded-full border border-[var(--route)] bg-[var(--bg)] font-mono text-[10px] font-semibold text-[var(--route)] sm:-start-[58px]">
                01
              </span>
              <span className="text-sm font-medium text-[var(--route)]">{t.hero.eyebrow}</span>
            </div>
            <h1 className="font-display text-[2.6rem] leading-[1.15] font-semibold tracking-tight text-balance sm:text-6xl sm:leading-[1.1] lg:text-[3.4rem] xl:text-[3.75rem]">
              <span data-hero className="block">{t.hero.title[0]}</span>
              <span data-hero className="block"><span className="lp-grad-text">{t.hero.title[1]}</span></span>
            </h1>
            <p data-hero className="mt-7 max-w-xl text-lg leading-relaxed text-pretty text-[var(--muted)]">
              {t.hero.subtitle}
            </p>
            <div data-hero className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={demo} className="group flex items-center gap-2 rounded-xl lp-grad-bg px-6 py-3.5 font-semibold text-white shadow-lg shadow-[rgb(13_148_136/0.3)] transition hover:brightness-110">
                {t.hero.primary}
                <Arrow className="size-4 transition group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </Link>
              <a href="#story" className="rounded-xl border border-[var(--line-strong)] px-6 py-3.5 font-medium transition hover:bg-[var(--fg)]/5">
                {t.hero.secondary}
              </a>
            </div>
            <ul data-hero className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[var(--muted)]">
              {t.hero.chips.map((c) => (
                <li key={c} className="flex items-center gap-2">
                  <span className="size-1.5 rotate-45 bg-[var(--route)]" /> {c}
                </li>
              ))}
            </ul>
          </div>

          {/* Converging alerts → one incident */}
          <div data-hero className="relative">
            <div data-stage className="relative mx-auto aspect-[1/0.92] w-full max-w-[520px]">
              {/* The city map, pinned so its central interchange sits exactly
                  under the core: every road leads to the one incident. The
                  hub is at x=1000 of 1600 in the map's own coordinates. */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[1000px] w-[1600px] -translate-x-[62.5%] -translate-y-1/2">
                <RouteMap data-hero-map className="h-full w-full" />
              </div>
              {/* The core: one point on the map that the alerts gather into. */}
              <div data-core className="absolute start-1/2 top-1/2 -mt-3 -ms-3 grid size-6 place-items-center">
                <span className="absolute size-40 rounded-full bg-[var(--route)]/20 blur-3xl" />
                <span className="absolute size-16 rounded-full border border-[var(--route)]/40 lp-core-ring" />
                <span className="absolute size-28 rounded-full border border-[var(--route)]/20 lp-core-ring [animation-delay:1.2s]" />
                <span className="relative size-4 rounded-full bg-[var(--route)] shadow-[0_0_24px_6px_rgb(13_148_136/0.6)]" />
                <span className="absolute size-1.5 rounded-full bg-white" />
              </div>
              {t.hero.alerts.map((a, i) => {
                const Icon = ALERT_ICON[a.k as keyof typeof ALERT_ICON];
                return (
                  <div
                    key={a.k}
                    data-alert
                    className="absolute flex w-[47%] items-center gap-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--card)] p-3 shadow-xl shadow-[rgb(11_42_46/0.08)]"
                    style={ALERT_POS[i]}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--route)]/15 text-[var(--route)]">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm leading-snug font-semibold">{a.title}</span>
                      <span className="block truncate text-xs text-[var(--muted)]">{a.meta}</span>
                    </span>
                  </div>
                );
              })}
              <div data-incident className="absolute inset-x-[14%] top-1/2 -translate-y-1/2 rounded-2xl border border-[var(--route)]/50 bg-[var(--card)] p-5 shadow-[0_0_80px_-10px_rgb(13_148_136/0.45)]">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[var(--route)]" dir="ltr">{t.hero.incident.id}</span>
                  <span className="rounded-full bg-[var(--route)]/15 px-2.5 py-1 text-xs text-[var(--route)]">{t.hero.incident.status}</span>
                </div>
                <div className="font-display mt-3 text-xl font-semibold">{t.hero.incident.title}</div>
                <div className="mt-1 text-sm text-[var(--muted)]">{t.hero.incident.owner}</div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--fg)]/10">
                  <div data-incident-bar className="h-full ltr:origin-left rtl:origin-right rounded-full bg-[var(--route)]" />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 02 · Problem */}
      <section data-section="problem" className="t-light relative overflow-hidden py-28 sm:py-36">
        <Container className="grid gap-16 lg:grid-cols-2 lg:items-center">
          <div>
            <Waypoint n="02" label={t.problem.eyebrow} />
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
              {t.problem.title}
            </h2>
            <p data-reveal className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--muted)]">{t.problem.body}</p>
          </div>
          <div className="relative h-72 sm:h-80" aria-hidden>
            {t.problem.fragments.map((f, i) => (
              <span
                key={f}
                data-fragment
                className="absolute rounded-xl border border-[var(--line-strong)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium shadow-lg shadow-[rgb(11_42_46/0.06)]"
                style={{ top: `${[6, 22, 44, 60, 78, 36][i]}%`, insetInlineStart: `${[8, 52, 22, 62, 12, 70][i]}%` }}
              >
                {f}
              </span>
            ))}
          </div>
        </Container>
        <Container className="mt-20">
          <div className="grid gap-px overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--line-strong)] sm:grid-cols-3">
            {t.problem.stats.map((st) => (
              <div key={st.n} data-reveal className="bg-[var(--card)] p-7">
                <div className="font-display text-4xl font-semibold text-[var(--route)]" dir="ltr">{st.n}</div>
                <div className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{st.l}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--muted)]">{t.problem.source}</p>
        </Container>
      </section>

      {/* 03 · Story (pinned) */}
      <section id="story" data-section="story" className="t-dark relative z-[3]">
        <div data-story-pin className="relative overflow-hidden py-24 lg:flex lg:h-svh lg:items-center lg:py-0">
          <div className="lp-dots pointer-events-none absolute inset-0" />
          <Container>
            <Waypoint n="03" label={s.eyebrow} />
            <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
              <div>
                <h2 data-reveal className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{s.title}</h2>
                <ol className="relative mt-10 space-y-5 lg:space-y-4">
                  <span className="absolute inset-y-2 start-[5px] w-px bg-[var(--line-strong)]" />
                  <span data-rail className="absolute inset-y-2 start-[5px] hidden w-px origin-top bg-[var(--route)] lg:block" />
                  {s.steps.map((st, i) => (
                    <li key={st.t} data-step className="relative ps-8">
                      <span data-step-dot className="absolute start-0 top-1.5 size-[11px] rotate-45 rounded-[2px] border border-[var(--route)] bg-[var(--bg)] transition" />
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-xs text-[var(--route)]" dir="ltr">{st.t}</span>
                        <span className="font-semibold">{st.title}</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)] lg:max-w-md">{st.body}</p>
                      {/* On mobile each card sits under its step. */}
                      <div data-reveal className="mt-4 lg:hidden">{storyCards[i]}</div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="relative hidden lg:block">
                <div className="relative mx-auto h-[420px] max-w-md">
                  {storyCards.map((c, i) => (
                    <div key={i} data-card={i} className="absolute inset-x-0 top-1/2 -translate-y-1/2">
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Container>
        </div>
      </section>

      {/* 04 · Modules */}
      <section id="modules" data-section="modules" className="t-light relative py-28 sm:py-36">
        <Container>
          <Waypoint n="04" label={t.modules.eyebrow} />
          <div className="max-w-2xl">
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{t.modules.title}</h2>
            <p data-reveal className="mt-5 text-lg leading-relaxed text-[var(--muted)]">{t.modules.body}</p>
          </div>

          <div className="relative mt-16">
            {/* Desktop: hub with route lines out to each module. */}
            <svg viewBox="0 0 1000 520" className="absolute inset-0 hidden h-full w-full lg:block" aria-hidden preserveAspectRatio="none">
              {[
                "M500 260 L500 200 L420 120 L180 120",
                "M500 260 L500 200 L580 120 L820 120",
                "M500 260 L360 260 L180 400",
                "M500 260 L640 260 L820 400",
                "M500 260 L500 440",
              ].map((d) => (
                <path key={d} data-hub-line d={d} fill="none" stroke="var(--route)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <div className="relative grid gap-4 sm:grid-cols-2 lg:block lg:h-[520px]">
              <div data-hub className="order-first mx-auto grid size-28 place-items-center rounded-3xl lp-grad-bg text-white shadow-2xl sm:col-span-2 lg:absolute lg:start-1/2 lg:top-1/2 lg:-translate-y-1/2 lg:ltr:-translate-x-1/2 lg:rtl:translate-x-1/2">
                <div className="text-center">
                  <LogoMark className="mx-auto size-10" />
                  <div className="font-display mt-1.5 text-lg font-semibold">{t.modules.hub}</div>
                </div>
              </div>
              {t.modules.items.map((m, i) => {
                const Icon = MODULE_ICON[m.k as keyof typeof MODULE_ICON];
                const pos = [
                  "lg:top-[8%] lg:start-[2%]",
                  "lg:top-[8%] lg:end-[2%]",
                  "lg:top-[64%] lg:start-[2%]",
                  "lg:top-[64%] lg:end-[2%]",
                  "lg:bottom-0 lg:start-1/2 lg:ltr:-translate-x-1/2 lg:rtl:translate-x-1/2",
                ][i];
                return (
                  <div key={m.k} data-module className={`rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-5 lg:absolute lg:w-[300px] ${pos}`}>
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-[var(--route)]/15 text-[var(--route)]">
                        <Icon className="size-5" />
                      </span>
                      <span className="font-display text-lg font-semibold">{m.title}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{m.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      {/* 05 · Driver app */}
      <section id="driver" data-section="driver" className="t-dark relative overflow-hidden py-28 sm:py-36">
        <div className="lp-dots pointer-events-none absolute inset-0" />
        <Container className="grid items-center gap-16 lg:grid-cols-2">
          <div>
            <Waypoint n="05" label={t.driver.eyebrow} />
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">{t.driver.title}</h2>
            <p data-reveal className="mt-6 text-lg leading-relaxed text-[var(--muted)]">{t.driver.body}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.driver.features.map((f) => (
                <li key={f} data-reveal className="flex items-center gap-3 rounded-xl border border-[var(--line-strong)] px-4 py-3 text-sm">
                  <span className="size-1.5 rotate-45 bg-[var(--route)]" /> {f}
                </li>
              ))}
            </ul>
          </div>
          <div ref={phoneRef} data-reveal className="flex flex-col items-center gap-6">
            <div className="flex flex-wrap justify-center gap-2">
              {DRIVER_LANGS.map((l, i) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLangIdx(i)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${i === langIdx ? "border-[var(--route)] bg-[var(--route)] text-white" : "border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--fg)]"}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="w-[290px] rounded-[2.6rem] border border-[var(--line-strong)] bg-[#0b2a2e] p-3 shadow-[0_40px_100px_-30px_rgb(13_148_136/0.35)]">
              <div className="flex h-[520px] flex-col rounded-[2rem] bg-[var(--card)] p-5">
                <div className="mx-auto h-1.5 w-16 rounded-full bg-[var(--fg)]/15" />
                <div className="mt-6 text-xs text-[var(--muted)]">{t.driver.phoneTitle}</div>
                <div key={lang.code} className="animate-in fade-in slide-in-from-bottom-3 mt-4 flex-1 duration-500" dir={lang.code === "ar" || lang.code === "ur" ? "rtl" : "ltr"} lang={lang.code}>
                  <span className="grid size-16 place-items-center rounded-2xl bg-[var(--route)] text-white">
                    <Wrench className="size-8" />
                  </span>
                  <p className="mt-5 text-2xl leading-relaxed font-semibold">{driverText}</p>
                  <div className="mt-4 flex items-center gap-2 text-sm text-[var(--muted)]">
                    <MapPin className="size-4" /> 4.2 km
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="grid size-14 place-items-center rounded-2xl bg-[var(--fg)]/8" aria-label={t.driver.listen}>
                    <Volume2 className="size-6" />
                  </span>
                  <span className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--brand)] text-lg font-semibold text-white">
                    <Check className="size-5" /> {t.driver.ack}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 06 · Compliance */}
      <section id="compliance" data-section="compliance" className="t-light relative py-28 sm:py-36">
        <Container className="grid items-center gap-16 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <Waypoint n="06" label={t.compliance.eyebrow} />
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">{t.compliance.title}</h2>
            <p data-reveal className="mt-6 text-lg leading-relaxed text-[var(--muted)]">{t.compliance.body}</p>
          </div>
          <div data-reveal className="rounded-3xl border border-[var(--line-strong)] bg-[var(--card)] p-6 sm:p-8">
            <div className="flex flex-col items-center gap-8 sm:flex-row">
              <div className="relative size-40 shrink-0">
                <svg viewBox="0 0 160 160" className="size-full -rotate-90">
                  <circle cx="80" cy="80" r="70" fill="none" stroke="var(--fg)" strokeOpacity=".08" strokeWidth="12" />
                  <circle data-gauge cx="80" cy="80" r="70" fill="none" stroke="var(--brand)" strokeWidth="12" strokeLinecap="round" strokeDasharray="440" strokeDashoffset="35" />
                </svg>
                <div className="absolute inset-0 grid place-items-center text-center">
                  <div>
                    <div className="font-display text-4xl font-semibold" dir="ltr"><span data-score>92</span>%</div>
                    <div className="text-xs text-[var(--muted)]">{t.compliance.score}</div>
                  </div>
                </div>
              </div>
              <ul className="w-full space-y-3.5">
                {t.compliance.docs.map((d) => {
                  const color = d.state === "danger" ? "var(--danger)" : d.state === "warn" ? "var(--route)" : "var(--brand)";
                  const pct = d.days < 0 ? 100 : Math.max(8, 100 - (d.days / 60) * 100);
                  return (
                    <li key={d.name}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium">{d.name}</span>
                        <span className="shrink-0 text-xs font-semibold" style={{ color }}>
                          {d.due}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--fg)]/8">
                        <div data-doc-bar className="h-full ltr:origin-left rtl:origin-right rounded-full" style={{ width: `${pct}%`, background: color }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div data-blocked className="mt-7 flex items-start gap-3 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger)]/8 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--danger)] text-white">
                <Ban className="size-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[var(--fg)]/20 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[var(--fg)]" dir="ltr">{t.compliance.blocked.plate}</span>
                  <span className="text-sm font-semibold text-[var(--danger)]">{t.compliance.blocked.reason}</span>
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">{t.compliance.blocked.note}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 07 · Built for Saudi */}
      <section data-section="saudi" className="t-dark relative overflow-hidden py-28 sm:py-36">
        <div className="lp-dots pointer-events-none absolute inset-0" />
        <Container>
          <Waypoint n="07" label={t.saudi.eyebrow} />
          <h2 data-reveal className="font-display max-w-2xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{t.saudi.title}</h2>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.saudi.items.map((it, i) => {
              const Icon = SAUDI_ICON[i];
              return (
                <div key={it.title} data-reveal className="group rounded-2xl border border-[var(--line-strong)] bg-[var(--card)]/80 p-6 backdrop-blur transition hover:border-[var(--route)]/50">
                  <Icon className="size-6 text-[var(--route)]" />
                  <div className="font-display mt-5 text-lg font-semibold">{it.title}</div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{it.body}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* 08 · Who */}
      <section data-section="who" className="t-light relative py-28 sm:py-36">
        <Container>
          <Waypoint n="08" label={t.who.eyebrow} />
          <h2 data-reveal className="font-display max-w-2xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{t.who.title}</h2>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {t.who.items.map((it, i) => {
              const Icon = WHO_ICON[i];
              return (
                <div key={it.title} data-reveal className="relative overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-7">
                  <div className="pointer-events-none absolute -end-10 -top-10 size-36 rounded-full bg-[var(--route)]/15 blur-2xl" />
                  <Icon className="relative size-7 text-[var(--route)]" />
                  <div className="font-display relative mt-6 text-xl font-semibold">{it.title}</div>
                  <p className="relative mt-2 text-sm leading-relaxed text-[var(--muted)]">{it.body}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* 09 · FAQ */}
      <section id="faq" data-section="faq" className="t-light relative border-t border-[var(--line-strong)] py-28 sm:py-32">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Waypoint n="09" label={t.faq.eyebrow} />
            <h2 data-reveal className="font-display text-4xl font-semibold tracking-tight">{t.faq.title}</h2>
          </div>
          <div className="divide-y divide-[var(--line-strong)] border-y border-[var(--line-strong)]">
            {t.faq.items.map((f) => (
              <details key={f.q} data-reveal className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-6 text-lg font-semibold">
                  {f.q}
                  <Plus data-chevron className="size-5 shrink-0 text-[var(--route)] transition-transform duration-300" />
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* 10 · Destination */}
      <section data-section="cta" className="t-dark relative overflow-hidden pt-40 pb-28 text-center">
        <div className="lp-dots pointer-events-none absolute inset-0" />
        <div className="relative z-[2] mx-auto max-w-3xl px-5">
          <div data-pin className="mx-auto flex w-fit flex-col items-center">
            <span className="relative grid size-16 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-[var(--route)]/30" />
              <span data-pin-anchor className="relative grid size-12 place-items-center rounded-full bg-[var(--route)] text-white">
                <MapPin className="size-6" />
              </span>
            </span>
            <span className="mt-3 text-sm font-medium text-[var(--route)]">{t.cta.arrived}</span>
          </div>
          <h2 data-reveal className="font-display mt-10 text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-6xl">{t.cta.title}</h2>
          <p data-reveal className="mt-5 text-lg text-[var(--muted)]">{t.cta.body}</p>
          <div data-reveal className="mt-10">
            <Link href={demo} className="group inline-flex items-center gap-2 rounded-xl lp-grad-bg px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-[rgb(13_148_136/0.3)] transition hover:brightness-110">
              {t.cta.primary}
              <Arrow className="size-5 transition group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <footer className="relative z-[2] mx-auto mt-32 flex max-w-6xl flex-col items-center justify-between gap-6 border-t border-[var(--line)] px-5 pt-8 text-sm text-[var(--muted)] sm:flex-row sm:px-8">
          <div className="flex items-center gap-4">
            <Logo name={appName} className="font-display text-xl" markClassName="size-8" />
            <span className="hidden sm:inline">{t.footer.tagline}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href={demo} className="hover:text-[var(--fg)]">{t.footer.demo}</Link>
            <Link href={`/${locale}/driver/login`} className="hover:text-[var(--fg)]">{t.footer.driverApp}</Link>
            <span>{t.footer.madeBy}</span>
          </div>
        </footer>
        <p className="relative z-[2] mt-6 text-xs text-[var(--muted)]">{t.footer.note}</p>
      </section>
    </div>
  );
}
