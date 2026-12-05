"use client";

import { choiceTileClass } from "@/components/molecules/choice-tile";
import { Button } from "@/components/atoms/button";
import { ChoiceTile } from "@/components/molecules/choice-tile";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, HeartPulse, LifeBuoy, MessageSquareWarning, Phone, Siren, ThumbsUp, Volume2, X } from "lucide-react";
import { Spinner } from "@/components/atoms/spinner";
import { driverSosAnswerAction, driverSosCloseAction, driverSosStartAction } from "@/server/actions";
import type { SafetyAnswer } from "@/db/schema";
import { SAFETY_CHECK_SECONDS, sosSmsBody } from "@/domain/incident/sos";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { fill } from "@/i18n/fill";

// SOS or accident (docs/ux/incidents.md, Flow 5), on the driver's phone.
// SOS, "Accident" in Report a problem, and a hard impact from the tracker
// all open the same loud "Are you OK?" screen with a 60-second countdown.
// No answer counts as "I need help". Calling 911 / 997 is always the
// driver's own tap: Masar never calls by itself.

const SOS_EVENT = "masar:sos";

// Open "Are you OK?" from anywhere in the driver app (the SOS button, the
// Accident tile). Works without a connection: the screen opens first.
export function openSafetyCheck() {
  window.dispatchEvent(new Event(SOS_EVENT));
}

export function SosButton({ label }: { label: string }) {
  // Always visible and at least 48 px tall, the easiest target on the screen.
  return (
    <Button variant="danger" size="lg" onClick={openSafetyCheck} leadingIcon={<Siren />} className="min-h-12 rounded-full px-5 font-semibold shadow-control">
      {label}
    </Button>
  );
}

export type SafetyState = {
  id: string;
  trigger: "sos" | "hard_impact";
  answer: SafetyAnswer | null;
  secondsLeft: number;
  closed: boolean;
  // Someone in the office took it: their name, in the driver's script.
  takenBy: string | null;
  incidentOpen: boolean;
} | null;

type Session = { key: string; id: string | null; trigger: "sos" | "hard_impact"; secondsLeft: number };

