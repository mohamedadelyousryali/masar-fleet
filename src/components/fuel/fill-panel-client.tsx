"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Download,
  MessageCircle,
  StickyNote,
  Wrench,
  CircleCheck,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { CloseReason } from "@/db/schema";
import { buildXlsx, saveBlob, type Cell } from "@/lib/xlsx";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { usePanelOpen } from "@/components/ui/side-panel";
import {
  askDriverAboutFillAction,
  fillNoteAction,
  fillNotAProblemAction,
  fillWorkOrderAction,
} from "@/server/fuel-panel-actions";

export { PanelClose, PanelHost, PanelShell } from "@/components/ui/side-panel";

const field = "w-full rounded-lg border bg-background px-3 py-2 text-sm";

// A flagged row opens the side panel; the URL carries it (?fill=<id>).
export function FillRow({
  href,
  active,
  label,
  className,
  children,
}: {
  href: string;
  active: boolean;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const openPanel = usePanelOpen();
  const open = () => openPanel(href);
  return (
    <tr
      tabIndex={0}
      aria-label={label}
      aria-current={active || undefined}
      onClick={(e) => {
        // Links inside the row (the plate) keep their own target.
        if ((e.target as HTMLElement).closest("a")) return;
        open();
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter") open();
      }}
      className={cn(
        "cursor-pointer outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
        active && "bg-muted hover:bg-muted",
      )}
    >
      {children}
    </tr>
  );
}

export function ExportButton({
  rows,
  rtl,
  fileName,
  label,
}: {
  rows: Cell[][];
  rtl: boolean;
  fileName: string;
  label: string;
}) {
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() =>
        saveBlob(
          buildXlsx([{ name: fileName.slice(0, 31), rows }], { rtl }),
          `${fileName}.xlsx`,
        )
      }
    >
      <Download className="size-4" />
      {label}
    </Button>
  );
}

export type ActionLabels = {
  contact: string;
  workOrder: string;
  notProblem: string;
  note: string;
  notePlaceholder: string;
  saveNote: string;
  whyNot: string;
  noteOptional: string;
  closeIt: string;
  woTitle: string;
  woOpen: string;
  cancel: string;
  reasons: Record<CloseReason, string>;
};

type Form = "none" | "notProblem" | "note" | "workOrder";

// The four things to do with a fill. Contact opens the chat in the panel;
// the others unfold a small form right here.
export function FillActions({
  txId,
  locale,
  chatHref,
  canContact,
  canClose,
  woTitle,
  labels,
}: {
  txId: string;
  locale: string;
  chatHref: string;
  canContact: boolean;
  canClose: boolean;
  woTitle: string;
  labels: ActionLabels;
}) {
  const [form, setForm] = useState<Form>("none");
  const { pending, run } = useAction();
  const done = () => setForm("none");
  const toggle = (f: Form) => setForm((x) => (x === f ? "none" : f));

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        {canContact ? (
          <Link prefetch={false}
            href={chatHref}
            scroll={false}
            className={buttonVariants({ size: "sm" })}
          >
            <MessageCircle className="size-4" />
            {labels.contact}
          </Link>
        ) : (
          <Button size="sm" disabled>
            <MessageCircle className="size-4" />
            {labels.contact}
          </Button>
        )}
        <Button
          size="sm"
          variant={form === "workOrder" ? "secondary" : "outline"}
          disabled={!canClose}
          onClick={() => toggle("workOrder")}
        >
          <Wrench className="size-4" />
          {labels.workOrder}
        </Button>
        <Button
          size="sm"
          variant={form === "notProblem" ? "secondary" : "outline"}
          disabled={!canClose}
          onClick={() => toggle("notProblem")}
        >
          <CircleCheck className="size-4" />
          {labels.notProblem}
        </Button>
        <Button
          size="sm"
          variant={form === "note" ? "secondary" : "outline"}
          onClick={() => toggle("note")}
        >
          <StickyNote className="size-4" />
          {labels.note}
        </Button>
      </div>

      {form === "notProblem" && (
        <NotProblemForm
          txId={txId}
          labels={labels}
          pending={pending}
          run={run}
          onDone={done}
        />
      )}
      {form === "note" && (
        <NoteForm
          txId={txId}
          labels={labels}
          pending={pending}
          run={run}
          onDone={done}
        />
      )}
      {form === "workOrder" && (
        <WorkOrderForm
          txId={txId}
          locale={locale}
          initial={woTitle}
          labels={labels}
          pending={pending}
          run={run}
          onDone={done}
        />
      )}
    </div>
  );
}

