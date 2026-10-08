import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HeaderActions, HeaderTitle } from "@/components/layout/header-actions";

// The page's title and its page-level actions, shown in the top bar rather
// than above the content. A detail page passes `parent` and the title becomes
// a breadcrumb: Parent › Title. That replaces a separate "‹ Back" link.
export function PageHeader({
  title,
  parent,
  children,
}: {
  title: string;
  parent?: { label: string; href: string };
  children?: React.ReactNode;
}) {
  const h1 = <h1 className="truncate text-sm font-semibold" aria-current={parent ? "page" : undefined}>{title}</h1>;
  return (
    <>
      <HeaderTitle>
        {parent ? (
          <nav aria-label="breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
            <Link href={parent.href} className="shrink-0 text-muted-foreground hover:text-foreground">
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
