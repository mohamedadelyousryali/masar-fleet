import { HeaderActions, HeaderTitle } from "@/components/layout/header-actions";

// The page's title, a short line beside it (cut short when long) and its page-level actions, shown
// in the top bar rather than above the content.
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <HeaderTitle>
        <h1 className="max-w-[50%] shrink-0 truncate text-sm font-semibold">{title}</h1>
        {description && (
          <p className="hidden min-w-0 truncate border-s ps-2 text-sm text-muted-foreground md:block" title={description}>{description}</p>
        )}
      </HeaderTitle>
      {children && <HeaderActions>{children}</HeaderActions>}
    </>
  );
}
