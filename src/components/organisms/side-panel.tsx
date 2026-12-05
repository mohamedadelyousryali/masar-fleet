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
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { Skeleton } from "@/components/atoms/skeleton";
import { from as fromBreakpoint } from "@/lib/breakpoints"

// A side panel (Fuel, Maintenance) slides in beside the content and back out on close. The table
// keeps the row's full width (see the fuel page), so the panel only covers
// its far edge; the cards above ease narrower with the column.
const PANEL = 420; // default width; the 16px gap is added below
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
  // The trigger just clicked, shown selected before the server answers.
  target: string | null;
  // The panel's width (px); the Maintenance board's panel is wider.
  width: number;
};
const HostCtx = createContext<Host | null>(null);

export function PanelHost({
  hasPanel,
  width = PANEL,
  children,
}: {
  hasPanel: boolean;
  width?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const url = useSearchParams().toString();
  const [pending, setPending] = useState(false);
  // Only good until the URL changes: then the server's `active` takes over.
  const [clicked, setClicked] = useState<{ href: string; url: string } | null>(null);
  const started = useRef<number | null>(null);
  // The real panel arrived: the empty one is done, even if the panel later
  // goes away without a close (its order left the list).
  if (pending && hasPanel) setPending(false);
  const host: Host = {
    open: (href) => {
      if (!hasPanel) {
        started.current = performance.now();
        setPending(true);
      }
      setClicked({ href, url });
      router.push(href, { scroll: false });
    },
    reset: () => {
      started.current = null;
      setPending(false);
      setClicked(null);
    },
    started: () => started.current,
    target: clicked?.url === url ? clicked.href : null,
    width,
  };
  return (
    <HostCtx value={host}>
      {/* A size container: the table stays as wide as the whole row, so an
          open panel covers its far edge (it scrolls) instead of squeezing it. */}
      <div className="@container flex min-h-0 flex-1" style={{ "--panel-w": `${width}px` } as React.CSSProperties}>
        {children}
        {pending && !hasPanel && (
          <PanelShell>
            <SidePanel aria-busy className="gap-3 overflow-y-visible p-4">
              <Skeleton shape="text" textStyle="subtitle" className="w-40" />
              <Skeleton shape="text" className="w-56 max-w-full" />
              <Skeleton radius="lg" className="mt-4 h-24" />
            </SidePanel>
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
  const full = (host?.width ?? PANEL) + 16;

  const motion = () =>
    matchMedia(`${fromBreakpoint("laptop")} and (prefers-reduced-motion: no-preference)`).matches;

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
    if (t0 != null) run(0, full, 520, performance.now() - t0);
    else if (animate.current) run(0, full, 520);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = (href: string) => {
    const go = () => {
      host?.reset();
      router.push(href, { scroll: false });
    };
    if (!motion()) return go();
    run(full, 0, 420).then(go, go);
  };

  return (
    <CloseCtx value={close}>
      <div
        ref={ref}
        className="contents laptop:block laptop:shrink-0 laptop:overflow-hidden"
      >
        {children}
      </div>
    </CloseCtx>
  );
}

// The panel itself: full screen on a phone, a bordered column beside the
// content from laptop up, as wide as the host's --panel-w. It scrolls on its
// own. Put it inside <PanelShell>.
export function SidePanel({ className, ...props }: React.ComponentProps<"aside">) {
  return (
    <aside
      {...props}
      className={cn(
        "fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface laptop:static laptop:z-auto laptop:ms-4 laptop:h-full laptop:w-(--panel-w) laptop:rounded-xl laptop:border",
        className,
      )}
    />
  );
}

// The panel's X: an icon-only ghost button that slides the panel out.
// Corner = pinned to the panel's top corner; otherwise it sits in the flow
// (a header row).
export function SidePanelClose({
  href,
  label,
  corner = false,
  className,
}: {
  href: string;
  label: string;
  corner?: boolean;
  className?: string;
}) {
  return (
    <PanelClose
      href={href}
      scroll={false}
      aria-label={label}
      className={cn(
        buttonVariants({ size: "sm", iconOnly: true, variant: "ghost" }),
        corner && "absolute end-3 top-3",
        className,
      )}
    >
      <X className="icon-size-md" />
    </PanelClose>
  );
}

// A close link that lets the panel slide out before the URL changes.
export function PanelClose(props: React.ComponentProps<typeof Link>) {
  const close = useContext(CloseCtx);
  return (
    <Link prefetch={false}
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        close(String(props.href));
      }}
    />
  );
}


// Opens the panel at once (an empty one slides in while the server answers).
export function usePanelOpen() {
  const router = useRouter();
  const host = useContext(HostCtx);
  return (href: string) =>
    host ? host.open(href) : router.push(href, { scroll: false });
}

// A link that opens the panel in place (a table cell, say); a new tab or a
// modified click still follows the href.
export function PanelLink({ href, ...props }: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  const open = usePanelOpen();
  return (
    <Link
      prefetch={false}
      scroll={false}
      {...props}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        open(href);
      }}
    />
  );
}

// A card (or any block) that opens the panel; the URL carries what is open.
export function PanelTrigger({
  href,
  active,
  label,
  className,
  children,
  ...rest
}: {
  href: string;
  active: boolean;
  label: string;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<"div">, "onClick" | "onKeyDown">) {
  const open = usePanelOpen();
  const target = useContext(HostCtx)?.target;
  const selected = target ? target === href : active;
  const ref = useRef<HTMLDivElement>(null);
  // Once the panel has slid in, keep the open card in view.
  useLayoutEffect(() => {
    if (!selected) return;
    const id = setTimeout(() => ref.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }), 560);
    return () => clearTimeout(id);
  }, [selected]);
  return (
    <div
      {...rest}
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-current={selected || undefined}
      data-selected={selected || undefined}
      onClick={(e) => {
        // Links inside keep their own target.
        if ((e.target as HTMLElement).closest("a")) return;
        open(href);
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(href);
        }
      }}
 className={cn("cursor-pointer outline-none focus-visible:focus-ring", className)}
    >
      {children}
    </div>
  );
}
