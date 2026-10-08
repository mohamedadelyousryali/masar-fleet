# Typography — collection `Typography` (modes: Arabic · Latin · Urdu · Hindi · Bengali)

Values in px; aliases `Primitives/font/*`. Code: `--text-*`, `--font-*`.

## Families
| Variable | Code syntax | Arabic | Latin | Urdu | Hindi | Bengali |
|---|---|---|---|---|---|---|
| `font/family/sans` | `var(--font-sans)` | IBM Plex Sans Arabic | IBM Plex Sans Arabic | Noto Nastaliq Urdu | Noto Sans Devanagari | Noto Sans Bengali |
| `font/family/mono` | `var(--font-mono)` | Geist Mono | Geist Mono | Geist Mono | Geist Mono | Geist Mono |
| `font/family/plate` | `var(--font-sans)` | IBM Plex Sans Arabic (all modes) | | | | |

## Weights (per script)
| Variable | Code syntax | Arabic | Latin | Urdu | Hindi | Bengali |
|---|---|---|---|---|---|---|
| `font/weight/regular` | `var(--font-weight-normal)` | 400 | 400 | 400 | 400 | 400 |
| `font/weight/medium` | `var(--font-weight-medium)` | 500 | 500 | 400 | 400 | 400 |
| `font/weight/semibold` | `var(--font-weight-semibold)` | 600 | 600 | 700 | 600 | 600 |
| `font/weight/bold` | `var(--font-weight-bold)` | 700 | 700 | 700 | 600 | 600 |

## Type scale (size / line-height)
Same in all modes except Urdu (Nastaliq needs taller lines).

| Role | Code syntax | Size | Line-height | Urdu line-height | Tracking |
|---|---|---|---|---|---|
| `type/display` | — | 56 | 64 | 64 | |
| `type/heading` | `var(--text-2xl)` | 24 | 32 | 48 | Latin `tight` (-0.6), others 0 |
| `type/title` | `var(--text-xl)` | 20 | 28 | 40 | |
| `type/lead` | `var(--text-lg)` | 18 | 28 | 36 | |
| `type/body-lg` | `var(--text-base)` | 16 | 24 | 32 | |
| `type/body` | `var(--text-sm)` | 14 | 20 | 28 | |
| `type/caption` | `var(--text-xs)` | 12 | 16 | 24 | |
| `type/plate-lg` | `var(--text-sm)` | 14 | 14 | 14 | |
| `type/plate` | — | 11 | 11 | 11 | |
