# typography

Primitives · Figma: Primitives › `typography/*` · Modes: Value

The raw type values: size, weight, line height, letter spacing and family.

| Code | Storybook |
|---|---|
| [`src/styles/tokens/primitives/typography.css`](../../../src/styles/tokens/primitives/typography.css) | Foundations › Primitives › typography |

## Tokens

### size

Each size carries its own line height.

| Token | Value | Used for |
|---|---|---|
| `--text-2xs` | 11px · line 16px | Sidebar group labels, counts, plate |
| `--text-xs` | 12px · line 16px | Captions, badges, timestamps |
| `--text-sm` | 14px · line 20px | Body text in the office app, tables |
| `--text-base` | 16px · line 24px | Card titles, large body |
| `--text-lg` | 18px · line 28px | Body text in the driver app |
| `--text-xl` | 20px · line 28px | Section titles |
| `--text-2xl` | 24px · line 32px | Page titles, KPI numbers |
| `--text-4xl` | 36px · line 40px | Display: driver hero, landing |
| `--text-5xl` | 48px · line 48px | Display: landing |
| `--text-6xl` | 60px · line 60px | Display: landing hero |

### weight

| Token | Value | Used for |
|---|---|---|
| `--font-weight-normal` | 400 | Body text |
| `--font-weight-medium` | 500 | Labels, table heads, buttons |
| `--font-weight-semibold` | 600 | Titles, numbers |
| `--font-weight-bold` | 700 | Emergency labels |

### line-height

| Token | Value | Used for |
|---|---|---|
| `--leading-none` | 1 | Plates, badges |
| `--leading-tight` | 1.25 | Headings, card titles |
| `--leading-relaxed` | 1.625 | Long text |
| `--leading-loose` | 2 | Urdu (Nastaliq) |

### letter-spacing

| Token | Value | Used for |
|---|---|---|
| `--tracking-tight` | −0.025em | Latin headings |
| `--tracking-normal` | 0em | Everything else |
| `--tracking-wide` | 0.025em | Latin small labels |

### family

| Token | Value | Used for |
|---|---|---|
| `--font-sans` | IBM Plex Sans Arabic | All Arabic and Latin text |
| `--font-mono` | Geist Mono | IDs, the Latin row of a plate |
| `--font-urdu` | Noto Nastaliq Urdu | Driver app in Urdu |
| `--font-hindi` | Noto Sans Devanagari | Driver app in Hindi |
| `--font-bengali` | Noto Sans Bengali | Driver app in Bengali |

## Rules

1. Closed: a size, weight, line height or letter spacing that isn't here has no class (`text-3xl`, `font-extrabold`).
2. Letter spacing is Latin only. In Arabic, Urdu, Hindi and Bengali it resolves to 0, because it pulls joined letters apart.
3. Families are loaded in `app/[lang]/layout.tsx` (driver scripts in `driver/layout.tsx`) and mapped in `globals.css`.
