import "server-only";

// Outgoing push notifications to office users' devices. There's no push
// provider in the demo, so nothing leaves the server: in development each
// push is printed to the terminal so escalation can be followed end to end.
// A real provider (Web Push, FCM) plugs in here; callers don't change.
export async function sendPush(userIds: string[], message: { title: string; body: string; url?: string }) {
  if (!userIds.length) return;
  if (process.env.NODE_ENV !== "production") console.info(`[push] to ${userIds.join(", ")}: ${message.title} · ${message.body}`);
}
