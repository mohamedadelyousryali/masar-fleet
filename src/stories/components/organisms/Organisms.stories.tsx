import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LevelPage } from "../level-page";

// The organisms overview: what the level means and which components sit in
// src/components/organisms/. One story per component goes next to this file,
// named after the component file (button.tsx → button.stories.tsx).

const meta = {
  title: "Components/Organisms/Overview",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Overview: StoryObj = { name: "Overview", render: () => <LevelPage level="organisms" /> };
