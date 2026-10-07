import "server-only";
import { cache } from "react";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { drivers, users } from "@/db/schema";

// Sessions: the cookie holds "<id>.<expires>.<signature>". The signature is an
// HMAC of the id and expiry with a server secret, so a visitor can't edit the
// cookie to become someone else. Office and driver sessions use separate
// cookies, so one person can have both apps open side by side (the hero scenario).
export const SESSION_COOKIE = "masar_user";
export const DRIVER_COOKIE = "masar_driver";
const MAX_AGE_S = 60 * 60 * 24 * 14; // two weeks

// AUTH_SECRET in production. Without it, fall back to a hash of the database
// URL (already a server-only secret), and only locally to a fixed dev value.
function secret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) return createHash("sha256").update(`masar-session:${url}`).digest("hex");
  return "masar-local-dev-only";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function seal(id: string): string {
  const payload = `${id}.${Math.floor(Date.now() / 1000) + MAX_AGE_S}`;
  return `${payload}.${sign(payload)}`;
}

function open(value: string | undefined): string | null {
  if (!value) return null;
  const i = value.lastIndexOf(".");
  if (i < 0) return null;
  const payload = value.slice(0, i);
  const given = Buffer.from(value.slice(i + 1));
  const expected = Buffer.from(sign(payload));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const [id, exp] = [payload.slice(0, payload.lastIndexOf(".")), Number(payload.slice(payload.lastIndexOf(".") + 1))];
  if (!id || !Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
  return id;
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: MAX_AGE_S,
};

export async function startUserSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, seal(userId), cookieOptions);
  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, userId));
}

export async function startDriverSession(driverId: string) {
  (await cookies()).set(DRIVER_COOKIE, seal(driverId), cookieOptions);
}

export async function endUserSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function endDriverSession() {
  (await cookies()).delete(DRIVER_COOKIE);
}

// cache(): the layout and the page both ask who's signed in; one query per
// request is enough.
const sessionUser = cache(async () => {
  const id = open((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return null;
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user ?? null;
});

const SEEN_EVERY_MS = 5 * 60_000;

export const getCurrentUser = cache(async () => {
  const user = await sessionUser();
  // Deactivating an account ends its sessions too, not only future sign-ins.
  if (!user?.active) return null;
  // Users → "Latest activity": one write per person every few minutes at most.
  const now = new Date();
  if (!user.lastSeenAt || now.getTime() - user.lastSeenAt.getTime() > SEEN_EVERY_MS) {
    await db.update(users).set({ lastSeenAt: now }).where(eq(users.id, user.id));
  }
  return user;
});

// A valid session whose account has since been deactivated: the office
// layout signs them out with "Your account is no longer active".
export async function sessionWasDeactivated() {
  const user = await sessionUser();
  return !!user && !user.active;
}

export const getCurrentDriver = cache(async () => {
  const id = open((await cookies()).get(DRIVER_COOKIE)?.value);
  if (!id) return null;
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
  return driver ?? null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  return user;
}

export async function requireDriver() {
  const driver = await getCurrentDriver();
  if (!driver) throw new Error("Not signed in as a driver");
  return driver;
}
