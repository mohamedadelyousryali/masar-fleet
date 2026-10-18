# Proposal: our own primitives

| | |
|---|---|
| **Status** | Done. [01-primitives/](../01-primitives/) describes the result. Later changes: [2026-10-spacing-and-border-width.md](2026-10-spacing-and-border-width.md) (`number/3` and radius `2xs`/`sm` removed), [2026-10-typography.md](2026-10-typography.md) (property names, Urdu/Hindi/Bengali moved out, `2xs` removed), [2026-10-elevation.md](2026-10-elevation.md) (`box-shadow` added). Where this page and the docs disagree, the docs are current |
| **Branch** | `ds/primitives` |
| **Tier** | 01 · Primitives |

---

## In one minute

Primitives are the raw values of the system, like the **Primitives** collection in Figma. It has four groups, the same four as Figma:

| Group | Figma name | Today in code | After this proposal |
|---|---|---|---|
| **Color** | `color/<hue>/<step>` | Ours, but every hue has a different number of steps (2 to 24) | Ours, **12 steps for every hue** |
| **Number** | `number/<px>` | Taken from Tailwind's default library; radius is calculated with multiplication | Ours, a **closed list**; radius points at numbers |
| **Opacity** | `opacity/<n>` | Any number works (`/15`, `/70` …) | Ours, a **closed list** of 11 values |
| **Typography** | `font/size`, `font/line-height`, `font/weight`, `font/letter-spacing`, `font/family` | Taken from Tailwind's default library, plus 59 sizes typed by hand | Ours, a **closed list**, matching Figma |

"Closed" means a value that isn't in the list can't be used, so nobody can type `13px` or `22px` by hand.

**Brand stays.** No brand color changes. Every visual change is 1–4px or one color step, and you see each one in Storybook before it's committed.

---

## Words used in this file

| Word | Meaning | In Figma |
|---|---|---|
| Primitive | A raw value with no meaning: `14`, `#0e5e6f` | A variable in the Primitives collection (hidden from publishing) |
| Semantic | A value with a meaning that points at a primitive: `body size → 14` | A variable in Color, Dimension or Typography that aliases a primitive |
| Step | One value in a scale: `brand/700`, `number/16` | One variable in a group |
| Alias | A token that points at another token instead of holding a value | "Create alias" on a variable |
| Line height | Height of one line of text | Line height |
| Letter spacing | Space between letters. Tailwind calls it `tracking` | Letter spacing |

---

## 1. Color

**Built.** Reference: [01-primitives/colors.md](../01-primitives/colors.md).

- Every hue has the same 12 steps: `25 · 50 · 100 · 200 · 300 · 400 · 500 · 600 · 700 · 800 · 900 · 950`.
- Every hue uses brand's lightness at each step, so `700` is L 0.48 in every hue.
- **Brand and neutral:** their values at the 12 steps didn't change; only the half steps went.
- **Neutral keeps 850, 875 and 925.** Dark mode layers 7 surfaces in a narrow lightness range (sidebar, canvas, card, popover, hover, border), and 12 steps would merge some of them. This was the planned exception.
- **Status and data hues** were generated: chroma and hue follow each hue's old values, then they're clipped into sRGB so every hex is exact in Figma.

Every reference moved to the step with the nearest lightness:

| Was | Now |
|---|---|
| `brand-75` | `brand-100` |
| `brand-250` | `brand-200` |
| `brand-350` | `brand-300` |
| `brand-450` | `brand-400` |
| `brand-550` | `brand-600` |
| `brand-925` | `brand-950` |
| `neutral-0` | `white` |
| `neutral-75` | `neutral-100` |
| `neutral-150` | `neutral-200` |
| `neutral-250` | `neutral-300` |
| `neutral-350` | `neutral-300` |
| `neutral-450` | `neutral-500` |
| `neutral-550` | `neutral-500` |
| `neutral-650` | `neutral-700` |
| `neutral-750` | `neutral-700` |
| `green-75` | `green-100` |
| `green-250` | `green-300` |
| `green-350` | `green-400` |
| `green-650` | `green-700` |
| `green-925` | `green-950` |
| `blue-75` | `blue-100` |
| `blue-250` | `blue-300` |
| `blue-650` | `blue-600` |
| `blue-750` | `blue-700` |
| `blue-925` | `blue-950` |
| `amber-350` | `amber-300` |
| `amber-650` | `amber-600` |
| `amber-925` | `amber-950` |
| `red-75` | `red-100` |
| `red-250` | `red-300` |
| `red-450` | `red-400` |
| `red-650` | `red-600` |
| `red-925` | `red-950` |
| `orange-550` | `orange-500` |
| `violet-650` | `violet-600` |
| `magenta-450` | `magenta-500` |

