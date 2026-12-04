import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LevelPage } from "../level-page";

// The molecules overview: what the level means and which components sit in
// src/components/molecules/. One story per component goes next to this file,
// named after the component file (button.tsx → button.stories.tsx).

const meta = {
  title: "Components/Molecules/Overview",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Overview: StoryObj = { name: "Overview", render: () => <LevelPage level="molecules" /> };
