// Light / dark / system (name menu → Theme). Kept in a cookie so the server
// renders the right colours on the first paint; "system" follows the device,
// which only the browser knows, so a tiny inline script applies it before
// the page shows (THEME_SCRIPT). Client-safe: no server imports.
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "masar_theme";

export const isTheme = (v: unknown): v is Theme => typeof v === "string" && (THEMES as readonly string[]).includes(v);

// Runs in <head> before paint. Only "system" needs it; light and dark are
// already in the server-rendered class.
export const THEME_SCRIPT = `try{if(document.documentElement.dataset.theme==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")}catch(e){}`;

export function applyTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  const root = document.documentElement;
  root.dataset.theme = theme;
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
}
