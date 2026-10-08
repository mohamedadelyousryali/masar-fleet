# Color — collection `Color` (modes: Light · Dark)

> Semantic layer. Values alias `Primitives` (→) or are one-off oklch. Hex shown for reference. Code: `src/app/globals.css`.

## canvas

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `canvas/background` | `var(--canvas)` | → `color/neutral/25` `#fafbfc` | → `color/neutral/925` `#13161b` | Raised page panel on the backdrop (bg-canvas). |

## sidebar

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `sidebar/accent` | `var(--sidebar-accent)` | `#e1e4e9` | → `color/neutral/900` `#1b1e24` | Nav item hover / active on backdrop. |
| `sidebar/accent-foreground` | `var(--sidebar-accent-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` | Text on sidebar-accent. |
| `sidebar/background` | `var(--sidebar)` | → `color/neutral/100` `#edeff2` | → `color/neutral/950` `#0c0f13` | Shell backdrop behind the panel (bg-sidebar). |
| `sidebar/border` | `var(--sidebar-border)` | → `border/default` `#dde0e4` | → `border/default` `#2a2e34` | Sidebar border. |
| `sidebar/foreground` | `var(--sidebar-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` | Text on the sidebar backdrop. |
| `sidebar/primary` | `var(--sidebar-primary)` | → `primary/default` `#10687f` | → `primary/default` `#6abfd5` | Logo tile, active nav marker. |
| `sidebar/primary-foreground` | `var(--sidebar-primary-foreground)` | → `primary/foreground` `#f9fcfd` | → `primary/foreground` `#092834` | Ink on sidebar-primary. |
| `sidebar/ring` | `var(--sidebar-ring)` | → `border/ring` `#1b819b` | → `border/ring` `#4eadc4` | Focus ring inside sidebar. |

## base

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `base/background` | `var(--background)` | → `color/neutral/0` `#ffffff` | `#1a1d23` |  |
| `base/foreground` | `var(--foreground)` | `#13171e` | `#f0f2f4` |  |
| `base/foreground-faint` | `var(--foreground-faint)` | `#82868e` | `#767b82` | Placeholders, disabled, decorative only (≥3:1). |
| `base/foreground-secondary` | `var(--foreground-secondary)` | `#444951` | `#bdc1c7` | Secondary text: table cells, descriptions, plates. |
| `base/subtle` | `var(--canvas)` | → `canvas/background` `#fafbfc` | → `canvas/background` `#13161b` |  |

## brand

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `brand/gradient-end` | `var(--color-brand-500)` | → `color/brand/500` `#369eb8` | → `color/brand/500` `#369eb8` |  |
| `brand/gradient-mid` | `var(--color-brand-600)` | → `color/brand/600` `#1b819b` | → `color/brand/600` `#1b819b` |  |
| `brand/gradient-start` | `var(--color-brand-700)` | → `color/brand/700` `#10687f` | → `color/brand/700` `#10687f` |  |
| `brand/subtle` | `var(--brand-subtle)` | `#e3f5f9` | `#12323d` | Selected row / active filter fill. |
| `brand/subtle-foreground` | `var(--brand-subtle-foreground)` | → `color/brand/800` `#115266` | `#abdeea` | Text on brand-subtle. |
| `brand/text` | `var(--brand-text)` | → `color/brand/700` `#10687f` | `#7ac8db` | Links, brand icons on surfaces. |

## destructive

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `destructive/default` | `var(--destructive)` | → `status/danger/default` `#c32324` | → `status/danger/default` `#fa706c` |  |
| `destructive/foreground` | `var(--destructive-foreground)` | → `status/danger/on-solid` `#fefbfa` | → `status/danger/on-solid` `#340f0e` | Ink on destructive fill. |
| `destructive/subtle` | `var(--destructive-subtle)` | → `status/danger/subtle` `#ffedeb` | → `status/danger/subtle` `#491f1d` |  |

