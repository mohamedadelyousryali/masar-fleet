import { createContext, useContext } from "react";

// What the Storybook toolbar picked (.storybook/preview.tsx), so story copy
// can follow the locale. Stories only: the app gets these from the route.
export type StoryEnv = {
  theme: "light" | "dark";
  locale: "ar" | "en";
  density: "compact" | "touch";
  dir: "rtl" | "ltr";
};

export const StoryEnvContext = createContext<StoryEnv>({ theme: "light", locale: "ar", density: "compact", dir: "rtl" });

export const useStoryEnv = () => useContext(StoryEnvContext);

/** Pick the string for the current locale: t({ ar: "…", en: "…" }). */
export function useT() {
  const { locale } = useStoryEnv();
  return (s: { ar: string; en: string }) => s[locale];
}
