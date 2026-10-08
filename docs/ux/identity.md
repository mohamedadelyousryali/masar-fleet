# Brand identity: Petrol

Decided by the product owner (October 2026). Built on branch `ux/identity`. Token values live in `src/app/globals.css`; this file explains them and sets the rules for using them.

> **الملخّص**
> مسار منصّة تشغيل هادئة ودقيقة يعتمد عليها مدير الأسطول طوال يومه. لوننا هو **البترولي** (`#10687f`): لون عميق بين التيل والأزرق. يوحي بالطريق والماء والثقة، ويبقى بعيدًا عن أخضر الحالة. المحايدات **أردوازية** فيها لمسة برودة خفيفة جدًا، ولها نفس درجة اللون في الوضعين.
> الأسطح طبقات واضحة: خلفية خلفية، ثم لوحة، ثم بطاقة. كل طبقة أفتح من التي تحتها بفارق إضاءة محسوب.
> في الوضع الداكن نفتّح العلامة ولا نعكسها. وألوان الحالة لا تستخدم لون العلامة أبدًا.
> كل نص أساسي وثانوي يحقق تباين 4.5:1 على الأقل. ألوان الحالة والرابط والنص الخافت كذلك. النص الباهت يحقق 3:1 على الأقل.

## Who Masar is

Masar (مسار, "the route") is the screen a Saudi fleet office keeps open all day. People use it to see where every truck is, what needs attention, and who is handling it. The visual identity serves that job.

| Trait | What it means on screen |
|---|---|
| **Arabic-first** | RTL is the default layout. Arabic type sets the rhythm. Latin and numbers sit inside it. Colors must read well next to dense Arabic text and Saudi plates, not only next to English. |
| **Calm** | The interface is quiet so the problems are loud. Brand color is used sparingly. Large areas stay neutral. Saturated color belongs to status and data. |
| **Precise** | Every color step has a measured job: a lightness step, a contrast ratio, a meaning. Nothing is "about right". |
| **Operational trust** | The same thing always looks the same. Green always means OK. The brand never pretends to be a status. Dark mode is the same product at night, not a different one. |

## Why Petrol

Petrol is a deep teal-blue: `oklch(0.48 0.084 222)`, `#10687f`.

- **It is the route.** It carries the depth of a highway at dusk and of Gulf water. It is cool and steady, the color of a system that is in control. It is not the color of an alarm.
- **It is ours.** Fleet telematics is dominated by bright cobalt blues and by red and green. Petrol is darker and greener than those blues, so Masar is recognisable in a screenshot and on a wall display.
- **It leaves room for status.** At hue 222 it is about 72° away from the status green (150) and well away from info blue (265). An "Available" badge never reads as brand, and a brand button never reads as "OK".
- **It is accessible on both surfaces.** On white it reaches 6.2:1 with white text. Lightened for dark mode it reaches 7.4:1 with dark text. One hue family works in both modes.
- **It is restrained.** Its chroma is moderate (0.084), so it looks serious in a B2B tool and never neon.

## Brand ramp: `--brand-*`

The ramp is a reference. Components use the semantic tokens below, not ramp steps directly. Hue drifts from 212 to 228 as it darkens so the ramp stays in gamut and the dark end stays rich.

| Step | oklch | Hex | Typical use |
|---|---|---|---|
| `--brand-50` | 0.975 0.012 212 | `#eef9fb` | Tinted page wash (rare) |
| `--brand-100` | 0.948 0.025 213 | `#dcf3f8` | |
| `--brand-200` | 0.900 0.045 214 | `#bde6f0` | |
| `--brand-300` | 0.830 0.068 215 | `#94d3e3` | |
| `--brand-400` | 0.745 0.088 216 | `#65bbd0` | Dark-mode primary (near) |
| `--brand-500` | 0.650 0.100 218 | `#369eb8` | |
| `--brand-600` | 0.560 0.095 220 | `#1b819b` | Light focus ring |
| **`--brand-700`** | **0.480 0.084 222** | **`#10687f`** | **Core brand. Light primary, links** |
| `--brand-800` | 0.410 0.070 224 | `#115266` | Light hover, text on brand-subtle |
| `--brand-900` | 0.340 0.057 226 | `#0e3e4e` | |
| `--brand-950` | 0.260 0.042 228 | `#092834` | Ink on dark-mode primary |