export function SafetyCheck({
  state,
  t,
  speechLang,
  rtl,
  sms,
}: {
  state: SafetyState;
  t: DriverDictionary;
  speechLang: string;
  rtl: boolean;
  sms: { to: string; driverName: string; plate: string };
}) {
  // A check started on this phone (SOS / Accident). It may not have reached the server.
  const [local, setLocal] = useState<{ key: string; id: string | null } | null>(null);
  const [answer, setAnswer] = useState<SafetyAnswer | null>(null);
  const [offline, setOffline] = useState(false);
  const [hurtDone, setHurtDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [closedId, setClosedId] = useState<string | null>(null);
  const answeredFor = useRef<string | null>(null);

  useEffect(() => {
    const onSos = () => {
      const key = `local-${Date.now()}`;
      answeredFor.current = null;
      setAnswer(null);
      setOffline(false);
      setHurtDone(false);
      setClosedId(null);
      setLocal({ key, id: null });
      // Register it, so the server still raises it if this phone goes quiet.
      driverSosStartAction()
        .then((r) => setLocal((l) => (l?.key === key ? { ...l, id: r.id } : l)))
        .catch(() => undefined);
    };
    window.addEventListener(SOS_EVENT, onSos);
    return () => window.removeEventListener(SOS_EVENT, onSos);
  }, []);

  // "I'm OK" needs no screen once it's answered (shown only on the phone that answered it).
  const serverOpen = state && !state.closed && state.answer !== "ok" && state.id !== closedId ? state : null;
  const session: Session | null = local
    ? { key: local.key, id: local.id, trigger: "sos", secondsLeft: SAFETY_CHECK_SECONDS }
    : serverOpen
      ? { key: serverOpen.id, id: serverOpen.id, trigger: serverOpen.trigger, secondsLeft: serverOpen.secondsLeft }
      : null;
  const server = session && state && state.id === session.id ? state : null;
  const current = answer ?? server?.answer ?? null;

  // Closed on the phone, still being handled in the office: a slim banner.
  if (!session) {
    if (!state || !state.answer || state.answer === "ok" || !state.incidentOpen) return null;
    return (
      <div dir={rtl ? "rtl" : "ltr"} className="flex items-center gap-2 bg-danger-solid px-4 py-2 text-body-strong text-on-danger">
        <Siren className="icon-size-md shrink-0" />
        {state.takenBy ? fill(t.safety.officeGotIt, { name: state.takenBy }) : t.safety.waiting}
      </div>
    );
  }

  const submit = async (a: SafetyAnswer) => {
    if (answeredFor.current === session.key) return;
    answeredFor.current = session.key;
    setAnswer(a);
    if (!navigator.onLine) {
      if (a !== "ok") setOffline(true);
      return;
    }
    setSending(true);
    try {
      const r = await driverSosAnswerAction({ checkId: session.id, answer: a });
      setLocal((l) => (l?.key === session.key ? { ...l, id: r.id } : l));
    } catch {
      // No way to reach the office: fall back to SMS.
      if (a !== "ok") setOffline(true);
    } finally {
      setSending(false);
    }
  };

  const close = () => {
    const id = session.id;
    setLocal(null);
    setAnswer(null);
    setOffline(false);
    setHurtDone(false);
    setClosedId(id);
    if (id) driverSosCloseAction(id).catch(() => undefined);
  };

  const callButtons = (big: boolean) => (
    <div className="grid gap-3">
      <a
        href="tel:911"
        className={choiceTileClass({ tone: "inverse", fill: big, size: big ? "lg" : "md" })}
      >
        <Phone />
        <span>{t.call911}</span>
      </a>
      <a
        href="tel:997"
        className={choiceTileClass({ tone: "inverse", fill: big, size: big ? "lg" : "md" })}
      >
        <HeartPulse />
        <span>{t.safety.call997}</span>
      </a>
    </div>
  );

  let body: React.ReactNode;
  if (!current) {
    body = (
      <AskScreen
        key={session.key}
        secondsLeft={session.secondsLeft}
        trigger={session.trigger}
        t={t}
        speechLang={speechLang}
        disabled={sending}
        onAnswer={submit}
      />
    );
  } else if (current === "ok") {
    body = (
      <Centered>
        <ThumbsUp className="size-20" />
        <p className="text-heading">{t.safety.okLogged}</p>
      </Centered>
    );
  } else if (offline) {
    body = <OfflineScreen t={t} answer={current} trigger={session.trigger} sms={sms} calls={callButtons(true)} />;
  } else if (current === "hurt" && !hurtDone) {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-5">
        <p className="text-center text-heading">{t.safety.callFirst}</p>
        {callButtons(true)}
        <ChoiceTile tone="inverse" onClick={() => setHurtDone(true)}>
          {t.safety.continue}
        </ChoiceTile>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-5">
        <Centered>
          {sending ? <Spinner size="xl" decorative className="size-16" /> : <LifeBuoy className="size-16" />}
          <p className="text-heading">{sending ? t.safety.sending : t.safety.helpSent}</p>
        </Centered>
        {!sending &&
          (server?.takenBy ? (
            <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-(--color-text-on-danger) p-4 text-center text-heading text-success">
              <CircleCheck className="size-8 shrink-0" />
              {fill(t.safety.officeGotIt, { name: server.takenBy })}
            </p>
          ) : (
            <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-(--color-text-on-danger)/20 p-4 text-center text-subtitle font-normal">
              <Spinner size="lg" decorative />
              {t.safety.waiting}
            </p>
          ))}
        <p className="text-center">{t.safety.officeWillCall}</p>
        {callButtons(false)}
        <p className="text-center text-body opacity-80">{t.najm}</p>
      </div>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={t.safety.areYouOk}
      dir={rtl ? "rtl" : "ltr"}
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-danger-solid text-on-danger [--tile-ink:var(--color-text-danger)]"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-5">
        {current && (
          <Button variant="inverse" size="sm" onClick={close} leadingIcon={<X />} className="self-end rounded-full">
            {t.safety.close}
          </Button>
        )}
        {body}
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col items-center gap-4 py-6 text-center">{children}</div>;
}

// The question itself: loud (read aloud, vibration, a beep), three big
// answers, and a countdown. When it runs out, it answers "I need help".
function AskScreen({
  secondsLeft,
  trigger,
  t,
  speechLang,
  disabled,
  onAnswer,
}: {
  secondsLeft: number;
  trigger: "sos" | "hard_impact";
  t: DriverDictionary;
  speechLang: string;
  disabled: boolean;
  onAnswer: (a: SafetyAnswer) => void;
}) {
  const [deadline] = useState(() => Date.now() + secondsLeft * 1000);
  const [left, setLeft] = useState(secondsLeft);
  const answer = useRef(onAnswer);
  useEffect(() => {
    answer.current = onAnswer;
  }, [onAnswer]);

  useEffect(() => {
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        answer.current("no_answer");
      }
    }, 250);
    return () => clearInterval(id);
  }, [deadline]);

  const spoken = `${t.safety.areYouOk} ${fill(t.safety.answerWithin, { s: String(SAFETY_CHECK_SECONDS) })}`;
  const speak = () => {
    try {
      const u = new SpeechSynthesisUtterance(spoken);
      u.lang = speechLang;
      u.volume = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      // No speech on this phone: the screen and the beep still work.
    }
  };
  const speakRef = useRef(speak);
  useEffect(() => {
    speakRef.current = speak;
  });

  useEffect(() => {
    const alarm = () => {
      speakRef.current();
      navigator.vibrate?.([600, 200, 600, 200, 600]);
      beep();
    };
    alarm();
    const id = setInterval(alarm, 12_000);
    return () => {
      clearInterval(id);
      try {
        window.speechSynthesis.cancel();
      } catch {}
      navigator.vibrate?.(0);
    };
  }, []);

  const pct = Math.max(0, Math.min(1, left / SAFETY_CHECK_SECONDS));
  return (
    <div className="flex flex-1 flex-col gap-5">
      <p className="flex items-center justify-center gap-2 text-body font-semibold [&:lang(en)]:tracking-wide uppercase opacity-90">
        <Siren className="icon-size-md" />
        {trigger === "hard_impact" ? t.safety.impact : t.sos}
      </p>
      <h1 className="text-center text-display leading-tight">{t.safety.areYouOk}</h1>
      <div className="mx-auto grid size-28 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-text-on-danger) ${pct * 360}deg, color-mix(in oklch, var(--color-text-on-danger) 20%, transparent) 0deg)` }}>
        <span className="grid size-24 place-items-center rounded-full bg-danger-solid text-display tabular-nums" aria-live="polite">
          {left}
        </span>
      </div>
      <p className="text-center">{fill(t.safety.answerWithin, { s: String(left) })}</p>
      <div className="mt-auto grid gap-3">
        <ChoiceTile size="lg" tone="inverse" fill disabled={disabled} icon={<HeartPulse />} onClick={() => onAnswer("hurt")}>
          {t.safety.hurt}
        </ChoiceTile>
        <ChoiceTile size="lg" tone="inverse" disabled={disabled} icon={<LifeBuoy />} onClick={() => onAnswer("help")} className="border-thick border-current">
          {t.safety.help}
        </ChoiceTile>
        <ChoiceTile tone="success" fill disabled={disabled} icon={<ThumbsUp />} onClick={() => onAnswer("ok")}>
          {t.safety.ok}
        </ChoiceTile>
        <Button variant="inverse" onClick={speak} leadingIcon={<Volume2 />} className="self-center rounded-full">
          {t.listen}
        </Button>
      </div>
    </div>
  );
}

