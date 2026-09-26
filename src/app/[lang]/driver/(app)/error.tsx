"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFeedback } from "@/i18n/feedback";

// The driver's own language, a big retry button, and no technical details.
export default function DriverError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getFeedback(lang);
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
      <AlertTriangle className="size-10 text-status-danger" />
      <p className="text-lg font-semibold">{t.errorTitle}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{t.errorBody}</p>
      <Button size="lg" className="mt-2 min-h-12 px-6 text-base" onClick={() => retry()}>
        <RotateCcw className="size-5" />
        {t.retry}
      </Button>
    </div>
  );
}
