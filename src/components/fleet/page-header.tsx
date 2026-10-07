import { HeaderActions, HeaderTitle } from "@/components/layout/header-actions";

// The page's title and its page-level actions, shown in the top bar rather
// than above the content.
export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <>
      <HeaderTitle>
        <h1 className="truncate text-sm font-semibold">{title}</h1>
      </HeaderTitle>
      {children && <HeaderActions>{children}</HeaderActions>}
    </>
  );
}
