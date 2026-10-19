# badge

Components · Atom

A short, read-only label that says what state something is in ("Active", "Overdue") or how many there are (a count). It is never a button.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/badge.tsx`](../../../../src/components/atoms/badge.tsx) | Components › Atoms › badge | Not built yet (old sets: Status Badge 27:32, Count Badge 27:33) | Beta |

## When to use

- **A status** of a row or a record: a vehicle is active, a document is expiring, a work order is waiting for parts.
- **A small tag** that qualifies a name: "Dealer", "Suggested", "Read".
- **A count** beside a tab, a sidebar item or on an icon: open items, unread alerts.

## When not to use

| Instead of a badge | Use |
|---|---|
| Something the user presses to filter, pick or remove | `filter-chip` (or a choice chip) |
| A message with a sentence and maybe an action | An alert or callout |
| A big number on a dashboard | `stat-card` |
| A wait that is still running | `spinner` |
| A vehicle plate | `plate-number` |

## Anatomy

```
 ╭───────────────────╮
 │ ●  Active          │  ← container: pill, --border-radius-full
 ╰───────────────────╯
   │  └ label (children), text-label / text-caption
   └ dot or leading icon (optional, one of them)

 ╭────╮
 │ 12 │  ← count: the number only, at least as wide as it is tall
 ╰────╯
```

| Part | What it is | Token |
|---|---|---|
| Container | A pill with the tone's fill or border | `--border-radius-full`; fill and border below |
| Dot | A 6 px circle in the text color: "this is a status" | `currentColor` (the tone's text token), `--spacing-1-5` |
| Leading icon | A lucide icon instead of the dot | `--icon-size-xs`, `currentColor` |
| Label | The text, from the dictionary | `--text-label` (md) · `--text-caption` (sm) |
| Count | A number in the page's digits, `max+` past `max` | `tabular-nums`, same tokens as the label |

## Variants and tones

`tone` is what it means; `variant` is how strong it looks.

| Tone | Means | Example |
|---|---|---|
| `neutral` (default) | Inactive, closed, not counted | Retired, Off duty, a column count |
| `brand` | A Masar suggestion or a mark of ours | Suggested, Dealer |
| `info` | Someone is on it | In maintenance, Assigned |
| `success` | Good to go, done | Active, Delivered, Valid |
| `warning` | Act soon | Expiring, Waiting for parts |
| `danger` | Stopped, failed, overdue | Blocked, Expired, SOS count |

| Variant | Background | Text | Border | Use it for |
|---|---|---|---|---|
| `subtle` (default) | `--color-bg-{tone}-subtle` | `--color-text-{tone}` | none | Almost every badge: tables, headers, tags |
| `solid` | `--color-bg-{tone}-solid` | `--color-text-on-{tone}` | none | The one badge that must win: a count that needs action |
| `outline` | none | `--color-text-{tone}` | `currentColor` (= `--color-text-{tone}`) | A quiet tag beside other badges |

Old names: `ok` is now `success`, `warn` is `warning`; the old Badge's `default` is `brand solid`, `secondary` is `neutral subtle`, `destructive` is `danger subtle`.

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | 16 (`--spacing-4`) | `--spacing-1-5` (count `--spacing-1`) | `--icon-size-xs` | `text-caption` | Beside small text, in a tab, on an icon |
| `md` (default) | 20 (`--spacing-5`) | `--spacing-2` (count `--spacing-1-5`) | `--icon-size-xs` | `text-label` | Tables, page headers, the sidebar |

A badge sits inside a line of text, so its height doesn't follow `--control-height`: it is the same on desktop, tablet, mobile and in the driver app.

## States

A badge can't be pressed or focused: it has no hover, pressed, focused, disabled or loading state. What changes is its content.

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` | The variant's fill | The variant's text | The variant's border | — |
| `dot` | Same | Same | Same | 6 px dot, `currentColor` |
| `dot pulse` | Same | Same | Same | The dot fades in and out (`animate-pulse`); still under reduced motion |
| `leadingIcon` | Same | Same | Same | `--icon-size-xs`, `currentColor` |
| `count` | Same | Same, `tabular-nums` | Same | — |
| `count > max` | Same | Shows `max+`; screen readers hear the real number | Same | — |

## Behavior

- **Screens:** one height everywhere (above). Never wraps: `white-space: nowrap`; the parent truncates or wraps around it.
- **Themes:** every color is a semantic token, so Dark comes from `.dark`. No `dark:` classes.
- **RTL:** the dot and icon are on the leading side (right in Arabic). Spacing uses `ms`/`me`. A count never mirrors: "99+" is drawn left-to-right in both languages, with the page's digits (Arabic-Indic in Arabic, Latin in English, via `formatNumber`).
- **Motion:** only `pulse` moves, and it stops under `prefers-reduced-motion`.
- **Long text:** keep it to one or two words. A badge doesn't truncate itself.
- **Zero:** the badge shows what it is given. The caller hides a count of 0.

## Accessibility

