"use client";

import { useState } from "react";
import { PackageX } from "lucide-react";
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
      <button onClick={() => setOpen(true)} className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-body-large font-medium">
        <PackageX className="icon-size-lg" />
        {labels.cantDeliver}
      </button>
    );
  return (
    <div className="mt-2 rounded-xl border p-3">
      <p className="mb-2 font-medium">{labels.whyNot}</p>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(labels.failReasons) as Reason[]).map((r) => (
          <button
            key={r}
            disabled={pending}
            onClick={() => act(() => driverFailAction(tripId, r), { success: "sent" })}
            className="min-h-11 rounded-lg bg-neutral-subtle px-2 text-body-strong disabled:opacity-60"
          >
            {labels.failReasons[r]}
          </button>
        ))}
      </div>
    </div>
  );
}
