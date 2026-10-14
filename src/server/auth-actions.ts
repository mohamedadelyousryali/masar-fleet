"use server";

import { randomInt } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { hasLocale, isDriverLocale } from "@/i18n/config";
import { afterSignIn } from "@/lib/auth/role-home";
import { burnTime, hashSecret, newToken, tokenHash, verifySecret } from "@/lib/auth/secret";
import { appUrl, isDemoMode } from "@/lib/env";
import { endDriverSession, endUserSession, startDriverSession, startUserSession } from "@/lib/session";
import { sendPasswordResetEmail } from "@/integrations/email";
import { sendPinResetSms } from "@/integrations/sms";
import { ensureCredentials } from "./bootstrap";
import { newId } from "./incidents";

const office = (l: string) => (hasLocale(l) ? l : "ar");
const MIN_PASSWORD = 8;
const RESET_TTL_MS = 30 * 60_000;
// docs/ux/sign-in-and-roles.md: 5 wrong tries → locked 15 min (office) /
// locked until the SMS code (driver).
const MAX_TRIES = 5;
const LOCK_MS = 15 * 60_000;
const PIN_CODE_TTL_MS = 10 * 60_000;

// `email` / `phone` come back with an error so the form can keep what the
// user typed (React clears a form after its action runs).
export type FormResult = { error?: string; done?: boolean; email?: string; phone?: string } | undefined;

// ---------- office: email + password ----------

export async function signInAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const locale = office(String(form.get("locale")));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  if (!email || !password) return { error: "missing", email };
  const [user] = await db.select().from(s.users).where(eq(s.users.email, email));
  // Same answer and same time for "no such email" and "wrong password".
  if (!user) {
    await burnTime(password);
    return { error: "invalid", email };
  }
  const now = new Date();
  if (user.lockedUntil && user.lockedUntil > now) {
    await burnTime(password);
    return { error: "locked", email };
  }
  if (!(await verifySecret(password, user.passwordHash))) {
    // Counted in the database, so parallel tries can't slip past the limit.
    const [row] = await db
      .update(s.users)
      .set({ failedSignIns: sql`${s.users.failedSignIns} + 1` })
      .where(eq(s.users.id, user.id))
      .returning({ tries: s.users.failedSignIns });
    if (row.tries < MAX_TRIES) return { error: "invalid", email };
    await db.update(s.users).set({ failedSignIns: 0, lockedUntil: new Date(now.getTime() + LOCK_MS) }).where(eq(s.users.id, user.id));
    return { error: "locked", email };
  }
  // Checked only after the right password, so it can't be used to probe emails.
  if (!user.active) return { error: "inactive", email };
  await db.update(s.users).set({ failedSignIns: 0, lockedUntil: null }).where(eq(s.users.id, user.id));
  await startUserSession(user.id);
  redirect(afterSignIn(locale, user.role, next));
}

