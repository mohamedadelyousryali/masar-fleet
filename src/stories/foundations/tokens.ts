// Typed view of the generated token JSON. Regenerate with `npm run tokens:json`
// (runs automatically before `storybook` and `build-storybook`).
import data from "./generated/tokens.json";

export const tokens = data;
export type Tokens = typeof data;
export type SemanticToken = Tokens["color"]["groups"][number]["tokens"][number];
export type ContrastPair = Tokens["color"]["pairs"][number];
