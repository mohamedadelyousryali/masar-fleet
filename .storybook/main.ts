import type { StorybookConfig } from "@storybook/nextjs-vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// Code + Storybook are the design system's source of truth; see
// docs/design-system/guides/storybook.md.
const config: StorybookConfig = {
  framework: { name: "@storybook/nextjs-vite", options: {} },
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  staticDirs: ["../public"],
  core: { disableTelemetry: true },
  async viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwindcss()];
    // Tailwind runs as a Vite plugin here; skip the app's PostCSS pass so
    // the CSS isn't compiled twice.
    config.css = { ...config.css, postcss: { plugins: [] } };
    config.resolve = {
      ...config.resolve,
      alias: {
        ...(config.resolve?.alias as Record<string, string> | undefined),
        "@": fileURLToPath(new URL("../src", import.meta.url)),
      },
    };
    return config;
  },
};

export default config;
