import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { drivers, users } from "@/db/schema";

// Demo auth: the visitor picks a role and we remember which demo user they
// are in a cookie. No passwords, on purpose. It's a portfolio demo, and the
// landing page says so. Real auth would replace only this file.
// Office and driver sessions use separate cookies, so one person can have
// the office app and the driver app open side by side (the hero scenario).
export const SESSION_COOKIE = "masar_user";
export const DRIVER_COOKIE = "masar_driver";

export async function getCurrentUser() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id) return null;
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user ?? null;
}

export async function getCurrentDriver() {
  const id = (await cookies()).get(DRIVER_COOKIE)?.value;
  if (!id) return null;
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
  return driver ?? null;
}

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
