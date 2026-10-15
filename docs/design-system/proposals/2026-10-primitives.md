# Proposal: our own primitives

| | |
|---|---|
| **Status** | Draft, waiting for review |
| **Branch** | `ds/primitives` |
| **Tier** | 01 · Primitives |
| **Rule** | Nothing gets committed until it has been reviewed in Storybook |

---

## In one minute

Primitives are the raw values of the system, like the **Primitives** collection in Figma. It has four groups, the same four as Figma:

| Group | Figma name | Today in code | After this proposal |
|---|---|---|---|
| **Color** | `color/<hue>/<step>` | Ours, but every hue has a different number of steps (2 to 24) | Ours, **12 steps for every hue** |
| **Number** | `number/<px>` | Taken from Tailwind's default library; radius is calculated with multiplication | Ours, a **closed list**; radius points at numbers |
| **Opacity** | `opacity/<n>` | Any number works (`/15`, `/70` …) | Ours, a **closed list** of 10 values |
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

### Today

Every hue has a different set of steps, because steps were added one at a time while contrast was being tuned:

| Hue | Steps today |
|---|---|
| brand | 18 (25, 50, 75, 100, 200, 250 … 925, 950) |
| neutral | 24 (0, 25, 50, 75 … 875, 900, 925, 950) |
| green · blue · red | 8 each, picked by hand |
| amber | 6 |
| orange · violet · gold · magenta | 2 each |

### Proposed

**One ramp for every hue, 12 steps:**

`25 · 50 · 100 · 200 · 300 · 400 · 500 · 600 · 700 · 800 · 900 · 950`

- `700` is about the same darkness in every hue, so you can swap a hue and keep the step.
- Missing steps are calculated in OKLCH between the existing steps. Existing anchor values don't move.
- **Groups are by hue only**, in Figma and in code: `color/brand`, `color/neutral`, `color/green`, `color/red`, `color/orange` … There are no `status` or `data` folders in primitives. "Status" and "chart" are meanings, so they belong to the semantic tier (`status/success → green/700`, `chart/1 → orange/500`). Storybook keeps showing them in groups only as documentation.

### What you'll see change

Semantic tokens that point at a half step (75, 250, 350, 450, 550, 650, 750, 850, 875, 925) move to the nearest of the 12 steps. The color moves slightly.

- `brand/700` (primary) and `brand/25` keep their exact values.
- Every moved pair (text on its surface) gets its contrast re-checked.
- If Dark surfaces need more than 800/900/950, we add an exception for neutral only.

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

### Today

Any opacity works (`bg-primary/15`, `opacity-70`). Twelve different values are in use.

### Proposed

`opacity/*`, a closed list of 10 values, the same idea as Figma's `opacity/*` group:

`0 · 5 · 10 · 20 · 30 · 40 · 50 · 60 · 80 · 100`

| Today | Uses | Moves to |
|---|---|---|
| `15` | 11 | 10 or 20 (picked per place, checked in Storybook) |
| `70` | 6 | 60 or 80 |

Opacity is used for disabled controls (50), tinted fills (`bg-primary/10`) and overlays. Tailwind accepts any number after `/`, so the list is enforced by the hand-typed value check (Decision C), not by the theme.

---

## 4. Typography

### Two tiers, like Figma

| Tier | What | Example |
|---|---|---|
| **Primitives** (this proposal) | Raw values: size, line height, weight, letter spacing, family | `font/size/14`, `font/line-height/20` |
| **Semantic** (next proposal) | Text styles that combine primitives, with one mode per script (Arabic, Urdu …) | `Body/Default` = 14 / 20 / Regular |

Components will use text styles (`text-body`), not raw sizes (`text-sm`). That change comes with the semantic proposal.

### Size and line height

Each size comes with its line height, like a Figma text style:

| Size / line height | Figma today | Code today | Uses | Proposed |
|---|---|---|---|---|
| **11 / 16** | `type/plate` 11 | `text-[11px]` and `text-[10px]` typed by hand | 26 | **New step.** Sidebar group labels, counts, plate. 10px is too small for Arabic, so it moves to 11 |
| 12 / 16 | caption | `text-xs` | 284 | Keep |
| 14 / 20 | body | `text-sm` | 395 | Keep. **Decision A** (13px) |
| 16 / 24 | body-lg | `text-base` | 22 | Keep |
| 18 / 28 | lead | `text-lg` | 49 | Keep |
| 20 / 28 | title | `text-xl` | 20 | Keep |
| 24 / 32 | heading | `text-2xl` | 36 | Keep |
| 30 / 36 | — | `text-3xl` | 3 | **Remove** (driver safety screen → 24 or 36). **Decision B** |
| 36 / 40 | — | `text-4xl` | 16 | Keep, display only (landing, driver hero) |
| 48 / 48 | — | `text-5xl` | 10 | Keep, display only (landing) |
| 60 / 60 | display 56 | `text-6xl` | 3 | Keep, display only (landing hero) |

### Weight

`400 Regular · 500 Medium · 600 SemiBold · 700 Bold`, the same as Figma. `800 ExtraBold` (1 use) moves to Bold.

Urdu, Hindi and Bengali don't have every weight. Their remap stays in the semantic tier, as script modes.

### Line height (named)

`none 1` (plates, badges) · `tight 1.25` (headings) · `relaxed 1.625` (long text). Every size also has its own paired line height (the table above). `snug`, `loose` and number line heights go to the nearest of these.

### Letter spacing

| Name | Value | Rule |
|---|---|---|
| `tight` | −0.025em | **Latin only** |
| `normal` | 0 | Everywhere |
| `wide` | 0.025em | Latin only |

**Fix:** Arabic letters are joined, so letter spacing breaks the words apart. Today `tight` applies to Arabic too. After this change it's 0 in every non-Latin script, the same as Figma.

### Family

No change: IBM Plex Sans Arabic for Arabic and Latin, script fonts for Urdu, Hindi and Bengali, and Geist Mono for IDs and the Latin plate row.

---

## Decisions needed

| | Question | Recommendation | Why |
|---|---|---|---|
| **A** | 13px is typed by hand 33 times (tables, sidebar, menus). Make it 14, or add a 13 step? | **Make it 14** | Figma's body is 14, Arabic reads better at 14, and it keeps one body size. Tables get 1px larger. You'll see it in Storybook first |
| **B** | Remove `rounded-3xl` (22) and `text-3xl` (30)? | **Remove** | 3 uses each, and both are off the scale |
| **C** | Add a check that fails the build when someone types a value by hand (`text-[13px]`)? | **Add it** | Without it, the closed scales open again within weeks |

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

1. The final values move into the tier docs (`01-primitives/color.md`, `number.md`, `typography.md`). Those become the reference.
2. This file becomes a short **decision record**: what was decided and why. It stays, so in a year you can still see why radius is 18 and not 22.
