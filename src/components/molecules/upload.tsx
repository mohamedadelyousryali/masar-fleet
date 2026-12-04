"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Upload as UploadIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// The one file drop zone (docs/design-system/03-components/molecules/upload.md).
// A dashed box the user drops a file on, or clicks to pick one. The whole box
// is a <label> around a hidden file input, so a click, Enter or Space opens
// the picker. It turns brand while a file is dragged over it.
// - lg: a whole step of an import wizard (CSV of shipments or fuel).
// - md: inside a form (a document's PDF).

export const UPLOAD_SIZES = ["md", "lg"] as const;
export type UploadSize = (typeof UPLOAD_SIZES)[number];

const SIZE: Record<UploadSize, { box: string; over: string; icon: string; title: string; hint: string }> = {
  md: {
    box: "px-4 py-8 text-body text-tertiary hover:bg-neutral-subtle/50",
    over: "border-brand bg-brand-solid/5 text-brand",
    icon: "icon-size-xl",
    title: "",
    hint: "text-caption",
  },
  lg: {
    box: "bg-surface px-6 py-16 text-center hover:bg-neutral-subtle/40",
    over: "border-brand bg-brand-subtle",
    icon: "size-8 icon-tertiary",
    title: "text-body-large font-medium",
    hint: "text-body text-tertiary",
  },
};

export type UploadProps = Omit<ComponentProps<"label">, "onDrop" | "title"> & {
  /** Called with the one file picked or dropped. */
  onFile: (file: File) => void;
  /** File types the picker offers: ".csv,text/csv", "application/pdf,.pdf". */
  accept: string;
  /** What to drop, from the dictionary. */
  title: ReactNode;
  /** The types and size it takes. */
  hint?: ReactNode;
  size?: UploadSize;
  /** The last file was refused: a danger edge. Pair it with an error line under the box. */
  invalid?: boolean;
  /** Props for the hidden file input (a test id). */
  inputProps?: ComponentProps<"input">;
};

export function Upload({ onFile, accept, title, hint, size = "lg", invalid, inputProps, className, ...props }: UploadProps) {
  const [over, setOver] = useState(false);
  const s = SIZE[size];
  return (
    <label
      data-slot="upload"
      data-invalid={invalid || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-medium border-dashed transition-colors outline-none has-focus-visible:focus-ring data-invalid:border-danger/60",
        s.box,
        over && s.over,
        className
      )}
      {...props}
    >
      <UploadIcon className={s.icon} />
      {s.title ? <span className={s.title}>{title}</span> : title}
      {hint && <span className={s.hint}>{hint}</span>}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        {...inputProps}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}
