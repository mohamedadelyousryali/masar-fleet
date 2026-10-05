import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "@/i18n/config";
import { SESSION_COOKIE } from "@/lib/session";

// An Admin deactivated this account while it was signed in. The office
// layout sends it here: the session cookie is removed (a layout can't change
// cookies) and the sign-in page says "Your account is no longer active".
export function GET(request: NextRequest) {
  const l = request.nextUrl.searchParams.get("locale") ?? "";
  const res = NextResponse.redirect(new URL(`/${hasLocale(l) ? l : "ar"}/login?inactive=1`, request.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