## Neutral ramp: `--neutral-*` (Slate)

The neutrals carry a very small cool tint: chroma 0.002 to 0.014 at hue 255 to 260. That is about 38° bluer than the brand, so petrol stands out against the grays instead of blending into them. Light and dark use the same family.

| Step | oklch | Hex |
|---|---|---|
| `--neutral-0` | 1 0 0 | `#ffffff` |
| `--neutral-25` | 0.987 0.002 255 | `#fafbfc` |
| `--neutral-50` | 0.975 0.003 255 | `#f5f7f9` |
| `--neutral-100` | 0.952 0.005 255 | `#edeff2` |
| `--neutral-200` | 0.905 0.006 255 | `#dde0e4` |
| `--neutral-300` | 0.850 0.009 255 | `#caced4` |
| `--neutral-400` | 0.700 0.012 257 | `#9a9fa6` |
| `--neutral-500` | 0.560 0.014 258 | `#6f757d` |
| `--neutral-600` | 0.460 0.014 258 | `#535860` |
| `--neutral-700` | 0.370 0.014 258 | `#3b4047` |
| `--neutral-800` | 0.300 0.013 260 | `#2a2e34` |
| `--neutral-850` | 0.270 0.013 260 | `#23272d` |
| `--neutral-900` | 0.235 0.012 260 | `#1b1e24` |
| `--neutral-925` | 0.200 0.011 260 | `#13161b` |
| `--neutral-950` | 0.168 0.010 260 | `#0c0f13` |

## Surfaces: the layer stack

The app shell is inset. A **backdrop** (`--sidebar`) holds the navigation. A **panel** (`--canvas`) sits on it and holds the page. **Cards** sit on the panel. **Popovers** float above cards. Each layer is told apart by a lightness step (ΔL, in OKLCH lightness) and by a solid border.

Rule: **the higher the layer, the lighter it is**, in both modes. Shadows are a small extra in light mode only. Lightness does the work.

### Light

| Layer | Token | oklch | Hex | ΔL |
|---|---|---|---|---|
| Backdrop | `--sidebar` | 0.952 0.005 255 | `#edeff2` | – |
| Panel | `--canvas` | 0.987 0.002 255 | `#fafbfc` | +0.035 vs backdrop |
| Card | `--card`, `--background` | 1 0 0 | `#ffffff` | +0.013 vs panel |
| Popover | `--popover` | 1 0 0 | `#ffffff` | 0 (lifted by shadow) |
| Muted fill | `--muted` | 0.962 0.004 255 | `#f1f3f5` | −0.038 vs card |
| Hover | `--accent`, `--secondary` | 0.952 0.005 255 | `#edeff2` | −0.048 vs card |
| Nav hover / active | `--sidebar-accent` | 0.918 0.007 255 | `#e1e4e9` | −0.034 vs backdrop |
| Selected | `--brand-subtle` | 0.958 0.020 214 | `#e3f5f9` | −0.042 vs card |
| Border | `--border`, `--sidebar-border` | 0.905 0.006 255 | `#dde0e4` | 1.33:1 on card |
| Input border | `--input` | 0.872 0.008 255 | `#d1d5da` | |

In light mode the big step is backdrop to panel (0.035). The card sits only 0.013 above the panel. That is on purpose: white cards on a near-white panel feel open, and the border (1.33:1) draws the edge.

### Dark

| Layer | Token | oklch | Hex | ΔL |
|---|---|---|---|---|
| Backdrop | `--sidebar` | 0.168 0.010 260 | `#0c0f13` | – |
| Panel | `--canvas` | 0.200 0.011 260 | `#13161b` | +0.032 |
| Card | `--card`, `--background` | 0.230 0.012 260 | `#1a1d23` | +0.030 |
| Popover | `--popover` | 0.250 0.013 260 | `#1e2228` | +0.020 |
| Muted fill | `--muted` | 0.255 0.012 260 | `#1f2329` | +0.025 vs card |
| Hover | `--accent`, `--secondary` | 0.272 0.013 260 | `#23272d` | +0.042 vs card |
| Nav hover / active | `--sidebar-accent` | 0.235 0.012 260 | `#1b1e24` | +0.067 vs backdrop |
| Selected | `--brand-subtle` | 0.300 0.042 222 | `#12323d` | +0.070 vs card |
| Border | `--border`, `--sidebar-border` | 0.300 0.013 260 | `#2a2e34` | +0.070 vs card |
| Input border | `--input` | 0.340 0.014 260 | `#34383f` | |

