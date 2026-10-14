// Server-side settings read from the environment. Not "server-only" because
// instrumentation.ts reaches authSecret() through tick-secret.ts; nothing here
// is NEXT_PUBLIC_, so a client bundle would only ever see undefined.

const isProduction = () => process.env.NODE_ENV === "production";

// Portfolio demo mode: passwordless "try the demo" sign-in, the demo
// controls (play the story, reset the data) and the demo test accounts.
// Off unless DEMO_MODE is exactly "true", so a real deployment can't
// leave it on by accident.
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

// Signs session cookies (and derives the engine tick secret). Required in
// production; local dev gets a fixed value so `npm run dev` works without setup.
const DEV_AUTH_SECRET = "masar-local-dev-only";
let warned = false;

export function authSecret(): string {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (isProduction()) {
    throw new Error("AUTH_SECRET is not set. Set it to a long random string (e.g. `openssl rand -base64 32`).");
  }
  if (!warned) {
    warned = true;
    console.warn("[masar] AUTH_SECRET is not set; using a fixed dev-only secret. Never run production like this.");
  }
  return DEV_AUTH_SECRET;
}

// The app's public origin, for links sent by email. Never taken from the
// request's Host header, which a visitor controls.
export function appUrl(): string {
  const configured = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (configured) return configured.replace(/\/+$/, "");
  if (isProduction()) throw new Error("APP_URL is not set. Set it to the app's public origin, e.g. https://fleet.example.com.");
  return `http://localhost:${process.env.PORT ?? 3000}`;
}