Then contrast was re-checked on all 49 pairs, and 4 that fell below AA were moved one step darker:

| Token | Mode | Now | Contrast |
|---|---|---|---|
| `--muted` | Light | `neutral-50` (not 100, so it stays distinct from `--accent`) | — |
| `--muted-foreground` | Light | `neutral-600` | 6.67 on muted, 7.16 on background |
| `--warning-subtle-foreground` | Light | `amber-700` | 6.26 |
| `--foreground-faint` | Dark | `neutral-400` | 6.27 |

---

## 2. Number

### Today

- **Spacing** comes from Tailwind: one base unit of 4px, and any multiple works (`p-4` = 16, `p-13` = 52).
- **Radius** is calculated from one knob: `--radius` = 10, then `× 0.6`, `× 1.4`, `× 1.8` … This gives 14, 18, 22, 26, values that aren't on the number scale and that Figma can't express.

### Proposed

**One closed number scale (px)**, the same as `number/*` in Figma:

`0 · 1 · 2 · 3 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 20 · 24 · 28 · 32 · 36 · 40 · 44 · 48 · 56 · 64 · 80 · 96 · 9999`

Plus large steps for layout sizes only (sidebar, panels): `112 · 128 · 144 · 160 · 192 · 224 · 256 · 288 · 320 · 384`.

**Spacing** keeps Tailwind's step names (`p-4` = 16). They're used about 3,000 times, and Figma already uses the same names (`space/4`).

**Radius points at numbers.** No more multiplication:

| Figma | Code | Today | Proposed | Change you'll see |
|---|---|---|---|---|
| `radius/none` | `rounded-none` | 0 | `number/0` | none |
| `radius/2xs` | `rounded-2xs` | typed by hand (`rounded-[2px]`, 4 uses: chart dots, tooltip arrow) | `number/2` | none |
| `radius/xs` | `rounded-xs` | plain `rounded` = 4 (15 uses) | `number/4` | none |
| `radius/sm` | `rounded-sm` | 10 × 0.6 = 6 | `number/6` | none |
| `radius/md` | `rounded-md` | 10 × 0.8 = 8 | `number/8` | none |
| `radius/lg` | `rounded-lg` | 10 × 1 = 10 | `number/10` | none |
| `radius/xl` | `rounded-xl` | 10 × 1.4 = 14 | `number/14` | none |
| `radius/2xl` | `rounded-2xl` | 10 × 1.8 = 18 | `number/18` | none |
| `radius/full` | `rounded-full` | 9999 | `number/9999` | none |
| — | `rounded-3xl` | 22 | **removed** → `2xl` | 2 images get 4px less round |
| — | `rounded-4xl` | 26 | **removed** → `full` | none (Badge is already a pill) |

**Border width:** `0 · 1 · 2 · 3 · 4` (3 is the focus ring).

**Removed spacing steps** (one use each): `4.5` (18) → `5`, `52` → `48`, `60` → `56` or `64`.

---

## 3. Opacity

**Built** (step 2b). The final list and every decision are in [01-primitives/opacity.md](../01-primitives/opacity.md).

`0 · 5 · 10 · 20 · 30 · 40 · 50 · 60 · 80 · 90 · 100`

Changed from this proposal after counting every use in the code:

- **90 added.** It's used 9 times (hover on solid buttons, banners) and has no close neighbor on the list.
- **35 → 40.** The focus ring (`ring-ring/35`, 18 uses) wasn't counted before. 40 makes it a little stronger.
- **15 → 20**, not "10 or 20": light status tints stay visible.

Every value off the list moved to a step on it:

| Was | Now | Uses | Why |
|---|---|---|---|
| 8, 12 | 10 | 9 | Nearest |
| 15 | 20 | 11 | Light status tints stay visible |
| 35 | 40 | 18 | Focus ring: a little stronger is better for accessibility |
| 45 · 55 · 65 | 50 · 60 · 60 | 3 | Nearest |
| 70, 75 | 80 | 9 | Mostly muted text: a bit more contrast |
| 95 | 90 | 1 | The frosted header stays see-through |