In dark mode every layer steps up by about 0.03. Steps of 0.02 to 0.04 are visible without looking banded. Hover lifts further than a layer step (+0.042) so it is never mistaken for a nested card. Borders are lighter than the card, never darker.

Borders are solid colors, not transparent overlays, so they look the same on every surface.

## Dark mode philosophy

Dark mode is Masar at night: the same product, the same hierarchy, the same meanings.

1. **A cool tint, not pure gray.** Darks carry chroma 0.010 to 0.013 at hue 260. That is enough to feel deliberate and to match the light-mode slate. It is not enough to look navy. The tint is bluer than the brand, so petrol still stands out.
2. **The brand is lightened, not flipped.** Brand-700 on a dark card would be 2.65:1, which is unreadable. In dark mode `--primary` becomes `oklch(0.76 0.088 216)` (`#6abfd5`) with brand-950 ink (7.4:1). Links use `--brand-text` `oklch(0.79 0.082 215)`. The hue stays petrol, the lightness changes, and the chroma stays calm.
3. **Status colors are re-tuned, not inverted.** Each status keeps its hue and becomes lighter so it reads on dark cards and on its own tinted badge.
4. **Depth is lightness.** Higher layers are lighter, because shadows barely show on dark surfaces.
5. **No pure black, no pure white.** The deepest surface is `#0c0f13`. Text is `#f0f2f4`. This keeps halation down during long night shifts.

## Brand tokens

| Role | Token | Light | Dark |
|---|---|---|---|
| Primary button fill | `--primary` | 0.480 0.084 222 `#10687f` | 0.760 0.088 216 `#6abfd5` |
| Primary button text | `--primary-foreground` | 0.990 0.004 212 `#f9fcfd` | 0.260 0.042 228 `#092834` |
| Primary hover | `--primary-hover` | 0.410 0.070 224 `#115266` | 0.810 0.075 215 `#87cedf` |
| Links, brand icons | `--brand-text` | 0.480 0.084 222 `#10687f` | 0.790 0.082 215 `#7ac8db` |
| Selected row, active filter | `--brand-subtle` | 0.958 0.020 214 `#e3f5f9` | 0.300 0.042 222 `#12323d` |
| Text on selected | `--brand-subtle-foreground` | 0.410 0.070 224 `#115266` | 0.870 0.055 214 `#abdeea` |
| Logo tile, active nav marker | `--sidebar-primary` (+ `-foreground`) | same as primary | same as primary |
| Focus ring | `--ring`, `--sidebar-ring` | 0.560 0.095 220 `#1b819b` | 0.700 0.095 216 `#4eadc4` |

Hover goes **darker** in light mode and **lighter** in dark mode. Either way it moves away from the surface.

## Text hierarchy

Four levels. Each has one job.

| Level | Token | Light | Dark | Use |
|---|---|---|---|---|
| Primary | `--foreground` (and `--card-`, `--popover-`, `--accent-`, `--secondary-`, `--sidebar-foreground`) | 0.205 0.014 258 `#13171e` | 0.960 0.004 255 `#f0f2f4` | Headings, body, values, names |
| Secondary | `--foreground-secondary` | 0.405 0.014 258 `#444951` | 0.810 0.010 258 `#bdc1c7` | Table cells, descriptions, plates |
| Muted | `--muted-foreground` | 0.525 0.014 258 `#656b73` | 0.690 0.013 258 `#969ca4` | Labels, captions, timestamps, meta |
| Faint | `--foreground-faint` | 0.620 0.012 258 `#82868e` | 0.580 0.013 258 `#767b82` | Placeholders, disabled, decorative only |

Faint is never used for information someone needs to read. If it matters, use muted or above.

## Status colors

Status means state: OK, info, warning, danger, inactive. Each meaning has one color, and **status never uses the brand color**. Petrol is for "this is Masar" and "you can act here", never for "this is fine".