// No internet: the SOS goes as a text message to the office, written for
// the driver (one tap on Send), and the call buttons still work.
function OfflineScreen({
  t,
  answer,
  trigger,
  sms,
  calls,
}: {
  t: DriverDictionary;
  answer: Exclude<SafetyAnswer, "ok">;
  trigger: "sos" | "hard_impact";
  sms: { to: string; driverName: string; plate: string };
  calls: React.ReactNode;
}) {
  const [where, setWhere] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    // The phone's GPS works without internet.
    navigator.geolocation?.getCurrentPosition(
      (p) => setWhere({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => undefined,
      { timeout: 8000, maximumAge: 60_000 }
    );
  }, []);
  const body = sosSmsBody({ answer, trigger, driverName: sms.driverName, plate: sms.plate, lat: where?.lat, lng: where?.lng });
  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <Centered>
        <MessageSquareWarning className="size-16" />
        <p className="text-heading">{t.safety.noInternet}</p>
      </Centered>
      <a
        href={`sms:${sms.to}?body=${encodeURIComponent(body)}`}
        data-sms-body={body}
        className={choiceTileClass({ size: "lg", tone: "inverse", fill: true })}
      >
        <MessageSquareWarning />
        <span>{t.safety.sendSms}</span>
      </a>
      {calls}
    </div>
  );
}

// Three short beeps. Browsers may block sound until the first tap; the
// voice and vibration are tried too.
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.4;
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.35);
      o.stop(ctx.currentTime + i * 0.35 + 0.2);
    }
    setTimeout(() => ctx.close().catch(() => undefined), 1500);
  } catch {}
}
