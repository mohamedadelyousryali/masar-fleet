"use client";

import { useRef, useTransition } from "react";
import { Camera, Play } from "lucide-react";
import { driverTripAction } from "@/server/actions";

// Start → Delivered. "Delivered" opens the camera for proof of delivery
// (the photo stays on the phone in this demo; we only record that one was taken).
export function TripButton({ tripId, status, labels }: { tripId: string; status: string; labels: { start: string; deliver: string } }) {
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  if (status === "assigned") {
    return (
      <button
        disabled={pending}
        onClick={() => start(async () => void (await driverTripAction(tripId, "in_progress")))}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-60"
      >
        <Play className="size-5 rtl:-scale-x-100" />
        {labels.start}
      </button>
    );
  }
  if (status === "in_progress") {
    return (
      <>
        <input
          ref={file}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={() => start(async () => void (await driverTripAction(tripId, "delivered")))}
        />
        <button
          disabled={pending}
          onClick={() => file.current?.click()}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-status-ok text-lg font-semibold text-white disabled:opacity-60"
        >
          <Camera className="size-5" />
          {labels.deliver}
        </button>
      </>
    );
  }
  return null;
}
