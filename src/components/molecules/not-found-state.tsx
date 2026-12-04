"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { getFeedback } from "@/i18n/feedback";
import { EmptyState } from "@/components/molecules/empty-state";

// A missing vehicle, incident or work order: say so in the user's language,
// inside the app shell, with a way back (instead of Next's English 404).
export function NotFoundState({ home }: { home: string }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getFeedback(lang);
  return (
    <EmptyState
      size="lg"
      icon={SearchX}
      title={t.notFoundTitle}
      description={t.notFoundBody || undefined}
      action={
        <Link prefetch={false} href={`/${lang}/${home}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <ArrowLeft className="icon-size-md rtl:rotate-180" />
          {t.back}
        </Link>
      }
    />
  );
}
