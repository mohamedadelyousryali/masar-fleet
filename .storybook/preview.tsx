import type { Decorator, Preview } from "@storybook/nextjs-vite";
import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FIGMA_FILE } from "@/stories/kit/docs";
import { StoryEnvContext, type StoryEnv } from "@/stories/kit/env";
// The app's fonts (next/font in app/[lang]/layout.tsx), self-hosted here so
// stories render offline with the same families. Variables: preview-head.html.
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "./storybook.css";

// Same switches the app uses: theme = `.dark` + data-theme on <html>
// (lib/theme.ts), locale = <html lang dir> + DirectionProvider
// (app/[lang]/layout.tsx), density = data-density="touch" (tokens/density.css).
const withMasar: Decorator = (Story, ctx) => {
  const env: StoryEnv = {
    theme: ctx.globals.theme === "dark" ? "dark" : "light",
    locale: ctx.globals.locale === "en" ? "en" : "ar",
    density: ctx.globals.density === "touch" ? "touch" : "compact",
    dir: ctx.globals.locale === "en" ? "ltr" : "rtl",
  };
  const root = document.documentElement;
  root.classList.toggle("dark", env.theme === "dark");
  root.dataset.theme = env.theme;
  root.lang = env.locale;
  root.dir = env.dir;
  if (env.density === "touch") root.dataset.density = "touch";
  else delete root.dataset.density;
  return (
    <StoryEnvContext.Provider value={env}>
      <DirectionProvider direction={env.dir}>
        <TooltipProvider>
          <Story />
        </TooltipProvider>
      </DirectionProvider>
    </StoryEnvContext.Provider>
  );
};

const preview: Preview = {
  decorators: [withMasar],
  globalTypes: {
    theme: {
      description: "Color mode (Figma collection Color)",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light", icon: "sun" },
          { value: "dark", title: "Dark", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: "Language and direction",
      toolbar: {
        title: "Locale",
        icon: "globe",
        items: [
          { value: "ar", title: "العربية · RTL", right: "ar" },
          { value: "en", title: "English · LTR", right: "en" },
        ],
        dynamicTitle: true,
      },
    },
    density: {
      description: "Density (Figma collection Density)",
      toolbar: {
        title: "Density",
        icon: "component",
        items: [
          { value: "compact", title: "Compact" },
          { value: "touch", title: "Touch" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light", locale: "ar", density: "compact" },
  parameters: {
    layout: "fullscreen",
    design: { type: "figma", url: FIGMA_FILE },
    controls: { disable: true },
    actions: { disable: true },
    backgrounds: { disable: true },
    viewport: {
      options: {
        driver360: { name: "Driver phone · 360", styles: { width: "360px", height: "780px" }, type: "mobile" },
        tablet768: { name: "Tablet · 768", styles: { width: "768px", height: "1024px" }, type: "tablet" },
        laptop1280: { name: "Laptop · 1280", styles: { width: "1280px", height: "800px" }, type: "desktop" },
        desktop1440: { name: "Desktop · 1440", styles: { width: "1440px", height: "900px" }, type: "desktop" },
      },
    },
    options: {
      storySort: {
        order: ["Introduction", "Foundations", ["Primitives", "Semantic", ["Color", "Dimension", "Density", "Typography"], "Iconography"], "*"],
      },
    },
  },
};

export default preview;
