"use client";

import Link from "next/link";
import { setPendingTitle } from "@/components/layout/header-actions";

// The breadcrumb's parent crumb. Its label holds the top bar while the
// parent page loads (see PendingTitle).
export function ParentLink({ href, label }: { href: string; label: string }) {
  return (
    <Link prefetch={false} href={href} onClick={(e) => !(e.metaKey || e.ctrlKey || e.shiftKey) && setPendingTitle(label)} className="shrink-0 text-muted-foreground hover:text-foreground">
      {label}
    </Link>
  );
}