type Run = ReturnType<typeof useAction>["run"];
type FormProps = {
  txId: string;
  labels: ActionLabels;
  pending: boolean;
  run: Run;
  onDone: () => void;
};

function NotProblemForm({ txId, labels, pending, run, onDone }: FormProps) {
  const [reason, setReason] = useState<CloseReason | null>(null);
  const [note, setNote] = useState("");
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (reason)
          run(() => fillNotAProblemAction(txId, reason, note), {
            success: "done",
            onDone,
          });
      }}
    >
      <p className="text-sm font-medium">{labels.whyNot}</p>
      <div role="radiogroup" className="flex flex-col gap-1.5">
        {(Object.keys(labels.reasons) as CloseReason[]).map((r) => (
          <label key={r} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="reason"
              checked={reason === r}
              onChange={() => setReason(r)}
              className="accent-primary"
            />
            {labels.reasons[r]}
          </label>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder={labels.noteOptional}
        className={field}
      />
      <Buttons
        submit={labels.closeIt}
        cancel={labels.cancel}
        disabled={!reason || pending}
        onCancel={onDone}
      />
    </form>
  );
}

function NoteForm({ txId, labels, pending, run, onDone }: FormProps) {
  const [note, setNote] = useState("");
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => fillNoteAction(txId, note), { success: "saved", onDone });
      }}
    >
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        required
        autoFocus
        placeholder={labels.notePlaceholder}
        className={field}
      />
      <Buttons
        submit={labels.saveNote}
        cancel={labels.cancel}
        disabled={!note.trim() || pending}
        onCancel={onDone}
      />
    </form>
  );
}

function WorkOrderForm({
  txId,
  locale,
  initial,
  labels,
  pending,
  run,
  onDone,
}: FormProps & { locale: string; initial: string }) {
  const [title, setTitle] = useState(initial);
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => fillWorkOrderAction(txId, title, locale));
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">{labels.woTitle}</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className={cn(field, "h-9 py-0")}
        />
      </label>
      <Buttons
        submit={labels.woOpen}
        cancel={labels.cancel}
        disabled={!title.trim() || pending}
        onCancel={onDone}
      />
    </form>
  );
}

function Buttons({
  submit,
  cancel,
  disabled,
  onCancel,
}: {
  submit: string;
  cancel: string;
  disabled: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" size="sm" disabled={disabled}>
        {submit}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        {cancel}
      </Button>
    </div>
  );
}

// The chat's composer. The first message comes drafted: sent unchanged it
// goes as the reason's template, translated for the driver; once edited it
// goes as written.
export function FillComposer({
  txId,
  draft,
  preview,
  labels,
}: {
  txId: string;
  draft: string | null;
  preview: { text: string; rtl: boolean } | null;
  labels: {
    placeholder: string;
    send: string;
    theyRead: string;
    edited: string;
  };
}) {
  const [text, setText] = useState(draft ?? "");
  const { pending, run } = useAction();
  const asTemplate = draft !== null && text === draft;
  return (
    <form
      className="flex flex-col gap-2 border-t pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            askDriverAboutFillAction(txId, asTemplate ? {} : { body: text }),
          { success: "sent", onDone: () => setText("") },
        );
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder={labels.placeholder}
        className={field}
      />
      {asTemplate && preview ? (
        <div className="rounded-lg bg-muted/60 px-3 py-2 text-xs">
          <p className="text-muted-foreground">{labels.theyRead}</p>
          <p dir={preview.rtl ? "rtl" : "ltr"} className="mt-1">
            {preview.text}
          </p>
        </div>
      ) : (
        draft !== null &&
        text.trim() && (
          <p className="text-xs text-muted-foreground">{labels.edited}</p>
        )
      )}
      <Button
        type="submit"
        size="sm"
        className="self-end"
        disabled={!text.trim() || pending}
      >
        {labels.send}
      </Button>
    </form>
  );
}
