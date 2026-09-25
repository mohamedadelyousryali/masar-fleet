import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Geist_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { dirOf } from "@/i18n/config";
import { getDictionary, getRootLocale } from "@/i18n/dictionary";
import en from "@/i18n/dictionaries/en.json";
import "../globals.css";

// One family for both scripts, so Arabic and Latin share the same rhythm.
// Placeholder until the design system picks the final type.
const sans = IBM_Plex_Sans_Arabic({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Every page reads live data (fleet, incidents) and the demo session, so
// nothing is pre-built at deploy time: pages render on each request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const l = await getRootLocale();
  const t = l === "ar" || l === "en" ? await getDictionary() : en;
  return { title: `${t.app.name} · ${t.app.tagline}`, description: t.landing.subtitle };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getRootLocale();
  const dir = dirOf(locale);
  return (
    <html
      lang={locale}
      dir={dir}
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <DirectionProvider direction={dir}>
          <TooltipProvider>{children}</TooltipProvider>
        </DirectionProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
