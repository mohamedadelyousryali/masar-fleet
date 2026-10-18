"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, FileChartColumnIncreasing, Lock, Ellipsis, Users, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/atoms/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/molecules/dropdown-menu";
import { inputClass } from "@/components/settings/field";
import { fill } from "@/i18n/fill";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { deleteReportAction, renameReportAction, shareReportAction } from "@/server/report-actions";

export type SavedItem = {
  id: string;
  name: string;
  source: string;
  owner: string;
  updated: string;
  shared: boolean;
  href: string;
  canDelete: boolean;
};

type Labels = ReportBuilderDictionary["saved"] & { errors: ReportBuilderDictionary["errors"]; newReport: string };

// The Saved tab (docs/ux/reports.md, Flow 4): my reports, then the ones
// others shared. Opening one goes to the builder with its settings.
export function SavedList({ mine, shared, newHref, labels }: { mine: SavedItem[]; shared: SavedItem[]; newHref: string; labels: Labels }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{labels.mine}</CardTitle>
          <CardDescription>{fill(labels.count, { n: String(mine.length) })}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {mine.length === 0 ? (
            <Empty text={labels.emptyMine} action={<Link prefetch={false} href={newHref} className={buttonVariants({ size: "sm" })}>{labels.newReport}</Link>} />
          ) : (
            <Rows items={mine} owned labels={labels} />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{labels.shared}</CardTitle>
          <CardDescription>{fill(labels.count, { n: String(shared.length) })}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">{shared.length === 0 ? <Empty text={labels.emptyShared} /> : <Rows items={shared} labels={labels} />}</CardContent>
      </Card>
    </div>
  );
}

function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center gap-3 border-t px-4 py-10 text-center">
      <FileChartColumnIncreasing className="icon-size-xl icon-tertiary" />
      <p className="max-w-md text-body text-tertiary">{text}</p>
      {action}
    </div>
  );
}

function Rows({ items, owned, labels }: { items: SavedItem[]; owned?: boolean; labels: Labels }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-body" data-testid={owned ? "saved-mine" : "saved-shared"}>
        <thead className="bg-neutral-subtle text-tertiary">
          <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong [&>th]:whitespace-nowrap">
            <th>{labels.cols.name}</th>
            <th>{labels.cols.source}</th>
            {!owned && <th>{labels.cols.owner}</th>}
            {owned && <th>{labels.cols.shared}</th>}
            <th>{labels.cols.updated}</th>
            <th className="w-0" />
          </tr>
        </thead>
        <tbody className="divide-y divide-subtle">
          {items.map((r) => (
            <Row key={r.id} r={r} owned={owned} labels={labels} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Row({ r, owned, labels }: { r: SavedItem; owned?: boolean; labels: Labels }) {
  const { pending, run } = useAction();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [name, setName] = useState(r.name);
  const failure = (x: { code?: string }) => labels.errors[x.code as keyof Labels["errors"]];

  const rename = () => {
    if (!name.trim()) return;
    run(() => renameReportAction({ id: r.id, name }), { success: "saved", failure, onDone: () => setMode("view") });
  };

  return (
    <tr className="hover:bg-neutral-subtle/50 [&>td]:px-4 [&>td]:py-3">
      <td className="min-w-48">
        {mode === "rename" ? (
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              rename();
            }}
          >
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={cn(inputClass, "h-8")} aria-label={labels.cols.name} />
            <Button type="submit" size="icon-sm" variant="ghost" disabled={pending || !name.trim()} aria-label={labels.rename}>
              <Check className="icon-size-md" />
            </Button>
            <Button type="button" size="icon-sm" variant="ghost" onClick={() => (setName(r.name), setMode("view"))} aria-label={labels.cancel}>
              <X className="icon-size-md" />
            </Button>
          </form>
        ) : (
          <Link prefetch={false} href={r.href} className="font-medium hover:underline">
            {r.name}
          </Link>
        )}
      </td>
      <td className="whitespace-nowrap text-tertiary">{r.source}</td>
      {!owned && <td className="whitespace-nowrap">{r.owner}</td>}
      {owned && (
        <td className="whitespace-nowrap">
          <span className="inline-flex items-center gap-1 text-caption text-tertiary">
            {r.shared ? <Users className="icon-size-sm" /> : <Lock className="icon-size-sm" />}
            {r.shared ? labels.sharedBadge : labels.private}
          </span>
        </td>
      )}
      <td className="whitespace-nowrap text-tertiary tabular-nums">{r.updated}</td>
      <td className="whitespace-nowrap">
        {mode === "delete" ? (
          <span className="flex items-center gap-2">
            <span className="text-caption">{fill(labels.confirmDelete, { name: r.name })}</span>
            <Button
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deleteReportAction({ id: r.id }), { success: "done", failure })}
            >
              {labels.delete}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode("view")}>
              {labels.cancel}
            </Button>
          </span>
        ) : (
          <span className="flex items-center justify-end gap-1">
            <Link prefetch={false} href={r.href} className={buttonVariants({ size: "sm", variant: "outline" })}>
              {labels.open}
            </Link>
            {(owned || r.canDelete) && (
              <DropdownMenu>
                <DropdownMenuTrigger className={buttonVariants({ size: "icon-sm", variant: "ghost" })} aria-label={`${labels.more} ${r.name}`}>
                  <Ellipsis className="icon-size-md" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {owned && (
                    <>
                      <DropdownMenuItem onClick={() => setMode("rename")}>{labels.rename}</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => run(() => shareReportAction({ id: r.id, shared: !r.shared }), { success: "saved", failure })}>
                        {r.shared ? labels.unshare : labels.share}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem variant="destructive" onClick={() => setMode("delete")}>
                    {labels.delete}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </span>
        )}
      </td>
    </tr>
  );
}
