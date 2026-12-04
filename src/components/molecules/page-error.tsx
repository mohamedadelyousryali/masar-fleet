"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { TriangleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { EmptyState } from "@/components/molecules/empty-state";

// Error state for an office page (used by error.tsx files): says what
// happened in the user's language and offers a retry.
export function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getInsightsDictionary(lang === "en" ? "en" : "ar").common;
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <EmptyState
      role="alert"
      size="lg"
      tone="danger"
      icon={TriangleAlert}
      title={t.errorTitle}
      description={t.errorBody}
      action={
        <Button variant="secondary" size="sm" onClick={() => retry()} leadingIcon={<RotateCcw />}>
          {t.retry}
        </Button>
      }
    >
      {error.digest && (
        <p className="mt-2 font-mono text-caption text-tertiary" dir="ltr">
          {error.digest}
        </p>
      )}
    </EmptyState>
  );
}
