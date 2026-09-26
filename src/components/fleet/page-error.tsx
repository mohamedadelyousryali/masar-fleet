"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";

// Error state for an office page (used by error.tsx files): says what
// happened in the user's language and offers a retry.
export function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getInsightsDictionary(lang === "en" ? "en" : "ar").common;
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="grid place-items-center rounded-xl border border-dashed py-20 text-center">
      <AlertTriangle className="size-6 text-status-danger" />
      <p className="mt-3 font-medium">{t.errorTitle}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t.errorBody}</p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground" dir="ltr">
          {error.digest}
        </p>
      )}
      <Button variant="outline" size="sm" className="mt-4" onClick={() => retry()}>
        <RotateCcw className="size-4" />
        {t.retry}
      </Button>
    </div>
  );
}
