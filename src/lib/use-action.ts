"use client";

import { useCallback, useTransition } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { getFeedback, type Feedback } from "@/i18n/feedback";

type Success = keyof Pick<Feedback, "done" | "saved" | "sent" | "assigned">;
type Failed = { ok: false; code?: string };

// Next signals redirect() and notFound() from a server action by throwing;
// those aren't failures and must reach the router.
const isNavigation = (e: unknown) =>
  typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_");

const isFailed = (r: unknown): r is Failed =>
  typeof r === "object" && r !== null && "ok" in r && (r as { ok: unknown }).ok === false;

// Runs a server action with feedback: a toast when it works, a translated
// message when it doesn't, and never Next's crash screen. `failure` turns a
// known { ok: false, code } result into its own message.
export function useAction() {
  const [pending, start] = useTransition();
  const { lang } = useParams<{ lang: string }>();
  const t = getFeedback(lang);

  const run = useCallback(
    <R,>(fn: () => Promise<R>, opts: { success?: Success; failure?: (r: Failed) => string | undefined; onDone?: (r: R) => void } = {}) =>
      start(async () => {
        try {
          const r = await fn();
          if (isFailed(r)) {
            toast.error(opts.failure?.(r) ?? t.failed);
            return;
          }
          if (opts.success) toast.success(t[opts.success]);
          opts.onDone?.(r);
        } catch (e) {
          if (isNavigation(e)) throw e;
          console.error(e);
          toast.error(t.failed);
        }
      }),
    [t]
  );

  return { pending, run, t };
}