| Meaning | Token | Light | Dark |
|---|---|---|---|
| OK / available / on time | `--status-ok` | 0.505 0.130 150 `#167839` | 0.760 0.150 152 `#5bcc80` |
| Info / in progress / in maintenance | `--status-info` | 0.520 0.165 265 `#3961c6` | 0.745 0.125 265 `#86aafc` |
| Warning (fill, dot, icon) | `--status-warn` | 0.780 0.150 75 `#efa831` | 0.800 0.150 75 `#f5ae39` |
| Warning (text) | `--status-warn-foreground` | 0.520 0.115 62 `#97570d` | 0.840 0.135 80 `#f8c05a` |
| Danger / blocked / critical | `--status-danger`, `--destructive` | 0.530 0.195 27 `#c32324` | 0.710 0.170 24 `#fa706c` |
| Inactive / stopped / offline | `--status-neutral` | 0.525 0.014 258 `#656b73` | 0.690 0.013 258 `#969ca4` |

Rules:

- A badge is a 12% tint of the status color with the status color as text (warning uses a 15% tint and `--status-warn-foreground`). Every status text reaches 4.5:1 on the card and on its own tint.
- Status always comes with a label, and with an icon or dot. Color is never the only signal.
- Text on a solid status fill uses the card's ink for that mode, not a fixed white. In dark mode the status colors are light, so white text on them fails.
- Map markers, chart thresholds and badges use the same status tokens. The map's "stopped" state is `--status-neutral`.

## Chart palette

Categorical colors are assigned in this fixed order and never cycled. The palette leaves out status green and red on purpose, so a series never looks like a status. Dark mode has its own validated steps.

| Slot | Token | Light | Dark | Name |
|---|---|---|---|---|
| 1 | `--chart-1` | 0.600 0.105 222 `#1a8ead` | 0.640 0.105 220 `#2b9bb8` | Petrol |
| 2 | `--chart-2` | 0.655 0.180 42 `#e76224` | 0.640 0.165 42 `#dc632e` | Orange |
| 3 | `--chart-3` | 0.520 0.170 285 `#6353c5` | 0.580 0.160 292 `#7e64d0` | Violet |
| 4 | `--chart-4` | 0.770 0.160 78 `#eba503` | 0.665 0.135 75 `#c38616` | Gold |
| 5 | `--chart-5` | 0.680 0.150 350 `#db6ea5` | 0.650 0.160 352 `#d56099` | Magenta |
| 6 | `--chart-6` | 0.800 0.008 255 `#babec3` | 0.440 0.012 260 `#4f5359` | Other / rest |

Usage rules:

- **Fixed order, color follows the entity.** The first series is always petrol. A filter that hides a series does not repaint the others.
- **Five series at most.** A sixth and beyond fold into "Other" (`--chart-6`) or split into small multiples. New hues are never generated.
- **Slots 1 to 3 are safe in any combination**, including for color-blind readers. With 4 or 5 series, always show a legend and label the lines directly.
- **Light-mode gold is low contrast (2.1:1 on white).** Gold series always carry a visible label or value.
- **When a chart shows state** (on time vs late, OK vs overdue), use the status tokens, not chart slots.
- **Text is never colored by series.** Values, labels and legends use the text tokens. A colored dot or swatch next to them carries the identity.
- **One y-axis per chart.** Two measures of different scale get two charts.
- One series uses `--chart-1` and needs no legend. The title names it.

## Focus ring

- Use `--ring` at **full strength**: a 2px outline with a 2px offset (`outline-ring`, not `outline-ring/50`).
- At full strength the ring reaches 4.5:1 on light cards and 6.5:1 on dark cards. At half strength it falls below the 3:1 minimum for non-text elements.
- Focus is always visible on keyboard focus, including on brand buttons. The offset keeps the ring clear of the button fill.
- Inputs show focus with the ring, not by changing the border color alone.

## Contrast guarantees

All figures are WCAG 2 contrast ratios computed from the token values, across every surface the text can sit on (backdrop, panel, card, muted, hover, selected).

