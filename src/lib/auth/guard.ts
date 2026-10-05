import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentDriver, getCurrentUser, requireUser } from "@/lib/session";
import { accessTo, type Access, type Module } from "./permissions";
import { PATH_HEADER } from "./role-home";

// Server-side checks on top of the permissions table (permissions.ts).
// Pages ask pageAccess(); server actions call requireAccess().

// Not signed in → the sign-in page, which brings the user back here after.
export async function redirectToSignIn(locale: string, signIn: "login" | "driver/login" = "login"): Promise<never> {
  const path = (await headers()).get(PATH_HEADER);
  redirect(`/${locale}/${signIn}${path ? `?next=${encodeURIComponent(path)}` : ""}`);
}

// For an office page: who is looking and how much they may do there, or null
// when the role can't open it (the page then shows <NoAccess />).
export async function pageAccess(module: Module, locale: string) {
  const user = await getCurrentUser();
  if (!user) return redirectToSignIn(locale);
  const access = accessTo(user.role, module);
  return access ? { user, access, canAct: access === "act" } : null;
}

// For a server action: refuses anything the user's role can't do, whatever
// the browser sent.
export async function requireAccess(module: Module, level: Access = "act") {
  const user = await requireUser();
  const access = accessTo(user.role, module);
  if (!access || (level === "act" && access !== "act")) throw new Error("Not allowed");
  return user;
}

// For the driver app's pages.
export async function requireDriverPage(lang: string) {
  const driver = await getCurrentDriver();
  if (!driver) return redirectToSignIn(lang, "driver/login");
  return driver;
}
