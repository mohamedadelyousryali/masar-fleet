import "server-only";

// Phone push notifications. The demo has no push provider (no app-store app,
// no device tokens), so nothing leaves the server: in development the push is
// printed to the terminal, and the same notification always shows in the
// in-app bell. A real provider (e.g. Web Push or FCM) plugs in here.
export async function sendPush(userId: string, title: string, url: string) {
  if (process.env.NODE_ENV !== "production") console.info(`[push] to ${userId}: ${title} (${url})`);
}