| Pair | Light | Dark | Minimum |
|---|---|---|---|
| `--foreground` on all surfaces | 15.6–17.9 | 12.0–17.1 | 4.5 |
| `--foreground-secondary` on all surfaces | 7.8–9.0 | 7.5–10.6 | 4.5 |
| `--muted-foreground` on all surfaces | 4.69–5.39 | 4.86–6.92 | 4.5 |
| `--foreground-faint` on all surfaces | 3.17–3.64 | 3.15–4.48 | 3.0 |
| `--brand-text` on all surfaces | 5.53–6.36 | 7.15–10.18 | 4.5 |
| `--primary-foreground` on `--primary` | 6.19 | 7.38 | 4.5 |
| `--primary-foreground` on `--primary-hover` | 8.41 | – | 4.5 |
| `--ring` on `--card` | 4.51 | 6.52 | 3.0 |
| `--status-ok` text: card / own badge | 5.53 / 4.68 | 8.35 / 6.64 | 4.5 |
| `--status-info` text: card / own badge | 5.68 / 4.81 | 7.38 / 5.95 | 4.5 |
| `--status-warn-foreground`: card / own badge | 5.70 / 5.13 | 10.21 / 7.55 | 4.5 |
| `--status-danger` text: card / own badge | 5.84 / 4.80 | 6.08 / 5.13 | 4.5 |
| `--border` on `--card` | 1.33 | 1.24 | decorative |

Any new color pair is checked numerically before it ships. Do not judge contrast by eye.

## Do and don't

**Do**

- Use semantic tokens (`--primary`, `--brand-text`, `--status-ok`, …) in components. Use Tailwind utilities that map to them (`bg-primary`, `text-brand-text`, `bg-status-ok/12`).
- Keep one primary button per view. Everything else is ghost, outline or secondary.
- Use `--brand-subtle` for the selected row, the active filter chip and the current item.
- Stack surfaces in order: backdrop, then panel, then card, then popover.
- Pair every status color with a label and an icon or dot.
- Test every screen in both modes, in RTL, with real Arabic content.

**Don't**

- Don't write hex, `rgb()` or raw `oklch()` in components. That includes logos, maps, charts and landing pages. If a color is missing, add a token.
- Don't use petrol to mean "OK", "active" or "online". Those are status colors.
- Don't use status colors for decoration, brand moments or chart series.
- Don't put fixed `text-white` on a status fill or on `--primary`. Use the matching `-foreground` token.
- Don't use the light-mode brand-700 on dark surfaces. Dark mode has its own brand values.
- Don't use faint text for anything a user must read.
- Don't add transparency to borders or the focus ring.
- Don't create a new gray. Every neutral comes from the slate ramp.

**Allowed exception:** the Saudi plate component keeps its official black-on-white look in both modes. It is a real-world object, not UI chrome.

## Token map

All tokens are defined in `src/app/globals.css` under `:root` (light) and `.dark`. The tokens marked new are exposed to Tailwind through `@theme inline` as `--color-<name>`.

| Group | Tokens |
|---|---|
| Ramps (reference) | `--brand-50` … `--brand-950`, `--neutral-0` … `--neutral-950` (new) |
| Surfaces | `--sidebar`, `--canvas`, `--card`, `--background`, `--popover` |
| Fills | `--muted`, `--accent`, `--secondary`, `--sidebar-accent` |
| Lines | `--border`, `--input`, `--sidebar-border` |
| Text | `--foreground`, `--card-foreground`, `--popover-foreground`, `--accent-foreground`, `--secondary-foreground`, `--sidebar-foreground`, `--sidebar-accent-foreground`, `--foreground-secondary` (new), `--muted-foreground`, `--foreground-faint` (new) |
| Brand | `--primary`, `--primary-foreground`, `--primary-hover` (new), `--brand-text` (new), `--brand-subtle` (new), `--brand-subtle-foreground` (new), `--sidebar-primary`, `--sidebar-primary-foreground` |
| Focus | `--ring`, `--sidebar-ring` |
| Status | `--status-ok`, `--status-info`, `--status-warn`, `--status-warn-foreground`, `--status-danger`, `--destructive`, `--status-neutral` (new) |
| Charts | `--chart-1` … `--chart-5`, `--chart-6` (new) |
| Shape | `--radius` (0.625rem) |
