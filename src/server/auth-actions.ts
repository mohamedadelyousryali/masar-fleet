"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { hasLocale, isDriverLocale } from "@/i18n/config";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { burnTime, hashSecret, newToken, tokenHash, verifySecret } from "@/lib/auth/secret";
import { endDriverSession, endUserSession, startDriverSession, startUserSession } from "@/lib/session";
import { sendPasswordResetEmail } from "@/integrations/email";
import { ensureCredentials } from "./bootstrap";
import { newId } from "./incidents";

const office = (l: string) => (hasLocale(l) ? l : "ar");
const MIN_PASSWORD = 8;
const RESET_TTL_MS = 30 * 60_000;

// `email` / `phone` come back with an error so the form can keep what the
// user typed (React clears a form after its action runs).
export type FormResult = { error?: string; done?: boolean; email?: string; phone?: string } | undefined;

// ---------- office: email + password ----------

export async function signInAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const locale = office(String(form.get("locale")));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "missing", email };
  const [user] = await db.select().from(s.users).where(eq(s.users.email, email));
  // Same answer and same time for "no such email" and "wrong password".
  if (!user) {
    await burnTime(password);
    return { error: "invalid", email };
  }
  if (!(await verifySecret(password, user.passwordHash))) return { error: "invalid", email };
  await startUserSession(user.id);
  redirect(`/${locale}/${ROLE_HOME[user.role]}`);
}

// "Try the demo": sign in as a demo role without a password.
export async function demoSignInAction(userId: string, locale: string) {
  await ensureCredentials();
  const [user] = await db.select().from(s.users).where(eq(s.users.id, userId));
  if (!user) redirect(`/${office(locale)}/demo`);
  await startUserSession(user.id);
  redirect(`/${office(locale)}/${ROLE_HOME[user.role]}`);
}

export async function signOutAction(locale: string) {
  await endUserSession();
  redirect(`/${office(locale)}/login`);
}

// ---------- office: forgot / reset password ----------

// Always answers "if that email has an account, we sent a link", so the form
// can't be used to find out who has an account.
export async function requestResetAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const locale = office(String(form.get("locale")));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "missing" };
  const [user] = await db.select().from(s.users).where(eq(s.users.email, email));
  if (user) {
    const token = newToken();
    await db.insert(s.passwordResets).values({
      id: newId("pr"),
      userId: user.id,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    });
    const h = await headers();
    const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
    await sendPasswordResetEmail(email, `${origin}/${locale}/reset-password?token=${token}`);
  }
  return { done: true };
}

export async function resetPasswordAction(_: FormResult, form: FormData): Promise<FormResult> {
  const locale = office(String(form.get("locale")));
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD) return { error: "short" };
  if (password !== confirm) return { error: "mismatch" };
  const [reset] = await db
    .select()
    .from(s.passwordResets)
    .where(and(eq(s.passwordResets.tokenHash, tokenHash(token)), isNull(s.passwordResets.usedAt), gt(s.passwordResets.expiresAt, new Date())));
  if (!reset) return { error: "expired" };
  await db.update(s.users).set({ passwordHash: await hashSecret(password) }).where(eq(s.users.id, reset.userId));
  await db.update(s.passwordResets).set({ usedAt: new Date() }).where(eq(s.passwordResets.id, reset.id));
  // Start clean: whoever was signed in on this browser signs in again.
  await endUserSession();
  redirect(`/${locale}/login?reset=1`);
}

// ---------- driver: phone + PIN ----------

// "+966 5x xxx xxxx", "05xxxxxxxx", "5xxxxxxxx" and Arabic-Indic digits all
// become the same 9 digits.
function phoneKey(raw: string) {
  const digits = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");
  return digits.replace(/^(00966|966|0)/, "");
}

export async function driverSignInAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const lang = String(form.get("lang"));
  const typed = String(form.get("phone") ?? "");
  const phone = phoneKey(typed);
  const pin = String(form.get("pin") ?? "");
  if (phone.length < 9 || pin.length !== 4) return { error: "missing", phone: typed };
  const all = await db.select().from(s.drivers);
  const driver = all.find((d) => phoneKey(d.phone) === phone);
  if (!driver) {
    await burnTime(pin);
    return { error: "invalid", phone: typed };
  }
  if (!(await verifySecret(pin, driver.pinHash))) return { error: "invalid", phone: typed };
  await startDriverSession(driver.id);
  // The app opens in the driver's own language, whatever the URL said.
  redirect(`/${isDriverLocale(driver.language) ? driver.language : isDriverLocale(lang) ? lang : "ar"}/driver`);
}

// Demo: open the driver app as a demo driver without a PIN.
export async function driverDemoSignInAction(driverId: string, lang: string) {
  const [driver] = await db.select().from(s.drivers).where(eq(s.drivers.id, driverId));
  if (!driver) redirect(`/${isDriverLocale(lang) ? lang : "ar"}/driver/login`);
  await startDriverSession(driver.id);
  redirect(`/${isDriverLocale(driver.language) ? driver.language : "ar"}/driver`);
}

export async function driverSignOutAction(lang: string) {
  await endDriverSession();
  redirect(`/${isDriverLocale(lang) ? lang : "ar"}/driver/login`);
}
