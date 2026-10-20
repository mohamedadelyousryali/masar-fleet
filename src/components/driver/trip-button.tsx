"use client";

import { useRef } from "react";
import { Camera, Play } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { driverTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

// Start → Delivered. "Delivered" opens the camera for proof of delivery
// (the photo stays on the phone in this demo; we only record that one was taken).
export function TripButton({ tripId, status, labels }: { tripId: string; status: string; labels: { start: string; deliver: string } }) {
  const { pending, run: act } = useAction();
  const file = useRef<HTMLInputElement>(null);
  if (status === "assigned") {
    return (
      <Button
        size="xl"
        loading={pending}
        onClick={() => act(() => driverTripAction(tripId, "in_progress"), { success: "done" })}
        className="w-full"
        leadingIcon={<Play className="rtl:-scale-x-100" />}
      >
        {labels.start}
      </Button>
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
        <Button
          size="xl"
          tone="success"
          loading={pending}
          onClick={() => file.current?.click()}
          className="w-full"
          leadingIcon={<Camera />}
        >
          {labels.deliver}
        </Button>
      </>
    );
  }
  return null;
}
