import Link from "next/link";
import { Languages } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";

// The frame around sign-in, forgot and reset: logo, language switch, one card.
export function AuthShell({
  locale,
  appName,
  languageLabel,
  switchHref,
  children,
}: {
  locale: string;
  appName: string;
  languageLabel: string;
  switchHref: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col px-4 py-8">
      <header className="flex items-center justify-between">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-semibold">
          <LogoMark />
          {appName}
        </Link>
        <Link href={switchHref} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <Languages className="size-4" />
          {languageLabel}
        </Link>
      </header>
      <div className="flex flex-1 flex-col justify-center py-10">{children}</div>
    </main>
  );
}
