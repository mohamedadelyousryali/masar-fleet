# Components

Rules · applies to every component in `src/components/{atoms,molecules,organisms}/`

How a component is built, named and documented, so every component reads the same in Figma, code, Storybook and the docs. Token names follow [naming](naming.md); token use follows [usage](usage.md).

| Applies to | Checked by |
|---|---|
| Component code, its story, its doc, its Figma component set | `npm run check:scales`, `npm run check:names`, review against this page |

## 1. Properties: one name in Figma and in code

A property has the same name and the same values everywhere. Figma uses Title Case for the property and lowercase for every value; code uses camelCase for the prop and the same lowercase values.

| Figma property | Kind in Figma | Code prop | Values | Default | Means |
|---|---|---|---|---|---|
| `Variant` | Variant | `variant` | `solid` · `subtle` · `outline` · `ghost` · `link` (each component uses the subset it needs). Button has one axis instead, with no `Tone`: `primary` · `secondary` · `ghost` · `danger` · `info` · `success` · `warning` · `link` | `solid`, unless the component's doc names another (Badge `subtle`, Radio `ghost`) | How strong it looks: emphasis, not meaning |
| `Tone` | Variant | `tone` | `brand` · `neutral` · `info` · `success` · `warning` · `danger` (· `current` for icons and spinners: the parent's text color, so it reads on any fill) | the variant's first tone: `brand` for solid controls, `neutral` for subtle, outline and ghost and for indicators, `current` for icons and spinners | What it means: the color family, from the `--color-*-{tone}` tokens |
| `Size` | Variant | `size` | `sm` · `md` · `lg` (controls); indicators may add `xs` · `xl` | `md` | Where it sits in the page. A fixed height, the same on every screen |
| `State` | Variant | — (comes from the DOM) | `default` · `hover` · `pressed` · `focused` · `disabled` · `read-only` · `loading` · `error` | `default` | Figma draws each state; code gets it from `:hover`, `:active`, `:focus-visible`, `disabled`, `readOnly`, `loading`, `aria-invalid` |
| `Checked` / `Selected` | Variant | `checked` / `selected` | `false` · `true` (· `indeterminate` for Checkbox) | `false` | A separate axis from `State`, so `focused` + `checked` exists |
| `Icon only` | Variant | `iconOnly` | `false` · `true` | `false` | Square, no label. Needs an `aria-label` in code |
| `Leading icon` | Boolean + Instance swap | `leadingIcon` | an icon | none | Icon before the label. **Leading/Trailing, never Left/Right**: in Arabic the leading side is the right |
| `Trailing icon` | Boolean + Instance swap | `trailingIcon` | an icon | none | Icon after the label |
| `Label` | Text | `children` (or `label`) | text | — | The visible text. Never hard-coded inside the component |
| `Description` / `Helper` | Boolean + Text | `description` / `hint` | text | none | Secondary text under the main text |
| `Error` | Text | `error` | text | none | Shown only in the `error` state |
| `Shape` | Variant | `shape` | `text` · `rect` · `circle` · `control` | per component | What a placeholder stands in for (Skeleton) |

- **Property order in Figma:** Variant → Tone → Size → State → Checked → booleans → text.
- **A property the table doesn't list** is fine when a component needs it (Switch `controlPosition`, Badge `count` and `pulse`). Its doc names it, and it follows the same casing and value rules.
- **Surfaces have no variant.** Card has one edge treatment; a one-off edge (dashed) is a class, not a variant.
- **Booleans instead of variants** when a part only shows or hides (an icon, a description, a dismiss button). A new variant axis only when the part changes the layout or the colors.
- **Private parts** start with `_` in Figma (`_Menu Item`) and are not exported on their own in code, or only as part of their parent (`DropdownMenuItem` inside `DropdownMenu`). They have no page of their own; the parent's page documents them in Anatomy.
- **No new name for an old idea.** `danger`, not `destructive` or `error`, for the red tone (the tokens say `danger`). `disabled`, not `inactive`. `md`, not `default`, for the middle size.

## 2. Sizes

A size says where a control sits in the page, not which device it is on. Its height is a fixed token, the same on every screen; only the invisible touch area grows to `--control-touch-target` (44) on touch screens. Code sets the height from the token; Figma binds the frame's fixed height to the same variable, with horizontal padding and the content centered.

| Size | Height | Token | Used for |
|---|---|---|---|
| `sm` | 28 | `--control-height-sm` | Inside table rows, card actions, filters |
| `md` | 36 | `--control-height` | The default: forms, page headers, sheets, sign-in |
| `lg` | 48 | `--control-height-lg` | The main action on a phone screen (driver app), full width |

Padding, gap, icon size and corner radius come from `--control-padding-x`, `--control-gap`, `--control-icon-size` and `--control-border-radius` for `md`, and from the spacing, icon-size and border-radius scales for the others. A component never picks a raw number.

## 3. States

Every interactive component has every state below, and its doc lists the tokens for each one.

| State | Code | Rule |
|---|---|---|
| `default` | — | — |
| `hover` | `:hover` (only on devices with a pointer: `hover:` in Tailwind v4 already checks `(hover: hover)`) | One step stronger: `*-hover` token or the next fill |
| `pressed` | `:active` | Same as hover or one step stronger. No movement that shifts layout |
| `focused` | `focus-visible:focus-ring` (or `focus-ring-inset` inside a row) | Always visible on keyboard focus, never on mouse click. Never removed |
| `disabled` | `disabled` on native controls, `aria-disabled="true"` when it must stay focusable | Text `--color-text-disabled`, icon `--color-icon-disabled`; no `opacity-*` shortcuts that also fade the focus ring |
| `loading` | `loading` prop → `aria-busy="true"`, the Spinner atom, the control keeps its width | Not clickable while loading; the label stays for screen readers |
| `error` | `aria-invalid="true"` + `aria-describedby` to the error text | `--color-border-danger`; never color alone, the error text says what's wrong |

A state that can't happen is left out, and the doc says why: a switch or checkbox acts at once, so it has no `loading`; a badge isn't interactive, so it has no `hover`. Text fields show their focus ring on a click too, because browsers treat a click in a field as keyboard focus.

## 4. Every screen, theme and language

| Area | Rule |
|---|---|
| **Screens** | Desktop, tablet and mobile (`< 64rem`, `< 48rem`) and the driver app. Sizes are fixed tokens (section 2), never `md:`/`lg:` classes inside the component. A touch target is at least `--control-touch-target` (44 on touch screens) even when the visible part is smaller |
| **Themes** | Light and Dark from `.dark`. Colors only from semantic tokens, so Dark comes for free. A `dark:` class inside a component means a token is missing: add the token instead. Contrast passes AA in both (`npm run tokens:json`) |
| **Languages** | Arabic (RTL) and English (LTR) behave the same. Only logical properties: `ps`/`pe`, `ms`/`me`, `start`/`end`, `text-start`, `border-s`. Icons that point a direction (back, next, chevrons) flip in RTL; icons that don't (search, check, plus) never flip. Numbers, plates, phone numbers and code never mirror. No text inside the component: all copy comes from props, so `ar.json` and `en.json` stay the only source |
| **Motion** | Decorative motion (pulses, slides, hover lifts) stops under `motion-reduce:`. Motion that carries the message (a spinner turning) slows down instead of stopping |
| **Tokens** | Semantic tokens and the class names of the scales only. `npm run check:scales` fails on anything else |

## 5. The component doc

One page per component, `docs/design-system/03-components/<level>/<name>.md`, with these sections in this order. A section with nothing to say is left out, never filled with filler.

1. **Header:** name, level, one sentence on what it is, then a table: Code · Storybook · Figma · Status.
2. **When to use / When not to use:** and what to use instead.
3. **Anatomy:** a small diagram of the parts and a table `Part | What it is | Token`.
4. **Variants and tones:** a table `Variant | Tone | Use it for`.
5. **Sizes:** a table `Size | Height | Padding | Icon | Text style | Use it for`.
6. **States:** a table `State | Background | Text | Border | Icon` with token names.
7. **Behavior:** screens, themes, RTL, keyboard, loading, long text.
8. **Accessibility:** role, keyboard keys, what a screen reader says, contrast, touch target.
9. **Content:** how to write its text in Arabic and English (length, case, verbs).
10. **Do / Don't:** short pairs.
11. **Code:** the props table `Prop | Type | Default | Description`, then 2–3 short examples.
12. **Figma:** the properties table `Property | Kind | Values` so the component set can be built or checked against it.
13. **Related:** other components and when to pick them.

## 6. The component story

`src/stories/components/<level>/<name>.stories.tsx`, title `Components/<Level>/<name>`. The toolbar already switches Light/Dark and Arabic/English, so stories don't repeat them.

One story, one page. Every property is a control on the page itself (`PropControls` from `src/stories/kit/component.tsx`: a dropdown, a switch or a text box, named as in Figma and code), and under it one row shows the component in every state side by side. A property that another one makes meaningless is turned off (Icon only turns off Label and the icons). Changing a property changes the whole row, so one look shows a variant in all its states. No separate Variants, Sizes or In-context stories: the app is the context.

The page opens with the header table from the doc (Code · Doc · Figma · Status) and a link to the doc.