// "Try the demo": sign in as a demo role without a password. Server Actions
// are public endpoints, so this refuses outside demo mode even if called directly.
export async function demoSignInAction(userId: string, locale: string, next?: string) {
  if (!isDemoMode()) notFound();
  await ensureCredentials();
  const [user] = await db.select().from(s.users).where(eq(s.users.id, userId));
  if (!user || !user.active) redirect(`/${office(locale)}/demo`);
  await startUserSession(user.id);
  redirect(afterSignIn(office(locale), user.role, next));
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
  // From config, never the Host header (a visitor could point the link at
  // their own site). Read before the lookup so a misconfiguration fails the
  // same way for every email.
  const origin = appUrl();
  const [user] = await db.select().from(s.users).where(eq(s.users.email, email));
  if (user) {
    const token = newToken();
    await db.insert(s.passwordResets).values({
      id: newId("pr"),
      userId: user.id,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    });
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
  // The emailed link proves who it is, so it also lifts a lockout.
  await db
    .update(s.users)
    .set({ passwordHash: await hashSecret(password), failedSignIns: 0, lockedUntil: null })
    .where(eq(s.users.id, reset.userId));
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

async function findDriverByPhone(typed: string) {
  const phone = phoneKey(typed);
  if (phone.length < 9) return null;
  const all = await db.select().from(s.drivers);
  return all.find((d) => phoneKey(d.phone) === phone) ?? null;
}

const driverLang = (driver: s.Driver | null, lang: string) =>
  driver && isDriverLocale(driver.language) ? driver.language : isDriverLocale(lang) ? lang : "ar";

// A deep link into the driver app, opened in the driver's own language.
function driverNext(next: string, lang: string) {
  const m = /^\/(ar|en|ur|hi|bn)(\/driver(?:\/(?!login|forgot-pin)[^?#]*)?)$/.exec(next);
  return m ? `/${lang}${m[2]}` : `/${lang}/driver`;
}

export async function driverSignInAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const lang = String(form.get("lang"));
  const typed = String(form.get("phone") ?? "");
  const pin = String(form.get("pin") ?? "");
  const next = String(form.get("next") ?? "");
  if (phoneKey(typed).length < 9 || pin.length !== 4) return { error: "missing", phone: typed };
  const driver = await findDriverByPhone(typed);
  if (!driver) {
    await burnTime(pin);
    return { error: "invalid", phone: typed };
  }
  // Locked until the driver sets a new PIN with the SMS code.
  if (driver.pinLocked) {
    await burnTime(pin);
    return { error: "locked", phone: typed };
  }
  if (!(await verifySecret(pin, driver.pinHash))) {
    const [row] = await db
      .update(s.drivers)
      .set({ pinFailedTries: sql`${s.drivers.pinFailedTries} + 1` })
      .where(eq(s.drivers.id, driver.id))
      .returning({ tries: s.drivers.pinFailedTries });
    if (row.tries < MAX_TRIES) return { error: "invalid", phone: typed };
    await db.update(s.drivers).set({ pinLocked: true }).where(eq(s.drivers.id, driver.id));
    return { error: "locked", phone: typed };
  }
  if (driver.pinFailedTries) await db.update(s.drivers).set({ pinFailedTries: 0 }).where(eq(s.drivers.id, driver.id));
  await startDriverSession(driver.id);
  // The app opens in the driver's own language, whatever the URL said.
  redirect(driverNext(next, driverLang(driver, lang)));
}

// Demo: open the driver app as a demo driver without a PIN. Demo mode only.
export async function driverDemoSignInAction(driverId: string, lang: string) {
  if (!isDemoMode()) notFound();
  const [driver] = await db.select().from(s.drivers).where(eq(s.drivers.id, driverId));
  if (!driver) redirect(`/${isDriverLocale(lang) ? lang : "ar"}/driver/login`);
  await startDriverSession(driver.id);
  redirect(`/${isDriverLocale(driver.language) ? driver.language : "ar"}/driver`);
}

export async function driverSignOutAction(lang: string) {
  await endDriverSession();
  redirect(`/${isDriverLocale(lang) ? lang : "ar"}/driver/login`);
}

// ---------- driver: forgot PIN (code by SMS) ----------

// Step 1: send a 6-digit code to the registered phone. Same answer whether or
// not the number is registered.
export async function requestPinCodeAction(_: FormResult, form: FormData): Promise<FormResult> {
  await ensureCredentials();
  const typed = String(form.get("phone") ?? "");
  if (phoneKey(typed).length < 9) return { error: "missing", phone: typed };
  const driver = await findDriverByPhone(typed);
  if (driver) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    await db.insert(s.driverPinResets).values({
      id: newId("pin"),
      driverId: driver.id,
      codeHash: await hashSecret(code),
      expiresAt: new Date(Date.now() + PIN_CODE_TTL_MS),
    });
    await sendPinResetSms(driver.phone, code);
  }
  return { done: true, phone: typed };
}

// Step 2: the code + a new PIN. Lifts the lock and goes back to sign-in.
export async function resetPinAction(_: FormResult, form: FormData): Promise<FormResult> {
  const lang = String(form.get("lang"));
  const typed = String(form.get("phone") ?? "");
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  const pin = String(form.get("pin") ?? "");
  if (code.length !== 6 || !/^\d{4}$/.test(pin)) return { error: "missing", done: true, phone: typed };
  const driver = await findDriverByPhone(typed);
  const [reset] = driver
    ? await db
        .select()
        .from(s.driverPinResets)
        .where(and(eq(s.driverPinResets.driverId, driver.id), isNull(s.driverPinResets.usedAt), gt(s.driverPinResets.expiresAt, new Date())))
        .orderBy(desc(s.driverPinResets.expiresAt))
        .limit(1)
    : [];
  if (!driver || !reset || reset.tries >= MAX_TRIES) {
    await burnTime(code);
    return { error: "invalid", done: true, phone: typed };
  }
  if (!(await verifySecret(code, reset.codeHash))) {
    await db.update(s.driverPinResets).set({ tries: sql`${s.driverPinResets.tries} + 1` }).where(eq(s.driverPinResets.id, reset.id));
    return { error: "invalid", done: true, phone: typed };
  }
  await db.update(s.driverPinResets).set({ usedAt: new Date() }).where(eq(s.driverPinResets.id, reset.id));
  await db
    .update(s.drivers)
    .set({ pinHash: await hashSecret(pin), pinFailedTries: 0, pinLocked: false })
    .where(eq(s.drivers.id, driver.id));
  redirect(`/${driverLang(driver, lang)}/driver/login?reset=1`);
}
