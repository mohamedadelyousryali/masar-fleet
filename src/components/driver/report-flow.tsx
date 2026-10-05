"use client";

import { useRef, useState } from "react";
import {
  Camera,
  Car,
  CircleCheck,
  CircleDot,
  Fuel,
  HeartPulse,
  HelpCircle,
  Mic,
  OctagonAlert,
  Package,
  Phone,
  Siren,
  ThumbsDown,
  ThumbsUp,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { driverReportAction } from "@/server/actions";
import type { IssueCategory } from "@/db/schema";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

// The category decides who gets it (domain/incident/routing.ts): the truck
// → Maintenance, the delivery → Dispatcher, police / medical → Ops Manager.
const CATEGORIES: { key: IssueCategory; icon: LucideIcon }[] = [
  { key: "tire", icon: CircleDot },
  { key: "engine", icon: Wrench },
  { key: "brakes", icon: OctagonAlert },
  { key: "fuel_system", icon: Fuel },
  { key: "delivery", icon: Package },
  { key: "police", icon: Siren },
  { key: "medical", icon: HeartPulse },
  { key: "accident", icon: Car },
  { key: "other", icon: HelpCircle },
];
const URGENT: IssueCategory[] = ["police", "medical", "accident"];

type Step = "category" | "safety" | "details" | "continue" | "sent";

// Diagram D12: icon → (accident? safety first) → photo + voice (optional) →
// "can you continue?" → sent. Built for a driver who may not read the UI
// language well: icons carry the meaning, and nothing has to be typed.
export function ReportFlow({ t, startWith }: { t: DriverDictionary; startWith?: IssueCategory }) {
  const [step, setStep] = useState<Step>(startWith === "accident" ? "safety" : "category");
  const [category, setCategory] = useState<IssueCategory | null>(startWith ?? null);
  const [photo, setPhoto] = useState(false);
  const [voice, setVoice] = useState(false);
  const [recording, setRecording] = useState(false);
  const { pending, run: act } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  const pick = (c: IssueCategory) => {
    setCategory(c);
    setStep(c === "accident" ? "safety" : "details");
  };

  // Hold-to-record. The audio stays on the phone in this demo; we record
  // that a voice note exists (a real build would upload it).
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      r.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setVoice(true);
      };
      r.start();
      recorder.current = r;
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };
  const stopRec = () => {
    recorder.current?.stop();
    recorder.current = null;
    setRecording(false);
  };

  const send = (canContinue: boolean) =>
    act(() => driverReportAction({ category: category ?? "other", canContinue, hasPhoto: photo, hasVoiceNote: voice }), {
      onDone: () => setStep("sent"),
    });

  if (step === "sent") {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <CircleCheck className="size-16 text-status-ok" />
        <p className="text-xl font-semibold">{t.sent}</p>
      </div>
    );
  }

  if (step === "category") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">{t.whatsWrong}</h1>
        <div className="grid grid-cols-2 gap-3">
          {CATEGORIES.map(({ key, icon: Icon }) => (
            <button
              key={key}
              onClick={() => pick(key)}
              className={cn(
                "flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border-2 text-lg font-medium",
                URGENT.includes(key) ? "border-status-danger/40 text-status-danger" : "hover:border-primary"
              )}
            >
              <Icon className="size-12" />
              {t.categories[key]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step === "safety") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold text-status-danger">{t.safeFirst}</h1>
        <a href="tel:911" className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-status-danger text-lg font-semibold text-white">
          <Phone className="size-5" />
          {t.call911}
        </a>
        <p className="rounded-xl bg-muted p-3 text-sm">{t.najm}</p>
        <button onClick={() => setStep("details")} className="h-14 rounded-2xl border text-lg">
          {t.report}
        </button>
      </div>
    );
  }

  if (step === "details") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">{category && t.categories[category]}</h1>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={() => setPhoto(true)} />
        <button
          onClick={() => fileRef.current?.click()}
          className={cn("flex h-20 items-center justify-center gap-3 rounded-2xl border-2 text-lg", photo && "border-status-ok text-status-ok")}
        >
          {photo ? <CircleCheck className="size-7" /> : <Camera className="size-7" />}
          {photo ? t.photoTaken : t.photo}
        </button>
        <button
          onPointerDown={startRec}
          onPointerUp={stopRec}
          onPointerLeave={() => recording && stopRec()}
          className={cn(
            "flex h-24 touch-none items-center justify-center gap-3 rounded-2xl border-2 text-lg select-none",
            recording && "animate-pulse border-status-danger bg-status-danger/10 text-status-danger",
            voice && !recording && "border-status-ok text-status-ok"
          )}
        >
          {voice && !recording ? <CircleCheck className="size-7" /> : <Mic className="size-7" />}
          {recording ? t.recording : voice ? t.voiceSaved : t.voice}
        </button>
        <button onClick={() => setStep("continue")} className="h-14 rounded-2xl bg-primary text-lg font-semibold text-primary-foreground">
          {photo || voice ? t.send : t.skip}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-center text-2xl font-semibold">{t.canContinue}</h1>
      <div className="grid grid-cols-2 gap-3">
        <button
          disabled={pending}
          onClick={() => send(true)}
          className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border-2 border-status-ok text-xl font-semibold text-status-ok"
        >
          <ThumbsUp className="size-14" />
          {t.yes}
        </button>
        <button
          disabled={pending}
          onClick={() => send(false)}
          className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border-2 border-status-danger text-xl font-semibold text-status-danger"
        >
          <ThumbsDown className="size-14" />
          {t.no}
        </button>
      </div>
    </div>
  );
}
