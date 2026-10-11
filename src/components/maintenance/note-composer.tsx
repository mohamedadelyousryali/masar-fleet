"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileAudio, FileText, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Kept small until real storage lands (docs/ux/maintenance.md).
const MAX_FILES = 5;
const MAX_FILE_MB = 10;
const ACCEPT = "image/*,application/pdf,audio/*";

type Labels = {
  placeholder: string;
  attach: string;
  remove: string;
  limit: string;
  drop: string;
};

// One box for what the workshop should know: the words, then the photos and
// files under them, and a quiet bar to attach more (or drop, or paste).
export function NoteComposer({
  id,
  note,
  onNote,
  files,
  onFiles,
  required,
  labels,
}: {
  id: string;
  note: string;
  onNote: (v: string) => void;
  files: File[];
  onFiles: (f: File[]) => void;
  required: boolean;
  labels: Labels;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState(false);
  const full = files.length >= MAX_FILES;

  const add = (picked: File[]) => {
    const ok = picked.filter(
      (f) =>
        f.size <= MAX_FILE_MB * 1024 * 1024 &&
        (/^(image|audio)\//.test(f.type) || f.type === "application/pdf"),
    );
    const next = [...files, ...ok].slice(0, MAX_FILES);
    setRefused(next.length < files.length + picked.length);
    onFiles(next);
  };

  return (
    <div
      className={cn(
        "rounded-lg border bg-background transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/35",
        over && "border-ring bg-primary/5 ring-3 ring-ring/35",
      )}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files") || full) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        add(Array.from(e.dataTransfer.files));
      }}
      data-testid="note-composer"
    >
      <textarea
        id={id}
        value={note}
        onChange={(e) => onNote(e.target.value)}
        onPaste={(e) => {
          const pasted = Array.from(e.clipboardData.files);
          if (!pasted.length) return;
          e.preventDefault();
          add(pasted);
        }}
        rows={3}
        required={required}
        placeholder={over ? labels.drop : labels.placeholder}
        className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-sm outline-none placeholder:text-muted-foreground"
        data-testid="new-wo-note"
      />

      {files.length > 0 && (
        <ul
          className="flex flex-wrap gap-2 px-3 pt-1 pb-2"
          data-testid="note-files"
        >
          {files.map((f, i) => (
            <FileTile
              key={`${f.name}-${f.size}-${i}`}
              file={f}
              remove={labels.remove}
              onRemove={() => onFiles(files.filter((_, j) => j !== i))}
            />
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2 border-t px-1.5 py-1">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={full}
          onClick={() => fileRef.current?.click()}
          className="text-muted-foreground"
          data-testid="note-attach"
        >
          <Paperclip className="size-4" />
          {labels.attach}
        </Button>
        {refused && (
          <span className="text-xs text-danger" role="status">
            {labels.limit}
          </span>
        )}
        <span
          className="ms-auto pe-2 text-xs text-muted-foreground tabular-nums"
          dir="ltr"
        >
          {files.length} / {MAX_FILES}
        </span>
      </div>
    </div>
  );
}

// A photo shows itself; anything else shows its kind, a short name and size.
function FileTile({
  file,
  remove,
  onRemove,
}: {
  file: File;
  remove: string;
  onRemove: () => void;
}) {
  const isImage = file.type.startsWith("image/");
  const url = useMemo(
    () => (isImage ? URL.createObjectURL(file) : null),
    [file, isImage],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  const Icon = file.type.startsWith("audio/") ? FileAudio : FileText;
  const dot = file.name.lastIndexOf(".");
  const ext = dot > 0 ? file.name.slice(dot + 1).toUpperCase() : "";
  const size =
    file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / 1024 / 1024).toFixed(1)} MB`;

  return (
    <li className="group relative" title={file.name}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local blob preview
        <img
          src={url}
          alt={file.name}
          className="size-14 rounded-md border object-cover"
        />
      ) : (
        <div className="flex h-14 w-36 items-center gap-2 rounded-md border bg-muted/50 px-2">
          <Icon className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 text-xs leading-tight">
            <span className="block truncate font-medium" dir="auto">
              {file.name.slice(0, dot > 0 ? dot : undefined)}
            </span>
            <span className="block text-muted-foreground" dir="ltr">
              {[ext, size].filter(Boolean).join(" · ")}
            </span>
          </span>
        </div>
      )}
      <button
        type="button"
        aria-label={`${remove} ${file.name}`}
        onClick={onRemove}
        className="absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border bg-card text-muted-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X className="size-3" />
      </button>
    </li>
  );
}
