import type { Metadata } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Sans_Arabic, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { DirectionProvider } from "@/components/providers/direction";
import { TooltipProvider } from "@/components/atoms/tooltip";
import { dirOf } from "@/i18n/config";
import { getDictionary, getRootLocale } from "@/i18n/dictionary";
import en from "@/i18n/dictionaries/en.json";
import { THEME_COOKIE, THEME_SCRIPT, isTheme } from "@/lib/theme";
import "../globals.css";

// One family for both scripts, so Arabic and Latin share the same rhythm.
// Placeholder until the design system picks the final type.
const sans = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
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
  // Name menu → Theme. Light unless the user picked something else.
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(saved) ? saved : "light";
  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={theme}
      className={`${sans.variable} ${mono.variable} h-full antialiased${theme === "dark" ? " dark" : ""}`}
      // "system" adds the dark class in the browser before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <DirectionProvider direction={dir}>
          <TooltipProvider>{children}</TooltipProvider>
        </DirectionProvider>
        <Analytics />
      </body>
    </html>
  );
}
