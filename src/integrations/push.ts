import "server-only";

// Outgoing push notifications to office users' phones. The demo has no push
// provider (no app-store app, no device tokens), so nothing leaves the
// server: in development each push is printed to the terminal, and the same
// notification always shows in the in-app bell (server/notifications.ts).
// A real provider (Web Push, FCM) plugs in here; callers don't change.
export async function sendPush(userIds: string[], message: { title: string; body: string; url?: string }) {
  if (!userIds.length) return;
  if (process.env.NODE_ENV !== "production") {
    console.info(`[push] to ${userIds.join(", ")}: ${message.title} · ${message.body}${message.url ? ` (${message.url})` : ""}`);
  }
}
