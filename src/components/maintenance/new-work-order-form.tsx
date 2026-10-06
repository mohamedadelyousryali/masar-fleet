"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createWorkOrderAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

export function NewWorkOrderForm({
  vehicleId,
  incidentId,
  issueIds,
  defaultTitle,
  workshops,
  locale,
  labels,
}: {
  vehicleId: string;
  incidentId: string | null;
  issueIds: string[];
  defaultTitle: { ar: string; en: string };
  workshops: { id: string; name: string; internal: boolean }[];
  locale: string;
  labels: { titleLabel: string; workshop: string; noWorkshop: string; create: string; internal: string; external: string };
}) {
  const [title, setTitle] = useState(locale === "ar" ? defaultTitle.ar : defaultTitle.en);
  const [ws, setWs] = useState("");
  const { pending, run: act } = useAction();
  return (
    <form
      className="flex max-w-lg flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        // Keep both languages: the typed title replaces the one for the current UI language.
        act(() =>
          createWorkOrderAction({
            vehicleId,
            incidentId,
            issueIds,
            titleAr: locale === "ar" ? title : defaultTitle.ar,
            titleEn: locale === "ar" ? defaultTitle.en : title,
            workshopId: ws || null,
            locale,
          })
        );
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">{labels.titleLabel}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required className="h-9 rounded-lg border bg-background px-3" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">{labels.workshop}</span>
        <select value={ws} onChange={(e) => setWs(e.target.value)} className="h-9 rounded-lg border bg-background px-2" data-testid="new-wo-workshop">
          <option value="">{labels.noWorkshop}</option>
          {workshops.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} · {w.internal ? labels.internal : labels.external}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={pending || !title.trim()} className="self-start" data-testid="new-wo-create">
        {labels.create}
      </Button>
    </form>
  );
}
