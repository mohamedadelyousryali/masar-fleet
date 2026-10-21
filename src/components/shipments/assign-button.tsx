"use client";

import { Button } from "@/components/atoms/button";
import { assignTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

export function AssignButton({
  tripId,
  vehicleId,
  label,
  primary,
}: {
  tripId: string;
  vehicleId: string;
  label: string;
  primary?: boolean;
}) {
  const { pending, run: act, t } = useAction();
  return (
    <Button
      size="sm"
      variant={primary ? "primary" : "secondary"}
      disabled={pending}
      onClick={() =>
        act(() => assignTripAction(tripId, vehicleId), {
          success: "assigned",
          failure: (r) => t.assign[r.code as keyof typeof t.assign],
        })
      }
    >
      {label}
    </Button>
  );
}
