"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/atoms/input";
import { Spinner } from "@/components/atoms/spinner";
import { createServiceWorkOrderAction } from "@/server/planning-actions";
import { useAction } from "@/lib/use-action";

// The suggested day, ready to accept or change, then one click books it at
// the branch workshop (the driver is told where and when).
export function ServiceDueButton({
  vehicleId,
  serviceKey,
  suggested,
  min,
  labels,
}: {
  vehicleId: string;
  serviceKey: string;
  suggested: string;
  min: string;
  labels: { book: string; booking: string; day: string; badDay: string };
}) {
  const { pending, run: act } = useAction();
  const [day, setDay] = useState(suggested);
  return (
    <span className="inline-flex items-center gap-2">
      <Input
        size="sm"
        type="date"
        value={day}
        min={min}
        onChange={(e) => setDay(e.target.value)}
        aria-label={labels.day}
        className="w-auto tabular-nums"
        data-testid="service-day"
      />
      <Button
        size="sm"
        className="h-7"
        disabled={pending || !day}
        onClick={() => act(() => createServiceWorkOrderAction(vehicleId, serviceKey, day), { success: "saved", failure: () => labels.badDay })}
        data-testid="service-book"
      >
        {pending ? <Spinner size="sm" decorative /> : <CalendarCheck className="icon-size-sm" />}
        {pending ? labels.booking : labels.book}
      </Button>
    </span>
  );
}
