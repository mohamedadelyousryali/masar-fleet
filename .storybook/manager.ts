import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: "Masar · Design System",
    brandTarget: "_self",
    colorPrimary: "#10687f",
    colorSecondary: "#10687f",
    fontBase: '"IBM Plex Sans Arabic", system-ui, sans-serif',
    fontCode: '"Geist Mono", ui-monospace, monospace',
  }),
});
