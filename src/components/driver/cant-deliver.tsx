"use client";

import { useState } from "react";
import { PackageX } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { driverFailAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

type Reason = "customer_closed" | "refused" | "wrong_address" | "no_access";

// "Couldn't deliver": one tap, then one tap for the reason. The shipment goes
// back to the office, which finds another vehicle or cancels it.
export function CantDeliver({ tripId, labels }: { tripId: string; labels: { cantDeliver: string; whyNot: string; failReasons: Record<Reason, string> } }) {
  const [open, setOpen] = useState(false);
  const { pending, run: act } = useAction();
  if (!open)
    return (
      <Button variant="secondary" size="lg" onClick={() => setOpen(true)} className="mt-2 w-full" leadingIcon={<PackageX />}>
        {labels.cantDeliver}
      </Button>
    );
  return (
    <div className="mt-2 rounded-xl border p-3">
      <p className="mb-2 font-medium">{labels.whyNot}</p>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(labels.failReasons) as Reason[]).map((r) => (
          <Button
            key={r}
            variant="secondary"
            size="lg"
            disabled={pending}
            onClick={() => act(() => driverFailAction(tripId, r), { success: "sent" })}
            className="whitespace-normal"
          >
            {labels.failReasons[r]}
          </Button>
        ))}
      </div>
    </div>
  );
}
