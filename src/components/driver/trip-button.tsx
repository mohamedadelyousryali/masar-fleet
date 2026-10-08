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
          onChange={() => act(() => driverTripAction(tripId, "delivered"), { success: "done" })}
        />
        <button
          disabled={pending}
          onClick={() => file.current?.click()}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-success text-lg font-semibold text-success-foreground disabled:opacity-60"
        >
          <Camera className="size-5" />
          {labels.deliver}
        </button>
      </>
    );
  }
  return null;
}
