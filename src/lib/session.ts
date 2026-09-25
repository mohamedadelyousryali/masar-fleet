import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";

// Demo auth: the visitor picks a role and we remember which demo user they
// are in a cookie. No passwords, on purpose. It's a portfolio demo, and the
// landing page says so. Real auth would replace only this file.
export const SESSION_COOKIE = "masar_user";

export async function getCurrentUser() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id) return null;
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user ?? null;
}
