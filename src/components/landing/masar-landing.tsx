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
  CircleCheck,
  Clock3,
  Fuel,
  Globe2,
  Languages,
  Plus,
  Receipt,
  ShieldCheck,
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
import { Logo } from "@/components/brand/logo";
import { DispatchCard, EvidenceCard, FuelCard, GroupedCard, MessageCard, ResolvedCard } from "./story-cards";
import { BrowserFrame, ProductTour } from "./product-tour";
import { FuelCalculator } from "./fuel-calculator";
import "./landing.css";
import { from as fromBreakpoint } from "@/lib/breakpoints";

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

const SAUDI_ICON = [Languages, ShieldCheck, Clock3, Globe2, Building2, Receipt];
const WHO_ICON = [Package, Warehouse, HardHat];

const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative z-[2] mx-auto w-full max-w-6xl px-5 tablet:px-8 ${className}`}>{children}</div>
);

// A section's small label above its title.
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2.5 text-sm font-semibold text-[var(--route)] [&:lang(en)]:tracking-wide">
      <span className="size-1.5 rotate-45 lp-grad-bg" />
      {children}
    </div>
  );
}

export function MasarLanding({ locale, t, appName, demoMode }: { locale: Locale; t: LandingCopy; appName: string; demoMode: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;
  const other = locale === "ar" ? "en" : "ar";
  // Outside demo mode there is no passwordless demo: the calls to action sign in.
  const demo = demoMode ? `/${locale}/demo` : `/${locale}/login`;

  // Driver section: the same instruction cycles through five languages,
  // starting with the page's own.
  const [langIdx, setLangIdx] = useState(() => Math.max(0, DRIVER_LANGS.findIndex((l) => l.code === locale)));
  const phoneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = phoneRef.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(() => setLangIdx((i) => (i + 1) % DRIVER_LANGS.length), 2600);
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
        // ——— Hero: text in, then the product rises into place.
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(q("[data-hero]"), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 })
          .fromTo(q("[data-hero-shot]"), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 0.35)
          .fromTo(q("[data-toast]"), { y: 16, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.35 }, 1.1);

        // The screenshot straightens as you scroll into it.
        gsap.fromTo(q("[data-tilt]"), { rotateX: 14, scale: 0.94 }, {
          rotateX: 0,
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: q("[data-tilt]")[0], start: "top 95%", end: "top 25%", scrub: true },
        });

        // ——— Generic reveals.
        ScrollTrigger.batch(q("[data-reveal]"), {
          start: "top 86%",
          once: true,
          onEnter: (els) => gsap.fromTo(els, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out" }),
        });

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
      });

      // ——— The story: pinned and scrubbed on desktop, a plain timeline on mobile.
      mm.add(`${fromBreakpoint("laptop")} and (prefers-reduced-motion: no-preference)`, () => {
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
            end: `+=${n * 60}%`,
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

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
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
  const primaryBtn =
    "group inline-flex items-center gap-2 rounded-xl lp-grad-bg px-6 py-3.5 font-semibold text-white shadow-lg shadow-[color-mix(in_oklch,var(--colors-brand-500)_35%,transparent)] transition hover:brightness-110";

  return (
    <div ref={root} data-anim className="landing relative">
      {/* Nav: white on the ink hero, solid once you scroll. */}
      <header
        data-nav
        className="group/nav fixed inset-x-0 top-0 z-50 text-white transition-colors duration-300 data-[solid]:border-b data-[solid]:border-[var(--ink)]/5 data-[solid]:bg-(--colors-white)/85 data-[solid]:text-[var(--ink)] data-[solid]:backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 tablet:px-8">
          <Link href={`/${locale}`} aria-label={appName} className="shrink-0">
            <Logo name={appName} className="font-display text-xl" markClassName="size-8" />
          </Link>
          <nav className="hidden items-center gap-7 text-sm opacity-80 laptop:flex">
            {(["modules", "story", "driver", "compliance", "faq"] as const).map((k) => (
              <a key={k} href={`#${k}`} className="transition hover:opacity-100">
                {t.nav[k]}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 tablet:gap-2">
            <Link href={`/${other}`} className="rounded-lg px-2.5 py-2 text-sm opacity-80 transition hover:opacity-100">
              {t.nav.language}
            </Link>
            <Link href={`/${locale}/login`} className="hidden rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-current/5 tablet:block">
              {t.nav.signIn}
            </Link>
            {demoMode && (
              <Link href={demo} className="rounded-lg lp-grad-bg px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white transition hover:brightness-110">
                {t.nav.demo}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero: ink, the promise, and the real product. */}
      <section data-section="hero" className="t-ink relative overflow-hidden pt-32 tablet:pt-40">
        <div className="lp-grid" />
        <div className="pointer-events-none absolute -top-40 start-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-(--colors-brand-500)/25 blur-[140px] rtl:translate-x-1/2" />
        <Container className="text-center">
          <div data-hero className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--card)] px-4 py-1.5 text-sm text-[var(--muted)]">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-(--colors-brand-300)/70" />
              <span className="relative size-2 rounded-full bg-(--colors-brand-300)" />
            </span>
            {t.hero.eyebrow}
          </div>
          <h1 className="font-display mx-auto mt-7 max-w-4xl text-[2.5rem] leading-[1.15] font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-6xl tablet:leading-[1.08] laptop:text-7xl">
            <span data-hero className="block">{t.hero.title[0]}</span>
            <span data-hero className="block bg-gradient-to-r from-(--colors-brand-200) to-(--colors-brand-400) bg-clip-text text-transparent">{t.hero.title[1]}</span>
          </h1>
          <p data-hero className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-pretty text-[var(--muted)] tablet:text-xl">{t.hero.subtitle}</p>
          <div data-hero className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href={demo} className={primaryBtn}>
              {t.hero.primary}
              <Arrow className="size-4 transition group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
            <a href="#modules" className="rounded-xl border border-[var(--line-strong)] px-6 py-3.5 font-medium transition hover:bg-[var(--card)]">
              {t.hero.secondary}
            </a>
          </div>
          <ul data-hero className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
            {t.hero.chips.map((c) => (
              <li key={c} className="flex items-center gap-2">
                <Check className="icon-size-sm text-(--colors-brand-300)" /> {c}
              </li>
            ))}
          </ul>
        </Container>

        {/* The product, tilted back, straightening as you scroll. */}
        <div className="relative z-[2] mx-auto mt-16 max-w-6xl px-3 tablet:mt-20 tablet:px-8 [perspective:1600px]">
          <div data-hero-shot className="relative">
            <div data-tilt className="origin-top [transform-style:preserve-3d]">
              <BrowserFrame src={`/landing/incidents-${locale}.webp`} alt={t.hero.shot} url="masar.app/incidents" priority />
            </div>
            {/* Two moments from the incident's life, floating over the screen. */}
            <div className="pointer-events-none absolute inset-x-0 top-[18%] hidden laptop:block" aria-hidden>
              {t.hero.toasts.map((toast, i) => (
                <div
                  key={toast.k}
                  data-toast
                  className={`absolute flex w-72 items-start gap-3 rounded-2xl border border-(--colors-brand-950)/8 bg-(--colors-white) p-4 text-start text-(--colors-brand-950) shadow-2xl ${
                    i === 0 ? "-start-8 top-0" : "-end-8 top-40"
                  }`}
                >
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-white ${i === 0 ? "bg-(--colors-amber-500)" : "lp-grad-bg"}`}>
                    {i === 0 ? <Fuel className="icon-size-md" /> : <CircleCheck className="icon-size-md" />}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{toast.title}</span>
                    <span className="mt-0.5 block text-xs text-(--colors-brand-950)/60">{toast.meta}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* The ink fades into the next section under the screenshot. */}
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-(--colors-brand-50)" />
      </section>

      {/* Problem, with the numbers behind it. */}
      <section data-section="problem" className="t-dark relative overflow-hidden pt-20 pb-24 tablet:pt-28 tablet:pb-32">
        <Container className="grid gap-12 laptop:grid-cols-[1fr_1.2fr] laptop:items-end">
          <div>
            <Eyebrow>{t.problem.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-5xl">{t.problem.title}</h2>
          </div>
          <p data-reveal className="text-lg leading-relaxed text-[var(--muted)]">{t.problem.body}</p>
        </Container>
        <Container className="mt-14">
          <div className="grid gap-4 tablet:grid-cols-3">
            {t.problem.stats.map((st) => (
              <div key={st.n} data-reveal className="rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-7">
                <div className="font-display w-fit text-5xl font-semibold lp-grad-text" dir="ltr">{st.n}</div>
                <div className="mt-3 leading-relaxed text-[var(--muted)]">{st.l}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--muted)]">{t.problem.source}</p>
        </Container>
      </section>

      {/* Product tour: real screens, one module at a time. */}
      <section id="modules" data-section="tour" className="t-light relative overflow-hidden py-24 tablet:py-32">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>{t.tour.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-5xl">{t.tour.title}</h2>
            <p data-reveal className="mt-5 text-lg leading-relaxed text-[var(--muted)]">{t.tour.body}</p>
          </div>
          <div data-reveal className="mt-12">
            <ProductTour t={t.tour} locale={locale} />
          </div>
        </Container>
      </section>

      {/* Story (pinned) */}
      <section id="story" data-section="story" className="t-dark relative z-[3]">
        <div data-story-pin className="relative overflow-hidden py-24 laptop:flex laptop:h-svh laptop:items-center laptop:py-0">
          <div className="lp-glows" style={{ "--ax": "90%", "--ay": "8%", "--bx": "6%", "--by": "92%" } as React.CSSProperties} />
          <Container>
            <Eyebrow>{s.eyebrow}</Eyebrow>
            <div className="grid gap-12 laptop:grid-cols-[1fr_1.1fr] laptop:gap-16">
              <div>
                <h2 data-reveal className="font-display text-4xl leading-tight font-semibold [&:lang(en)]:tracking-tight tablet:text-5xl">{s.title}</h2>
                <ol className="relative mt-10 space-y-5 laptop:space-y-4">
                  <span className="absolute inset-y-2 start-[5px] w-px bg-[var(--line-strong)]" />
                  <span data-rail className="absolute inset-y-2 start-[5px] hidden w-0.5 origin-top rounded-full bg-gradient-to-b from-(--colors-brand-800) via-(--colors-brand-600) to-(--colors-brand-500) laptop:block" />
                  {s.steps.map((st, i) => (
                    <li key={st.t} data-step className="relative ps-8">
                      <span data-step-dot className="absolute start-0 top-1.5 size-[11px] rotate-45 rounded-2xs border border-[var(--route)] bg-[var(--bg)] transition" />
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-xs text-[var(--route)]" dir="ltr">{st.t}</span>
                        <span className="font-semibold">{st.title}</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)] laptop:max-w-md">{st.body}</p>
                      {/* On mobile each card sits under its step. */}
                      <div data-reveal className="mt-4 laptop:hidden">{storyCards[i]}</div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="relative hidden laptop:block">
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

      {/* Fuel calculator: ink, interactive. */}
      <section data-section="calc" className="t-ink relative overflow-hidden py-24 tablet:py-32">
        <div className="lp-grid" />
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>{t.calc.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-5xl">{t.calc.title}</h2>
            <p data-reveal className="mt-5 text-lg leading-relaxed text-[var(--muted)]">{t.calc.body}</p>
          </div>
          <div data-reveal className="mt-12">
            <FuelCalculator t={t.calc} locale={locale} />
          </div>
        </Container>
      </section>

      {/* Driver app */}
      <section id="driver" data-section="driver" className="t-light relative overflow-hidden py-24 tablet:py-32">
        <div className="lp-glows" style={{ "--ax": "12%", "--ay": "12%", "--bx": "88%", "--by": "88%" } as React.CSSProperties} />
        <Container className="grid items-center gap-16 laptop:grid-cols-2">
          <div>
            <Eyebrow>{t.driver.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold [&:lang(en)]:tracking-tight text-balance tablet:text-5xl">{t.driver.title}</h2>
            <p data-reveal className="mt-6 text-lg leading-relaxed text-[var(--muted)]">{t.driver.body}</p>
            <ul className="mt-8 grid gap-3 tablet:grid-cols-2">
              {t.driver.features.map((f) => (
                <li key={f} data-reveal className="flex items-center gap-3 rounded-xl border border-[var(--line-strong)] px-4 py-3 text-sm">
                  <span className="size-1.5 rotate-45 lp-grad-bg" /> {f}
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
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${i === langIdx ? "border-transparent lp-grad-bg text-white" : "border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--fg)]"}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="w-[290px] rounded-[2.6rem] border border-[var(--line-strong)] bg-(--colors-brand-950) p-3 shadow-[0_40px_100px_-30px_color-mix(in_oklch,var(--colors-brand-600)_35%,transparent)]">
              <div className="flex h-[520px] flex-col rounded-[2rem] bg-[var(--card)] p-5">
                <div className="mx-auto h-1.5 w-16 rounded-full bg-[var(--fg)]/20" />
                <div className="mt-6 text-xs text-[var(--muted)]">{t.driver.phoneTitle}</div>
                <div key={lang.code} className="animate-in fade-in slide-in-from-bottom-3 mt-4 flex-1 duration-500" dir={lang.code === "ar" || lang.code === "ur" ? "rtl" : "ltr"} lang={lang.code}>
                  <span className="lp-icon size-16 rounded-2xl">
                    <Wrench className="size-8" />
                  </span>
                  <p className="mt-5 text-2xl leading-relaxed font-semibold">{driverText}</p>
                  <div className="mt-4 flex items-center gap-2 text-sm text-[var(--muted)]">
                    <MapPin className="icon-size-md" /> 4.2 km
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="grid size-14 place-items-center rounded-2xl bg-[var(--fg)]/10" aria-label={t.driver.listen}>
                    <Volume2 className="icon-size-xl" />
                  </span>
                  <span className="flex flex-1 items-center justify-center gap-2 rounded-2xl lp-grad-bg text-lg font-semibold text-white">
                    <Check className="icon-size-lg" /> {t.driver.ack}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Compliance */}
      <section id="compliance" data-section="compliance" className="t-dark relative overflow-hidden py-24 tablet:py-32">
        <div className="lp-glows" style={{ "--ax": "15%", "--ay": "30%", "--bx": "90%", "--by": "90%" } as React.CSSProperties} />
        <Container className="grid items-center gap-16 laptop:grid-cols-[1fr_1.1fr]">
          <div>
            <Eyebrow>{t.compliance.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl leading-tight font-semibold [&:lang(en)]:tracking-tight text-balance tablet:text-5xl">{t.compliance.title}</h2>
            <p data-reveal className="mt-6 text-lg leading-relaxed text-[var(--muted)]">{t.compliance.body}</p>
          </div>
          <div data-reveal className="rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-6 tablet:p-8">
            <div className="flex flex-col items-center gap-8 tablet:flex-row">
              <div className="relative size-40 shrink-0">
                <svg viewBox="0 0 160 160" className="size-full -rotate-90">
                  <defs>
                    <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="var(--colors-brand-800)" />
                      <stop offset="0.5" stopColor="var(--colors-brand-600)" />
                      <stop offset="1" stopColor="var(--colors-brand-500)" />
                    </linearGradient>
                  </defs>
                  <circle cx="80" cy="80" r="70" fill="none" stroke="var(--fg)" strokeOpacity=".08" strokeWidth="12" />
                  <circle data-gauge cx="80" cy="80" r="70" fill="none" stroke="url(#gauge-grad)" strokeWidth="12" strokeLinecap="round" strokeDasharray="440" strokeDashoffset="35" />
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
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--fg)]/10">
                        <div data-doc-bar className="h-full ltr:origin-left rtl:origin-right rounded-full" style={{ width: `${pct}%`, background: color }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div data-blocked className="mt-7 flex items-start gap-3 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--danger)] text-white">
                <Ban className="icon-size-lg" />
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

      {/* Built for Saudi, and who it's for. */}
      <section data-section="saudi" className="t-light relative overflow-hidden py-24 tablet:py-32">
        <Container>
          <div className="grid gap-12 laptop:grid-cols-[1fr_2fr]">
            <div>
              <Eyebrow>{t.saudi.eyebrow}</Eyebrow>
              <h2 data-reveal className="font-display text-4xl leading-tight font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-5xl">{t.saudi.title}</h2>
            </div>
            <div className="grid gap-x-8 gap-y-8 tablet:grid-cols-2">
              {t.saudi.items.map((it, i) => {
                const Icon = SAUDI_ICON[i];
                return (
                  <div key={it.title} data-reveal className="flex gap-4">
                    <span className="lp-icon size-11 shrink-0 rounded-xl"><Icon className="icon-size-lg" /></span>
                    <div>
                      <div className="font-display text-lg font-semibold">{it.title}</div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{it.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-20 rounded-3xl border border-[var(--line-strong)] bg-(--colors-brand-50) p-6 tablet:p-10">
            <div className="flex flex-col gap-2 tablet:flex-row tablet:items-baseline tablet:justify-between">
              <h3 data-reveal className="font-display text-2xl font-semibold [&:lang(en)]:tracking-tight tablet:text-3xl">{t.who.title}</h3>
              <span className="text-sm font-semibold text-[var(--route)]">{t.who.eyebrow}</span>
            </div>
            <div className="mt-8 grid gap-4 tablet:grid-cols-3">
              {t.who.items.map((it, i) => {
                const Icon = WHO_ICON[i];
                return (
                  <div key={it.title} data-reveal className="rounded-2xl bg-(--colors-white) p-6 shadow-sm">
                    <Icon className="icon-size-xl text-[var(--route)]" />
                    <div className="font-display mt-4 text-lg font-semibold">{it.title}</div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{it.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section id="faq" data-section="faq" className="t-light relative border-t border-[var(--line-strong)] py-28 tablet:py-32">
        <Container className="grid gap-12 laptop:grid-cols-[1fr_1.6fr]">
          <div>
            <Eyebrow>{t.faq.eyebrow}</Eyebrow>
            <h2 data-reveal className="font-display text-4xl font-semibold [&:lang(en)]:tracking-tight">{t.faq.title}</h2>
          </div>
          <div className="divide-y divide-[var(--line-strong)] border-y border-[var(--line-strong)]">
            {t.faq.items.map((f) => (
              <details key={f.q} data-reveal className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-6 text-lg font-semibold">
                  {f.q}
                  <Plus data-chevron className="icon-size-lg shrink-0 text-[var(--route)] transition-transform duration-300" />
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* Close: ink. */}
      <section data-section="cta" className="t-ink relative overflow-hidden pt-28 pb-12 tablet:pt-36">
        <div className="lp-grid" />
        <div className="pointer-events-none absolute -bottom-40 start-1/2 h-[420px] w-[800px] -translate-x-1/2 rounded-full bg-(--colors-brand-500)/25 blur-[140px] rtl:translate-x-1/2" />
        <div className="relative z-[2] mx-auto max-w-3xl px-5 text-center">
          <h2 data-reveal className="font-display text-4xl leading-tight font-semibold text-balance [&:lang(en)]:tracking-tight tablet:text-6xl">{t.cta.title}</h2>
          <p data-reveal className="mt-5 text-lg text-[var(--muted)]">{t.cta.body}</p>
          <div data-reveal className="mt-10">
            <Link href={demo} className={`${primaryBtn} px-8 py-4 text-lg`}>
              {t.cta.primary}
              <Arrow className="size-5 transition group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <footer className="relative z-[2] mx-auto mt-28 flex max-w-6xl flex-col items-center justify-between gap-6 border-t border-[var(--line)] px-5 pt-8 text-sm text-[var(--muted)] tablet:flex-row tablet:px-8">
          <div className="flex items-center gap-4">
            <Logo name={appName} className="font-display text-xl text-white" markClassName="size-8" />
            <span className="hidden tablet:inline">{t.footer.tagline}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            {demoMode && <Link href={demo} className="hover:text-[var(--fg)]">{t.footer.demo}</Link>}
            <Link href={`/${locale}/driver/login`} className="hover:text-[var(--fg)]">{t.footer.driverApp}</Link>
            <span>{t.footer.madeBy}</span>
          </div>
        </footer>
        <p className="relative z-[2] mt-6 text-center text-xs text-[var(--muted)]">{t.footer.note}</p>
      </section>
    </div>
  );
}
