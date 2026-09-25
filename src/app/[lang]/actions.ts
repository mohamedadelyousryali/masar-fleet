"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/session";
import { hasLocale } from "@/i18n/config";

export async function loginAs(userId: string, locale: string) {
  (await cookies()).set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect(`/${hasLocale(locale) ? locale : "ar"}/overview`);
}

export async function logout(locale: string) {
  (await cookies()).delete(SESSION_COOKIE);
  redirect(`/${hasLocale(locale) ? locale : "ar"}`);
}
