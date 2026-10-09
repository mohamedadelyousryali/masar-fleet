"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import {
  askDriverAboutFillAction,
  fillNoteAction,
  fillNotAProblemAction,
  fillWorkOrderAction,
} from "@/server/fuel-panel-actions";

// The panel slides in beside the table and back out on close. The table
// keeps the row's full width (see the fuel page), so the panel only covers
// its far edge; the cards above ease narrower with the column.
const PANEL = 436; // 420 + the 16px gap
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const CloseCtx = createContext<(href: string) => void>(() => {});
const noop = () => () => {};

// Opening waits on the server for the panel's data. So a row click starts
// the slide at once with an empty panel, and the real one takes over the
// same motion where it got to (`started`) when it arrives.
type Host = {
  open: (href: string) => void;
  reset: () => void;
  // When the slide began; cleared on close.
  started: () => number | null;
};
const HostCtx = createContext<Host | null>(null);

export function PanelHost({
  hasPanel,
  children,
}: {
  hasPanel: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const started = useRef<number | null>(null);
  const host: Host = {
    open: (href) => {
      if (!hasPanel) {
        started.current = performance.now();
        setPending(true);
      }
      router.push(href, { scroll: false });
    },
    reset: () => {
      started.current = null;
      setPending(false);
    },
    started: () => started.current,
  };
  return (
    <HostCtx value={host}>
      {/* A size container: the table stays as wide as the whole row, so an
          open panel covers its far edge (it scrolls) instead of squeezing it. */}
      <div className="@container flex min-h-0 flex-1">
        {children}
        {pending && !hasPanel && (
          <PanelShell>
            <aside
              aria-busy
              className="fixed inset-0 z-40 flex flex-col gap-3 bg-background p-4 lg:static lg:z-auto lg:ms-4 lg:h-full lg:w-[420px] lg:rounded-xl lg:border"
            >
              <div className="h-5 w-40 animate-pulse rounded bg-muted" />
              <div className="h-4 w-56 animate-pulse rounded bg-muted" />
              <div className="mt-4 h-24 animate-pulse rounded-lg bg-muted" />
            </aside>
          </PanelShell>
        )}
      </div>
    </HostCtx>
  );
}

export function PanelShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const host = useContext(HostCtx);
  const ref = useRef<HTMLDivElement>(null);
  // False while hydrating a page that loaded with the panel already open.
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const animate = useRef(client);

  const motion = () =>
    matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    ).matches;

  const run = (from: number, to: number, ms: number, at = 0) => {
    const el = ref.current!;
    const inner = el.firstElementChild as HTMLElement;
    const shift = getComputedStyle(el).direction === "rtl" ? -32 : 32;
    const opts = { duration: ms, easing: EASE, fill: "forwards" as const };
    const fade = inner.animate(
      [
        { opacity: from ? 1 : 0, translate: from ? "0" : `${shift}px` },
        { opacity: to ? 1 : 0, translate: to ? "0" : `${shift}px` },
      ],
      opts,
    );
    const grow = el.animate(
      [{ width: `${from}px` }, { width: `${to}px` }],
      opts,
    );
    fade.currentTime = grow.currentTime = at;
    return grow.finished;
  };

  useLayoutEffect(() => {
    // The real panel picks up the empty one's motion.
    const t0 = host?.started();
    if (!motion()) return;
    if (t0 != null) run(0, PANEL, 520, performance.now() - t0);
    else if (animate.current) run(0, PANEL, 520);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = (href: string) => {
    const go = () => {
      host?.reset();
      router.push(href, { scroll: false });
    };
    if (!motion()) return go();
    run(PANEL, 0, 420).then(go, go);
  };

  return (
    <CloseCtx value={close}>
      <div
        ref={ref}
        className="contents lg:block lg:shrink-0 lg:overflow-hidden"
      >
        {children}
      </div>
    </CloseCtx>
  );
}

// A close link that lets the panel slide out before the URL changes.
export function PanelClose(props: React.ComponentProps<typeof Link>) {
  const close = useContext(CloseCtx);
  return (
    <Link
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        close(String(props.href));
      }}
    />
  );
}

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
  const router = useRouter();
  const host = useContext(HostCtx);
  const open = () =>
    host ? host.open(href) : router.push(href, { scroll: false });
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
          <Link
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
