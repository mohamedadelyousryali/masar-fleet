"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { assignTripAction } from "@/server/actions";

export function AssignButton({ tripId, vehicleId, label, primary }: { tripId: string; vehicleId: string; label: string; primary?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={primary ? "default" : "outline"}
      disabled={pending}
      onClick={() => start(async () => void (await assignTripAction(tripId, vehicleId)))}
    >
      {label}
    </Button>
  );
}
