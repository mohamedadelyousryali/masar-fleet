import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Noto_Sans_Bengali, Noto_Sans_Devanagari } from "next/font/google";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { cn } from "@/lib/utils";

// Each script gets a font made for it. Urdu readers expect Nastaliq, which
// needs extra line height; Hindi and Bengali need their own scripts.
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-urdu" });
const hindi = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600"], variable: "--font-hindi" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], weight: ["400", "600"], variable: "--font-bengali" });

export async function generateMetadata(): Promise<Metadata> {
  const t = driverDictionaries[await getRootLocale()];
  return { title: t.appName, manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: t.appName } };
}

export const viewport: Viewport = { themeColor: "#0f5f5a", width: "device-width", initialScale: 1 };

export default async function DriverLayout({ children }: LayoutProps<"/[lang]/driver">) {
  const lang = await getRootLocale();
  return (
    <div
      className={cn(
        urdu.variable,
        hindi.variable,
        bengali.variable,
        "min-h-svh bg-muted/40",
        lang === "ur" && "font-[family-name:var(--font-urdu)] leading-loose",
        lang === "hi" && "font-[family-name:var(--font-hindi),var(--font-sans)]",
        lang === "bn" && "font-[family-name:var(--font-bengali),var(--font-sans)]"
      )}
    >
      {/* Phone-sized column: on a desktop screen it looks like the phone app it is. */}
      <div className="mx-auto flex min-h-svh max-w-md flex-col bg-background shadow-sm">{children}</div>
    </div>
  );
}