| | |
|---|---|
| Role | None: a `<span>` read as part of the text around it |
| Keyboard | None: it never takes focus |
| Screen reader | Reads the label, or the number. Past `max` it reads the real number (visually hidden), not "99 plus". The dot and the icon are `aria-hidden` |
| Meaning | Never color alone: the words say the state. A bare count sits next to text that says what it counts, or inside a control whose `aria-label` carries it (the notification bell) |
| Contrast | Text 4.5:1 in Light and Dark for every tone × variant (table below) |
| Touch target | None: it isn't interactive |

| Pair | Light | Dark |
|---|---|---|
| `text-neutral` on `bg-neutral-subtle` | 6.67 | 5.92 |
| `text-brand` on `bg-brand-subtle` | 5.51 | 9.30 |
| `text-info` on `bg-info-subtle` | 5.78 | 9.19 |
| `text-success` on `bg-success-subtle` | 7.37 | 9.43 |
| `text-warning` on `bg-warning-subtle` | 6.26 | 9.20 |
| `text-danger` on `bg-danger-subtle` | 6.09 | 9.10 |
| `text-on-neutral` on `bg-neutral-solid` | 4.65 | 6.81 |
| `text-on-brand` on `bg-brand-solid` | 6.16 | 7.01 |
| `text-on-info` on `bg-info-solid` | 4.65 | 6.80 |
| `text-on-success` on `bg-success-solid` | 6.03 | 7.17 |
| `text-on-warning` on `bg-warning-solid` | 9.20 | 9.20 |
| `text-on-danger` on `bg-danger-solid` | 4.99 | 6.59 |
| outline: `text-{tone}` on `bg-surface` | 6.35–8.47 | 6.27–10.32 |

Measured by `npm run tokens:json`.

## Content

| | Arabic | English |
|---|---|---|
| Status | One or two words, the state as an adjective: «شغالة»، «متأخرة» | One or two words, sentence case: "Active", "Overdue" |
| Tag | A noun: «وكيل»، «مقترح» | A noun: "Dealer", "Suggested" |
| Count | Arabic-Indic digits, `٩٩+` | Latin digits, `99+` |
| Avoid | Full sentences, ending punctuation | All caps, "Status: Active" |

The label comes from `ar.json` / `en.json` through props, never from the component.

## Do / Don't

| Do | Don't |
|---|---|
| Use `subtle` for statuses in a table | Make every badge in a table `solid` |
| Map a status to a tone once, in `fleet/status-tone.ts` or the domain | Pick a tone by hand on each page |
| Use `count` with `locale` for numbers | Format a number and pass it as children |
| Use `filter-chip` for a pill the user presses | Put `onClick` on a badge |
| Use `dot` or `leadingIcon` | Use both on one badge |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone` | `"neutral" \| "brand" \| "info" \| "success" \| "warning" \| "danger"` | `"neutral"` | What it means |
| `variant` | `"subtle" \| "solid" \| "outline"` | `"subtle"` | How strong it looks |
| `size` | `"sm" \| "md"` | `"md"` | Height and text style |
| `children` | `ReactNode` | — | The label. Required unless `count` |
| `dot` | `boolean` | `false` | A leading status dot |
| `pulse` | `boolean` | `false` | The dot pulses: a live value |
| `leadingIcon` | `ReactNode` | — | A lucide icon, drawn at `--icon-size-xs` |
| `count` | `number` | — | Count mode: shows the number instead of a label |
| `locale` | `"ar" \| "en"` | — | Required with `count`: the digits |
| `max` | `number` | `99` | Above it the count shows `max+` |
| `className`, other `<span>` props | | — | Position (`ms-*`, `absolute`), `data-testid`, `title` |

```tsx
// A status, its tone from the status map.
<Badge tone={vehicleStatusTone[v.status]} dot>{t.vehicleStatus[v.status]}</Badge>

// A count in the sidebar.
<Badge tone="danger" variant="solid" count={counts.incidents} locale={locale} className="ms-auto" />

// A tag with an icon.
<Badge tone="info" size="sm" leadingIcon={<Sparkles />}>{te.read}</Badge>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Variant` | Variant | `subtle` · `solid` · `outline` |
| `Tone` | Variant | `neutral` · `brand` · `info` · `success` · `warning` · `danger` |
| `Size` | Variant | `sm` · `md` |
| `Count` | Variant | `false` · `true` |
| `Dot` | Boolean | — |
| `Leading icon` | Boolean + Instance swap | an icon |
| `Label` | Text | text |

- Fill binds to `bg/{tone}/subtle` or `bg/{tone}/solid`; text to `text/{tone}` or `text/on-{tone}`; the outline stroke to `text/{tone}`.
- Corner radius binds to `border-radius/full`; height to `spacing/4` (sm) or `spacing/5` (md); the icon to `icon-size/xs`.
- `Count=true` replaces the old single Count Badge (27:33) and hides `Dot` and `Leading icon`.
- `pulse` has no property: annotate it ("Live: dot pulses").

## Related

| Component | Pick it when |
|---|---|
| `filter-chip` | The pill is pressed to filter or pick |
| `stat-card` | The number is the headline of a card |
| `spinner` | The state is a wait, not a result |
| `plate-number` | It is a vehicle plate |
