"use client";

import { ChoiceTile } from "@/components/molecules/choice-tile";
import { useRef, useState } from "react";
import { Camera, CircleCheck, CircleDot, Fuel, HeartPulse, CircleQuestionMark, Mic, OctagonAlert, Package, Siren, ThumbsDown, ThumbsUp, Truck, type LucideIcon, Wrench } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { driverReportAction } from "@/server/actions";
import type { IssueCategory } from "@/db/schema";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";
import { openSafetyCheck } from "./safety-check";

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
  { key: "accident", icon: Truck },
  { key: "other", icon: CircleQuestionMark },
];
const URGENT: IssueCategory[] = ["police", "medical", "accident"];

type Step = "category" | "details" | "continue" | "sent";

// Diagram D12: icon → photo + voice (optional) → "can you continue?" → sent.
// "Accident" is an emergency, not a report: it opens the same "Are you OK?"
// screen as SOS (docs/ux/incidents.md, Flow 5). Built for a driver who may not read the UI
// language well: icons carry the meaning, and nothing has to be typed.
export function ReportFlow({ t }: { t: DriverDictionary }) {
  const [step, setStep] = useState<Step>("category");
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const [photo, setPhoto] = useState(false);
  const [voice, setVoice] = useState(false);
  const [recording, setRecording] = useState(false);
  const { pending, run: act } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  const pick = (c: IssueCategory) => {
    if (c === "accident") return openSafetyCheck();
    setCategory(c);
    setStep("details");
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
        <CircleCheck className="size-16 icon-success" />
        <p className="text-title">{t.sent}</p>
      </div>
    );
  }

  if (step === "category") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-title">{t.whatsWrong}</h1>
        <div className="grid grid-cols-2 gap-3">
          {CATEGORIES.map(({ key, icon: Icon }) => (
            <ChoiceTile key={key} layout="stack" tone={URGENT.includes(key) ? "danger" : "neutral"} icon={<Icon />} onClick={() => pick(key)}>
              {t.categories[key]}
            </ChoiceTile>
          ))}
        </div>
      </div>
    );
  }

  if (step === "details") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-title">{category && t.categories[category]}</h1>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={() => setPhoto(true)} />
        <ChoiceTile tone={photo ? "success" : "neutral"} icon={photo ? <CircleCheck /> : <Camera />} onClick={() => fileRef.current?.click()} className="h-20">
          {photo ? t.photoTaken : t.photo}
        </ChoiceTile>
        {/* Hold to record: taller, so a thumb finds it without looking. */}
        <ChoiceTile
          tone={recording ? "danger" : voice ? "success" : "neutral"}
          selected={recording}
          icon={voice && !recording ? <CircleCheck /> : <Mic />}
          onPointerDown={startRec}
          onPointerUp={stopRec}
          onPointerLeave={() => recording && stopRec()}
          className={cn("h-24 touch-none", recording && "animate-pulse")}
        >
          {recording ? t.recording : voice ? t.voiceSaved : t.voice}
        </ChoiceTile>
        <Button size="lg" onClick={() => setStep("continue")}>
          {photo || voice ? t.send : t.skip}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-center text-heading">{t.canContinue}</h1>
      <div className="grid grid-cols-2 gap-3">
        <ChoiceTile layout="stack" size="lg" tone="success" disabled={pending} icon={<ThumbsUp />} onClick={() => send(true)}>
          {t.yes}
        </ChoiceTile>
        <ChoiceTile layout="stack" size="lg" tone="danger" disabled={pending} icon={<ThumbsDown />} onClick={() => send(false)}>
          {t.no}
        </ChoiceTile>
      </div>
    </div>
  );
}
