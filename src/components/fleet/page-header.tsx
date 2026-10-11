import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HeaderActions, HeaderTitle } from "@/components/layout/header-actions";

// The page's title and its page-level actions, shown in the top bar rather
// than above the content. A detail page passes `parent` and the title becomes
// a breadcrumb: Parent › Title. That replaces a separate "‹ Back" link.
// A page has one h1. When the page draws its own big title in the content
// (detail pages), it passes `ownHeading` and the last crumb is plain text.
export function PageHeader({
  title,
  parent,
  ownHeading,
  children,
}: {
  title: string;
  parent?: { label: string; href: string };
  ownHeading?: boolean;
  children?: React.ReactNode;
}) {
  const Heading = ownHeading ? "span" : "h1";
  const h1 = (
    <Heading className="truncate text-sm font-semibold" aria-current={parent ? "page" : undefined}>
      {title}
    </Heading>
  );
  return (
    <>
      <HeaderTitle>
        {parent ? (
          <nav aria-label="breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
            <Link prefetch={false} href={parent.href} className="shrink-0 text-muted-foreground hover:text-foreground">
              {parent.label}
            </Link>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
            {h1}
          </nav>
        ) : (
          h1
        )}
      </HeaderTitle>
      {children && <HeaderActions>{children}</HeaderActions>}
    </>
  );
}
