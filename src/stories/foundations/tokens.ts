// Typed view of the generated token JSON. Regenerate with `npm run tokens:json`
// (runs automatically before `storybook` and `build-storybook`).
import data from "./generated/tokens.json";

export const tokens = data;
export type Tokens = typeof data;
type ColorValue = { value: string; chain: string[]; primitive: string | null; hex: string | null; alpha: number | null; luminance: number | null };
export type SemanticToken = { name: string; figma: string; utility: string[]; comment: string | null; overridesInDark: boolean; light: ColorValue; dark: ColorValue };
export type ContrastPair = Tokens["color"]["pairs"][number];
