# Usage

Rules · applies to every tier and every collection

How tokens are used and changed. Names follow [naming](naming.md).

| Applies to | Checked by |
|---|---|
| Token files, components, stories | `npm run check:scales` and `npm run check:names` (CI), `npm run tokens:json` (contrast), review |

## Rules

| # | Rule | Example |
|---|---|---|
| 1 | **One name per meaning, the same in every place.** Figma, CSS, Tailwind, Storybook and the docs use one name ([naming](naming.md)). | Figma `spacing/4` = CSS `--spacing-4` = class `p-4` |
| 2 | **Semantic aliases primitives.** No raw value outside the primitives. Need a new shade or size? Add it to the primitives first, then alias it. | `var(--colors-brand-700)`, never `#10687f` |
| 3 | **Components use semantic tokens only.** Primitive classes (`bg-brand-700`) are only for brand art (logo, landing page). | A button uses the brand fill token, not `bg-brand-700` |
| 4 | **Scales are closed.** A value that isn't in the scale has no class, and `npm run check:scales` fails on hand-typed values. | `p-4` works; `p-13`, `rounded-3xl` and `text-[13px]` don't |
| 5 | **Modes switch values, never components.** Components don't check the theme, the screen width or the language. | Dark = `.dark`, Tablet = `@media (width < 64rem)`, Mobile = `@media (width < 48rem)`, Arabic = `:lang(ar)` |
| 6 | **Component tokens are the exception** ([naming](naming.md) rule 10). Never copy a semantic token 1:1. | `--control-height` is one height that Button, Input and Select share; `--button-bg` would only copy the brand fill |
| 7 | **Every text and UI pair passes WCAG AA**, in Light and Dark: 4.5:1 for text, 3:1 for icons and UI. `npm run tokens:json` measures every pair. | Secondary text on a card, in both modes |
| 8 | **A rename happens in all three code places in one commit**: the CSS file, the doc and the Storybook story; Figma follows at the sync. Collections are capitalized (`Color`), files and groups use small letters (`colors`, `bg`), and a group is named after its token word (`--spacing-*` → `spacing`; typography uses the CSS property, see [naming](naming.md)). `npm run check:names` fails when they differ. | Renaming `space` to `spacing` changes `dimension.md`'s `### spacing` and the `spacing` story together |

## Changing a token

1. **Propose it** in [`proposals/`](../proposals/) when it changes more than one value: what, why, and what you'll see change.
2. **Edit the CSS** in `src/styles/tokens/`.
3. **Fix the components** that used a removed value.
4. **Regenerate and check**: `npm run tokens:json` (reports any pair below AA), then `npm run tokens:docs`, then `npm run check:scales` and `npm run check:names`.
5. **Review in Storybook** before committing.
6. **Update the group doc** in the same commit.
7. **Update the README only if the structure changed**: a new collection or group, a new rule, or a finished phase. Values never go in the README.
8. **Figma** follows later ([README › Figma](../README.md#6-figma)).
