"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { sendMessageAction } from "@/server/actions";
import type { TemplateKey } from "@/domain/messages/templates";

// Templates first (translated for the driver), free text second (sent as written).
export function Composer({
  driverId,
  templates,
  labels,
}: {
  driverId: string;
  templates: { key: TemplateKey; label: string; preview: string; rtl: boolean }[];
  labels: { templates: string; freeText: string; placeholder: string; send: string; theyRead: string };
}) {
  const [pending, start] = useTransition();
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState<TemplateKey | null>(null);
  const preview = templates.find((x) => x.key === picked);
  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <p className="text-xs font-medium text-muted-foreground">{labels.templates}</p>
      <div className="flex flex-wrap gap-2">
        {templates.map((x) => (
          <button
            key={x.key}
            type="button"
            onClick={() => setPicked(x.key)}
            className={`rounded-full border px-3 py-1 text-sm ${picked === x.key ? "border-primary bg-primary/10" : "hover:bg-muted"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      {preview && (
        <div className="rounded-lg bg-muted/60 p-3 text-sm">
          <p className="text-xs text-muted-foreground">{labels.theyRead}</p>
          <p dir={preview.rtl ? "rtl" : "ltr"} className="mt-1 text-base">
            {preview.preview}
          </p>
          <Button
            size="sm"
            className="mt-2"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await sendMessageAction(driverId, { templateKey: preview.key });
                setPicked(null);
              })
            }
          >
            {labels.send}
          </Button>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            await sendMessageAction(driverId, { body });
            setBody("");
          });
        }}
      >
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={`${labels.freeText}: ${labels.placeholder}`}
          className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
        />
        <Button type="submit" variant="outline" disabled={pending || !body.trim()}>
          {labels.send}
        </Button>
      </form>
    </div>
  );
}
