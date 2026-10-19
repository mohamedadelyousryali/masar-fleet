"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileHeadphone, FileText, Paperclip, X } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { fill } from "@/i18n/fill";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { ACCEPT_FILES, fileSize, fileTypeOk, uploadWoFile } from "@/lib/wo-upload";

type WoFile = { id: string; name: string; type: string; size: number };

// The note written when the order was opened, and its photos, PDFs and
// voice notes (stored in work_order_files). Office users with act can add
// and remove files.
export function WoFiles({
  workOrderId,
  note,
  files,
  canAct,
  mt,
}: {
  workOrderId: string;
  note: string | null;
  files: WoFile[];
  canAct: boolean;
  mt: MaintenanceDictionary;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const tw = mt.wo;

  const add = async (picked: File[]) => {
    setBusy(true);
    const bad: string[] = [];
    for (const f of picked) if (!fileTypeOk(f) || !(await uploadWoFile(workOrderId, f))) bad.push(f.name);
    setFailed(bad);
    setBusy(false);
    router.refresh();
  };
  const remove = async (id: string) => {
    if (!window.confirm(tw.removeFileConfirm)) return;
    setBusy(true);
    await fetch(`/api/wo-files/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="space-y-3" data-testid="wo-files">
      {note && <p className="text-body whitespace-pre-line" dir="auto">{note}</p>}
      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {files.map((f) => {
            const href = `/api/wo-files/${encodeURIComponent(f.id)}`;
            const Icon = f.type.startsWith("audio/") ? FileHeadphone : FileText;
            return (
              <li key={f.id} className="group relative" title={f.name} data-testid="wo-file">
 <a href={href} target="_blank" rel="noreferrer" className="block rounded-md outline-none focus-visible:focus-ring">
                  {f.type.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element -- served from our own route, sized by CSS
                    <img src={href} alt={f.name} loading="lazy" className="size-16 rounded-md border object-cover" />
                  ) : (
                    <span className="flex h-16 w-40 items-center gap-2 rounded-md border bg-neutral-subtle/50 px-2">
                      <Icon className="icon-size-lg shrink-0 icon-tertiary" />
                      <span className="min-w-0 text-caption leading-tight">
                        <span className="block truncate font-medium" dir="auto">{f.name}</span>
                        <span className="block text-tertiary" dir="ltr">{fileSize(f.size)}</span>
                      </span>
                    </span>
                  )}
                </a>
                {canAct && (
                  <button
                    type="button"
                    aria-label={`${tw.removeFile} ${f.name}`}
                    disabled={busy}
                    onClick={() => remove(f.id)}
                    className="absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border bg-surface text-tertiary opacity-0 shadow-control transition-opacity group-hover:opacity-100 hover:text-default focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    <X className="icon-size-xs" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        !note && <p className="text-body text-tertiary">{tw.noFiles}</p>
      )}
      {canAct && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPT_FILES}
            className="hidden"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (picked.length) void add(picked);
            }}
            data-testid="wo-file-input"
          />
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()} data-testid="wo-file-add">
            {busy ? <Spinner size="sm" decorative /> : <Paperclip className="icon-size-sm" />}
            {busy ? tw.uploading : tw.addFile}
          </Button>
          <span className="text-caption text-tertiary">{tw.filesLimit}</span>
        </div>
      )}
      {failed.length > 0 && (
        <p className="text-caption text-danger" role="status">
          {failed.map((n) => fill(tw.uploadFailed, { name: n })).join(" · ")}
        </p>
      )}
    </div>
  );
}
