import { cn } from "@/lib/utils";

// Messages is one card split in two, like any inbox: drivers on the start
// side, the open conversation beside them. It fills the page and each side
// scrolls inside, so the composer never leaves the screen. Below lg one side
// shows at a time: the list on /messages, the thread on /messages/[id].
export function Inbox({ list, children, open }: { list: React.ReactNode; children: React.ReactNode; open: boolean }) {
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border bg-surface">
      <aside className={cn("min-h-0 flex-col border-default laptop:flex laptop:w-80 laptop:shrink-0 laptop:border-e", open ? "hidden" : "flex w-full")}>
        {list}
      </aside>
      <section className={cn("min-h-0 min-w-0 flex-1 flex-col", open ? "flex" : "hidden laptop:flex")}>{children}</section>
    </div>
  );
}
