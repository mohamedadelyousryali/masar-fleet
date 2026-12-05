import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, driverLocales, hasLocale } from "@/i18n/config";
import { PATH_HEADER } from "@/lib/auth/role-home";

// Every page lives under /ar or /en. If a URL has no locale, pick one
// (saved cookie → browser language → Arabic) and redirect.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Any language prefix counts (the driver app also uses /ur, /hi, /bn).
  const hasPrefix = driverLocales.some(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)
  );
  if (hasPrefix) {
    // Deep links: pages see what was asked for, so sign-in can return there.
    const forwarded = new Headers(request.headers);
    forwarded.set(PATH_HEADER, `${pathname}${search}`);
    return NextResponse.next({ request: { headers: forwarded } });
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const browser = request.headers.get("accept-language")?.slice(0, 2) ?? "";
  const locale =
    saved && hasLocale(saved)
      ? saved
      : hasLocale(browser)
        ? browser
        : defaultLocale;

  request.nextUrl.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals and static files (anything with a dot).
  matcher: ["/((?!_next|api|storybook|.*\\..*).*)"],
};
