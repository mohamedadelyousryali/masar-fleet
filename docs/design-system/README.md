# Masar Design System — Tokens

مصدر الحقيقة المؤقت للـ tokens لحد ما ملف Figma يبقى قابل للتعديل. الملفات دي بنفس structure الـ variables في Figma (`MxGb4AJrLqp2iw87yhY3Yt`)، والكود (`src/app/globals.css`) متطابق معاها.

| Figma collection | Modes | File |
|---|---|---|
| Primitives | Value | [primitives.md](primitives.md) · [primitives-color.md](primitives-color.md) |
| Color | Light · Dark | [color.md](color.md) |
| Dimension | Value | [dimension.md](dimension.md) |
| Responsive | Desktop · Mobile | [responsive.md](responsive.md) |
| Typography | Arabic · Latin · Urdu · Hindi · Bengali | [typography.md](typography.md) |

Brand rationale, contrast, do/don'ts: [../ux/identity.md](../ux/identity.md).

## Rules

- **Three tiers:** Primitives (raw) → semantic collections → components. Layers bind to semantic variables only.
- **Naming:** Figma `group/name` ↔ code `--group-name`. Every semantic variable has WEB code syntax `var(--…)`.
- **Change order:** edit this folder → `globals.css` → Figma (when editable). Never change one without the others.
- **Figma sync pending:** [`figma-sync-colors.js`](figma-sync-colors.js) (Figma plugin API, run via use_figma) creates/updates the color variables in one run once edit access exists. `color/teal/*` is superseded by `color/brand/*`.