Left as they are: the landing page's own CSS (`landing.css`) and the map layer paint (`opacity: 0.35`). They're brand art and map settings, not UI.

---

## 4. Typography

**Built.** Reference: [01-primitives/typography.md](../01-primitives/typography.md).

The scale is ours and closed in `primitives.css`: sizes `2xs` (11) to `2xl` (24), plus display `4xl`, `5xl` and `6xl`; weights 400–700; line heights `none`, `tight`, `relaxed` and `loose`; letter spacing `tight`, `normal` and `wide`.

| Was | Now | Uses |
|---|---|---|
| `text-[13px]` | `text-sm` (14) · Decision A | 33 |
| `text-[11px]`, `text-[10px]` | `text-2xs` (11) | 26 |
| `text-[12px]` | `text-xs` | 1 |
| `text-3xl` | `text-2xl` · Decision B | 2 |
| `leading-snug` | `leading-tight` | 5 |
| `font-extrabold` | `font-bold` | 1 |
| `tracking-widest` | `tracking-wide` | 1 |

- **`leading-loose` stays** (planned for removal). Urdu (Nastaliq) text uses it in the driver layout and on the landing page.
- **Letter spacing is Latin only.** `typography.css` sets `tight` and `wide` to 0 for Arabic, Urdu, Hindi and Bengali.
- **Left as they are:** the landing hero's own sizes (`text-[2.6rem]`, `leading-[1.1]` …). They're brand art.

---

## Decisions needed

| | Question | Recommendation | Why |
|---|---|---|---|
| **A** ✅ | 13px is typed by hand 33 times (tables, sidebar, menus). Make it 14, or add a 13 step? | **Made it 14** | Figma's body is 14, Arabic reads better at 14, and it keeps one body size. Tables get 1px larger. You'll see it in Storybook first |
| **B** ✅ | Remove `rounded-3xl` (22) and `text-3xl` (30)? | **Removed** | 3 uses each, and both are off the scale |
| **C** ✅ | Add a check that fails the build when someone types a value by hand (`text-[13px]`)? | **Added**: `npm run check:scales`, in CI | Without it, the closed scales open again within weeks |

---

## How it gets built

| Step | What | You review in Storybook | Commit |
|---|---|---|---|
| 1 | Number scale, radius, border width | Foundations/Dimension + components | `ds: close number scale, alias radius` |
| 2 | Typography scale, weights, letter spacing fix | Foundations/Typography + components | `ds: close type scale, Latin-only letter spacing` |
| 2b | Opacity list | Components with tints and disabled states | `ds: close opacity list` |
| 3 | Color: 12 steps per hue | Foundations/Primitives, Foundations/Color, contrast | `ds: one 12-step ramp per hue` |
| 4 | Hand-typed value check + docs | — | `ds: enforce closed scales` |

Each step is closed in code the same way color already is: the default Tailwind values are removed, and only ours are written.

## Not in this proposal: effects

**Effects (shadows and the focus ring)** are like Figma **effect styles**, not variables. One shadow combines a color, X/Y offsets, blur and spread. Those parts are primitives (color + number), and the effect itself has a meaning (`elevation/raised`, `focus/ring`), so it belongs to the **semantic** tier.

**Today in code there are no effect tokens at all:**

- Shadows come from Tailwind's default library (8 sizes in use: `shadow-xs` … `shadow-2xl`).
- 12 more shadows are typed by hand (`shadow-[0_30px_60px_…]`), mostly on the landing page.
- Figma had 6 effect styles (Shadow XS–LG, Focus/Ring, Focus/Ring Destructive). None of them exist in code.

They get their own file, `src/styles/tokens/elevation.css`, and doc, `02-semantic/elevation.md`, in the semantic proposal. Text styles and color roles come in that proposal too.

## What happens to this file

When the proposal is agreed and merged:

1. The final values move into the tier docs (`01-primitives/colors.md`, `number.md`, `typography.md`). Those become the reference.
2. This file becomes a short **decision record**: what was decided and why. It stays, so in a year you can still see why radius is 18 and not 22.
