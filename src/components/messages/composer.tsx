"use client";

import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { FilterChip } from "@/components/atoms/filter-chip";
import { Input } from "@/components/atoms/input";
import { sendMessageAction } from "@/server/actions";
import type { TemplateKey } from "@/domain/messages/templates";
import { useAction } from "@/lib/use-action";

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
  const { pending, run: act } = useAction();
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState<TemplateKey | null>(null);
  const preview = templates.find((x) => x.key === picked);
  return (
    <div className="flex flex-col gap-2 border-t bg-surface px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-caption text-tertiary">{labels.templates}</span>
        <div className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {templates.map((x) => (
            <FilterChip key={x.key} active={picked === x.key} onClick={() => setPicked(picked === x.key ? null : x.key)}>
              {x.label}
            </FilterChip>
          ))}
        </div>
      </div>
      {preview && (
        <div className="flex items-end gap-3 rounded-lg border bg-neutral-subtle/40 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-caption text-tertiary">{labels.theyRead}</p>
            <p dir={preview.rtl ? "rtl" : "ltr"} className="mt-1 text-body leading-relaxed">
              {preview.preview}
            </p>
          </div>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              act(() => sendMessageAction(driverId, { templateKey: preview.key }), { success: "sent", onDone: () => setPicked(null) })
            }
            leadingIcon={<SendHorizontal className="rtl:rotate-180" />}
          >
            {labels.send}
          </Button>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          act(() => sendMessageAction(driverId, { body }), { success: "sent", onDone: () => setBody("") });
        }}
      >
        <Input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={labels.freeText}
          aria-label={labels.placeholder}
          className="flex-1"
        />
        <Button type="submit" iconOnly disabled={pending || !body.trim()} aria-label={labels.send} title={labels.send}>
          <SendHorizontal className="rtl:rotate-180" />
        </Button>
      </form>
    </div>
  );
}
