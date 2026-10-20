"use client";

import { useState } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/atoms/button";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { deletePendingImportAction } from "@/server/actions";

// "2 rows from the last import weren't imported". It has no close button: it
// goes away only when those rows are fixed and imported, or deleted.
export function PendingImportNotice({
  count,
  locale,
  t,
}: {
  count: number;
  locale: string;
  t: Dictionary["shipments"]["pending"];
}) {
  const [confirming, setConfirming] = useState(false);
  const { pending, run } = useAction();
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-warning/50 bg-warning-solid/10 px-4 py-2.5 text-body"
    >
      <TriangleAlert className="icon-size-md shrink-0 icon-warning" />
      <span className="me-auto font-medium">
        {fill(t.notice, { n: String(count) })}
      </span>
      {confirming ? (
        <>
          <span>{fill(t.confirm, { n: String(count) })}</span>
          <Button
            size="sm"
            variant="subtle" tone="danger"
            disabled={pending}
            onClick={() =>
              run(() => deletePendingImportAction(), { success: "done" })
            }
          >
            {t.del}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setConfirming(false)}
          >
            {t.cancel}
          </Button>
        </>
      ) : (
        <>
          <Link prefetch={false}
            href={`/${locale}/shipments/import`}
            className={buttonVariants({ size: "sm" })}
          >
            {t.fix}
          </Link>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirming(true)}
          >
            {t.del}
          </Button>
        </>
      )}
    </div>
  );
}
