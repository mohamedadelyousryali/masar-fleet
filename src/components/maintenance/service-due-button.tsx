"use client";

import { useTransition } from "react";
import { Loader2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createServiceWorkOrderAction } from "@/server/planning-actions";

// One click: books the service as a work order at the branch workshop
// (the normal P3 flow) and opens it.
export function ServiceDueButton({
  vehicleId,
  serviceKey,
  locale,
  labels,
}: {
  vehicleId: string;
  serviceKey: string;
  locale: string;
  labels: { create: string; creating: string };
}) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => start(async () => void (await createServiceWorkOrderAction(vehicleId, serviceKey, locale)))}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Wrench className="size-3.5" />}
      {pending ? labels.creating : labels.create}
    </Button>
  );
}
