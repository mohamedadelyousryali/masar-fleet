"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { getFeedback } from "@/i18n/feedback";

// A missing vehicle, incident or work order: say so in the user's language,
// inside the app shell, with a way back (instead of Next's English 404).
export function NotFoundState({ home }: { home: string }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getFeedback(lang);
  return (
    <div className="grid place-items-center rounded-xl border border-dashed py-20 text-center">
      <SearchX className="icon-size-xl icon-tertiary" />
      <p className="mt-3 font-medium">{t.notFoundTitle}</p>
      {t.notFoundBody && <p className="mt-1 max-w-sm text-body text-tertiary">{t.notFoundBody}</p>}
      <Link prefetch={false} href={`/${lang}/${home}`} className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-4" })}>
        <ArrowLeft className="icon-size-md rtl:rotate-180" />
        {t.back}
      </Link>
    </div>
  );
}