## chart

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `chart/1` | `var(--chart-1)` | `#1a8ead` | `#2b9bb8` |  |
| `chart/2` | `var(--chart-2)` | `#e76224` | `#dc632e` |  |
| `chart/3` | `var(--chart-3)` | `#6353c5` | `#7e64d0` |  |
| `chart/4` | `var(--chart-4)` | `#eba503` | `#c38616` |  |
| `chart/5` | `var(--chart-5)` | `#db6ea5` | `#d56099` |  |
| `chart/6` | `var(--chart-6)` | `#babec3` | `#4f5359` | Chart slot 6 · Other / rest. |

## success

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `success/default` | `var(--success)` | → `status/ok/default` `#167839` | → `status/ok/default` `#5bcc80` | Alias of status/ok/default. |
| `success/foreground` | `var(--success-foreground)` | → `status/ok/on-solid` `#fafdfa` | → `status/ok/on-solid` `#072311` | Ink on solid success fill. |
| `success/subtle` | `var(--success-subtle)` | → `status/ok/subtle` `#e2f8e7` | → `status/ok/subtle` `#143320` | success badge / alert tint. |
| `success/subtle-foreground` | `var(--success-subtle-foreground)` | → `status/ok/foreground` `#0b5d2a` | → `status/ok/foreground` `#99e6ad` | Text on success-subtle. |

## warning

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `warning/default` | `var(--warning)` | → `status/warn/default` `#efa831` | → `status/warn/default` `#f5ae39` | Alias of status/warn/default. |
| `warning/foreground` | `var(--warning-foreground)` | → `status/warn/on-solid` `#3b1e02` | → `status/warn/on-solid` `#3b1e02` | Ink on solid warning fill. |
| `warning/subtle` | `var(--warning-subtle)` | → `status/warn/subtle` `#fff2d2` | → `status/warn/subtle` `#3c2a0e` | warning badge / alert tint. |
| `warning/subtle-foreground` | `var(--warning-subtle-foreground)` | → `status/warn/foreground` `#97570d` | → `status/warn/foreground` `#f8c05a` | Text on warning-subtle. |

## danger

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `danger/default` | `var(--danger)` | → `status/danger/default` `#c32324` | → `status/danger/default` `#fa706c` | Alias of status/danger/default. |
| `danger/foreground` | `var(--danger-foreground)` | → `status/danger/on-solid` `#fefbfa` | → `status/danger/on-solid` `#340f0e` | Ink on solid danger fill. |
| `danger/subtle` | `var(--danger-subtle)` | → `status/danger/subtle` `#ffedeb` | → `status/danger/subtle` `#491f1d` | danger badge / alert tint. |
| `danger/subtle-foreground` | `var(--danger-subtle-foreground)` | → `status/danger/foreground` `#a51f1e` | → `status/danger/foreground` `#ffb7b1` | Text on danger-subtle. |

## info

| Variable | Code syntax | Light | Dark | Use |
|---|---|---|---|---|
| `info/default` | `var(--info)` | → `status/info/default` `#3961c6` | → `status/info/default` `#86aafc` | Alias of status/info/default. |
| `info/foreground` | `var(--info-foreground)` | → `status/info/on-solid` `#fafcff` | → `status/info/on-solid` `#0f1b39` | Ink on solid info fill. |
| `info/subtle` | `var(--info-subtle)` | → `status/info/subtle` `#eaf1ff` | → `status/info/subtle` `#1f2d4c` | info badge / alert tint. |
| `info/subtle-foreground` | `var(--info-subtle-foreground)` | → `status/info/foreground` `#2b4ea7` | → `status/info/foreground` `#b4ceff` | Text on info-subtle. |

## card

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `card/background` | `var(--card)` | → `base/background` `#ffffff` | → `base/background` `#1a1d23` |
| `card/foreground` | `var(--card-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` |

