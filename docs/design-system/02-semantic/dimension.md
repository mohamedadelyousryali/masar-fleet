# Dimension — collection `Dimension` (mode: Value)

Base unit: `--spacing` = 4px. All values alias `Primitives/number/*`.

## space
| Variable | Code syntax | px |
|---|---|---|
| `space/0-5` | `calc(var(--spacing) * 0.5)` | 2 |
| `space/1` | `calc(var(--spacing) * 1)` | 4 |
| `space/1-5` | `calc(var(--spacing) * 1.5)` | 6 |
| `space/2` | `calc(var(--spacing) * 2)` | 8 |
| `space/2-5` | `calc(var(--spacing) * 2.5)` | 10 |
| `space/3` | `calc(var(--spacing) * 3)` | 12 |
| `space/4` | `calc(var(--spacing) * 4)` | 16 |
| `space/5` | `calc(var(--spacing) * 5)` | 20 |
| `space/6` | `calc(var(--spacing) * 6)` | 24 |
| `space/7` | `calc(var(--spacing) * 7)` | 28 |
| `space/8` | `calc(var(--spacing) * 8)` | 32 |
| `space/9` | `calc(var(--spacing) * 9)` | 36 |
| `space/10` | `calc(var(--spacing) * 10)` | 40 |
| `space/12` | `calc(var(--spacing) * 12)` | 48 |
| `space/16` | `calc(var(--spacing) * 16)` | 64 |
| `space/20` | `calc(var(--spacing) * 20)` | 80 |

## radius
| Variable | Code syntax | px |
|---|---|---|
| `radius/none` | `0` | 0 |
| `radius/sm` | `var(--radius-sm)` | 6 |
| `radius/md` | `var(--radius-md)` | 8 |
| `radius/lg` | `var(--radius-lg)` | 10 |
| `radius/xl` | `var(--radius-xl)` | 14 |
| `radius/2xl` | `var(--radius-2xl)` | 18 |
| `radius/full` | `calc(infinity * 1px)` | 9999 |

## icon
| Variable | Code syntax | px |
|---|---|---|
| `icon/xs` | `calc(var(--spacing) * 3)` | 12 |
| `icon/sm` | `calc(var(--spacing) * 3.5)` | 14 |
| `icon/md` | `calc(var(--spacing) * 4)` | 16 |
| `icon/lg` | `calc(var(--spacing) * 5)` | 20 |
| `icon/xl` | `calc(var(--spacing) * 6)` | 24 |
| `icon/2xl` | `calc(var(--spacing) * 7)` | 28 |
| `icon/3xl` | `calc(var(--spacing) * 12)` | 48 |
| `icon/4xl` | `calc(var(--spacing) * 14)` | 56 |

## layout
| Variable | Code syntax | px |
|---|---|---|
| `layout/sidebar-width` | `var(--sidebar-width)` | 256 |
| `layout/sidebar-collapsed-width` | `var(--sidebar-width-icon)` | 48 |
| `layout/aside-width` | `calc(var(--spacing) * 90)` | 360 |
| `layout/phone-max-width` | `calc(var(--spacing) * 112)` | 448 |

## border-width · focus · opacity
| Variable | Code syntax | Value |
|---|---|---|
| `border-width/default` | `1px` | 1 |
| `border-width/strong` | `2px` | 2 |
| `border-width/focus` | `3px` | 3 |
| `focus/offset` | `2px` | 2 |
| `focus/ring-extent` | `4px` | 4 |
| `opacity/disabled` | `0.5` | → `opacity/50` |
| `opacity/done` | `0.6` | → `opacity/60` |
