"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/atoms/input";
import { Field } from "@/components/settings/field";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { cancelShipmentAction } from "@/server/actions";

// Cancel with a reason; the shipment is never deleted.
export function CancelShipment({
  shipmentId,
  t,
}: {
  shipmentId: string;
  t: Dictionary["shipments"]["detail"];
}) {
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);
  const { pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!reason.trim()) return setMissing(true);
        run(() => cancelShipmentAction(shipmentId, reason), {
          success: "done",
        });
      }}
    >
      <Field
        label={t.cancelReason}
        hint={t.cancelHint}
        error={missing ? t.cancelReason : null}
      >
        <Input
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setMissing(false);
          }}
          invalid={missing}
        />
      </Field>
      <div>
        <Button
          type="submit"
          variant="subtle" tone="danger"
          size="sm"
          disabled={pending}
        >
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