## popover

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `popover/background` | `var(--popover)` | → `color/neutral/0` `#ffffff` | `#1e2228` |
| `popover/foreground` | `var(--popover-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` |

## secondary

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `secondary/background` | `var(--secondary)` | → `color/neutral/100` `#edeff2` | `#23272d` |
| `secondary/foreground` | `var(--secondary-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` |
| `secondary/hover` | `var(--secondary-hover)` | `#e0e3e6` | `#2c3036` |

## muted

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `muted/background` | `var(--muted)` | `#f1f3f5` | `#1f2329` |
| `muted/foreground` | `var(--muted-foreground)` | `#656b73` | `#969ca4` |

## accent

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `accent/background` | `var(--accent)` | → `secondary/background` `#edeff2` | → `secondary/background` `#23272d` |
| `accent/foreground` | `var(--accent-foreground)` | → `base/foreground` `#13171e` | → `base/foreground` `#f0f2f4` |

## primary

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `primary/default` | `var(--primary)` | → `color/brand/700` `#10687f` | `#6abfd5` |
| `primary/foreground` | `var(--primary-foreground)` | `#f9fcfd` | → `color/brand/950` `#092834` |
| `primary/hover` | `var(--primary-hover)` | → `color/brand/800` `#115266` | `#87cedf` |
| `primary/raised` | `var(--primary-raised)` | → `color/brand/600` `#1b819b` | → `color/brand/500` `#369eb8` |
| `primary/subtle` | `var(--primary-subtle)` | → `brand/subtle` `#e3f5f9` | → `brand/subtle` `#12323d` |

## border

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `border/default` | `var(--border)` | → `color/neutral/200` `#dde0e4` | → `color/neutral/800` `#2a2e34` |
| `border/focus` | `var(--ring)` | → `border/ring` `#1b819b` | → `border/ring` `#4eadc4` |
| `border/input` | `var(--input)` | `#d1d5da` | `#34383f` |
| `border/ring` | `var(--ring)` | → `color/brand/600` `#1b819b` | `#4eadc4` |

## status

| Variable | Code syntax | Light | Dark |
|---|---|---|---|
| `status/danger/default` | `` | `#c32324` | `#fa706c` |
| `status/danger/foreground` | `` | `#a51f1e` | `#ffb7b1` |
| `status/danger/on-solid` | `` | `#fefbfa` | `#340f0e` |
| `status/danger/subtle` | `` | `#ffedeb` | `#491f1d` |
| `status/info/default` | `` | `#3961c6` | `#86aafc` |
| `status/info/foreground` | `` | `#2b4ea7` | `#b4ceff` |
| `status/info/on-solid` | `` | `#fafcff` | `#0f1b39` |
| `status/info/subtle` | `` | `#eaf1ff` | `#1f2d4c` |
| `status/neutral/default` | `` | → `muted/foreground` `#656b73` | → `muted/foreground` `#969ca4` |
| `status/neutral/foreground` | `` | → `base/foreground-secondary` `#444951` | → `base/foreground-secondary` `#bdc1c7` |
| `status/neutral/on-solid` | `` | `#fafcfe` | → `color/neutral/925` `#13161b` |
| `status/neutral/subtle` | `` | → `muted/background` `#f1f3f5` | → `muted/background` `#1f2329` |
| `status/ok/default` | `` | `#167839` | `#5bcc80` |
| `status/ok/foreground` | `` | `#0b5d2a` | `#99e6ad` |
| `status/ok/on-solid` | `` | `#fafdfa` | `#072311` |
| `status/ok/subtle` | `` | `#e2f8e7` | `#143320` |
| `status/warn/default` | `` | `#efa831` | `#f5ae39` |
| `status/warn/foreground` | `` | `#97570d` | `#f8c05a` |
| `status/warn/on-solid` | `` | `#3b1e02` | `#3b1e02` |
| `status/warn/subtle` | `` | `#fff2d2` | `#3c2a0e` |
