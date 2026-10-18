"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/molecules/sheet";
import { inputClass } from "@/components/settings/field";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { useAction } from "@/lib/use-action";
import { saveReportAction, updateReportAction } from "@/server/report-actions";

// Save / Save changes / Save as new (docs/ux/reports.md, Flow 4). The report
// is the current URL minus ?saved, so it keeps the period and branch too.
export function SaveReport({
  saved,
  rb,
}: {
  saved: { id: string; name: string; mine: boolean } | null;
  rb: Pick<ReportBuilderDictionary, "builder" | "saveDialog" | "errors">;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failure = (r: { code?: string }) => rb.errors[r.code as keyof typeof rb.errors];

  const query = () => {
    const q = new URLSearchParams(sp.toString());
    q.delete("saved");
    return q;
  };
  const openSaved = (id: string) => {
    const q = query();
    q.set("saved", id);
    router.replace(`${pathname}?${q}`, { scroll: false });
  };

  const submit = () => {
    if (!name.trim()) return setError(rb.saveDialog.nameRequired);
    run(() => saveReportAction({ name, query: query().toString(), shared }), {
      success: "saved",
      failure,
      onDone: (r) => {
        setOpen(false);
        if (r.ok) openSaved(r.id);
      },
    });
  };

  const start = () => {
    setName(saved && !saved.mine ? saved.name : "");
    setShared(false);
    setError(null);
    setOpen(true);
  };

  return (
    <>
      {saved?.mine ? (
        <>
          <Button size="sm" disabled={pending} onClick={() => run(() => updateReportAction({ id: saved.id, query: query().toString() }), { success: "saved", failure })} data-testid="report-update">
            <Save className="icon-size-md" />
            {rb.builder.update}
          </Button>
          <Button size="sm" variant="outline" onClick={start}>
            {rb.builder.saveAsNew}
          </Button>
        </>
      ) : (
        <Button size="sm" onClick={start} data-testid="report-save">
          <Save className="icon-size-md" />
          {saved ? rb.builder.saveAsNew : rb.builder.save}
        </Button>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <form
            className="flex h-full flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <SheetHeader>
              <SheetTitle>{rb.saveDialog.title}</SheetTitle>
              <SheetDescription>{rb.saveDialog.shareHint}</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4">
              <label className="block space-y-1.5">
                <span className="text-body-strong">{rb.saveDialog.name}</span>
                <input
                  autoFocus
                  value={name}
                  maxLength={120}
                  onChange={(e) => (setName(e.target.value), setError(null))}
                  placeholder={rb.saveDialog.namePlaceholder}
                  className={inputClass}
                  aria-invalid={!!error}
                  data-testid="save-name"
                />
                {error && <span className="block text-caption text-danger">{error}</span>}
              </label>
              <label className="flex items-start gap-2 text-body">
                <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={shared} onChange={(e) => setShared(e.target.checked)} />
                <span>{rb.saveDialog.share}</span>
              </label>
            </div>
            <SheetFooter className="mt-auto">
              <Button type="submit" disabled={pending} data-testid="save-submit">
                {rb.saveDialog.save}
              </Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {rb.saveDialog.cancel}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
