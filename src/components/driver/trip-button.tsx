"use client";

import { useRef } from "react";
import { Camera, Play } from "lucide-react";
import { driverTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

// Start → Delivered. "Delivered" opens the camera for proof of delivery
// (the photo stays on the phone in this demo; we only record that one was taken).
export function TripButton({ tripId, status, labels }: { tripId: string; status: string; labels: { start: string; deliver: string } }) {
  const { pending, run: act } = useAction();
  const file = useRef<HTMLInputElement>(null);
  if (status === "assigned") {
    return (
      <button
        disabled={pending}
        onClick={() => act(() => driverTripAction(tripId, "in_progress"), { success: "done" })}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-solid text-lg font-semibold text-on-brand disabled:opacity-60"
      >
        <Play className="icon-size-lg rtl:-scale-x-100" />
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
          onChange={() => act(() => driverTripAction(tripId, "delivered"), { success: "done" })}
        />
        <button
          disabled={pending}
          onClick={() => file.current?.click()}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-success-solid text-lg font-semibold text-on-success disabled:opacity-60"
        >
          <Camera className="icon-size-lg" />
          {labels.deliver}
        </button>
      </>
    );
  }
  return null;
}
