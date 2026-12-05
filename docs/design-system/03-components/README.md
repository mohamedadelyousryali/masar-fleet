# Components

Tier 3 · the components screens are built from, sorted by atomic design.

| Code | Storybook | Tokens |
|---|---|---|
| `src/components/{atoms,molecules,organisms}/` | Components › Atoms · Molecules · Organisms | `src/styles/tokens/components/<level>/` · Foundations › Component tokens |

## The levels

| Level | For Masar it means | Examples |
|---|---|---|
| **Atom** | One element or one control. It may use another atom (Button shows a Spinner), never a molecule. | `button`, `input`, `badge`, `plate-number` |
| **Molecule** | A few atoms that do one job together. | `select-menu`, `stat-card`, `alert-dialog`, `page-error` |
| **Organism** | A whole section of a screen, with its own layout and often its own data or state. | `sidebar`, `data-table`, `side-panel`, `page-header` |

There is no **templates** level. Page layouts are Next.js `layout.tsx` files in `src/app/`, and the one reusable page frame (`auth/auth-shell.tsx`) is product code. A templates level is added when a second page frame needs to be shared.

## Picking a level

1. Ask what job the component does, not how big it is.
   - It draws one thing (a button, a badge, a plate, a slot): **atom**.
   - It puts a few parts together for one job (a menu, a dialog, a card with a number): **molecule**.
   - It fills a section of the screen and lays out its own parts (the sidebar, a table with its filters): **organism**.
2. A component uses components from its own level or below, never from a level above. `npm run check:names` fails on an import from a higher level.
3. When it could be either of two levels, pick the lower one. Move it up when it starts using a component from its own level and that makes it hard to reuse alone.
4. Product code stays out. A component that knows one feature (its data, its server actions, its copy) lives in that feature's folder, even when it is big enough to be an organism.

## Where things live

The same tree in every place. A level folder exists in `src/styles/tokens/components/` only when it has component tokens.

| | Atoms | Molecules | Organisms |
|---|---|---|---|
| Code | `src/components/atoms/` | `src/components/molecules/` | `src/components/organisms/` |
| Stories | `src/stories/components/atoms/` | `src/stories/components/molecules/` | `src/stories/components/organisms/` |
| Docs | [`atoms/`](atoms/README.md) | [`molecules/`](molecules/README.md) | [`organisms/`](organisms/README.md) |
| Component tokens | `src/styles/tokens/components/atoms/` | — | — |

- **Names.** A component's file name is its name everywhere: `badge.tsx`, `badge.stories.tsx` with the title `Components/Atoms/badge`, and `atoms/badge.md`.
- **Overview.** Each level opens on `Components/<Level>/Overview` (`<Level>.stories.tsx`). It lists the files in the level's folder, so it never needs editing.
- **Component tokens** sit in the level of the component they serve and have their own page, Foundations › Component tokens: [`atoms/map-marker.md`](atoms/map-marker.md), [`atoms/plate.md`](atoms/plate.md).
- **shadcn.** `components.json` points the `ui` alias at `@/components/atoms`, so `npx shadcn add` writes new files there. Move the file to its level if it isn't an atom, and fix its imports.
- `src/components/providers/direction.tsx` is a provider, not a level: it wraps the app (and Storybook) with the reading direction.

## Classification

`npm run check:names` fails when this table and the folders differ.

| Component | Level | File | Story |
|---|---|---|---|
| `avatar` | Atom | [`src/components/atoms/avatar.tsx`](../../../src/components/atoms/avatar.tsx) | [`avatar.stories.tsx`](../../../src/stories/components/atoms/avatar.stories.tsx) |
| `badge` | Atom | [`src/components/atoms/badge.tsx`](../../../src/components/atoms/badge.tsx) | [`badge.stories.tsx`](../../../src/stories/components/atoms/badge.stories.tsx) |
| `button` | Atom | [`src/components/atoms/button.tsx`](../../../src/components/atoms/button.tsx) | [`button.stories.tsx`](../../../src/stories/components/atoms/button.stories.tsx) |
| `checkbox` | Atom | [`src/components/atoms/checkbox.tsx`](../../../src/components/atoms/checkbox.tsx) | [`checkbox.stories.tsx`](../../../src/stories/components/atoms/checkbox.stories.tsx) |
| `figure` | Atom | [`src/components/atoms/figure.tsx`](../../../src/components/atoms/figure.tsx) | [`figure.stories.tsx`](../../../src/stories/components/atoms/figure.stories.tsx) |
| `filter-chip` | Atom | [`src/components/atoms/filter-chip.tsx`](../../../src/components/atoms/filter-chip.tsx) | [`filter-chip.stories.tsx`](../../../src/stories/components/atoms/filter-chip.stories.tsx) |
| `header-actions` | Atom | [`src/components/atoms/header-actions.tsx`](../../../src/components/atoms/header-actions.tsx) | [`header-actions.stories.tsx`](../../../src/stories/components/atoms/header-actions.stories.tsx) |
| `input` | Atom | [`src/components/atoms/input.tsx`](../../../src/components/atoms/input.tsx) | [`input.stories.tsx`](../../../src/stories/components/atoms/input.stories.tsx) |
| `link-pending` | Atom | [`src/components/atoms/link-pending.tsx`](../../../src/components/atoms/link-pending.tsx) | [`link-pending.stories.tsx`](../../../src/stories/components/atoms/link-pending.stories.tsx) |
| `parent-link` | Atom | [`src/components/atoms/parent-link.tsx`](../../../src/components/atoms/parent-link.tsx) | [`parent-link.stories.tsx`](../../../src/stories/components/atoms/parent-link.stories.tsx) |
| `plate-number` | Atom | [`src/components/atoms/plate-number.tsx`](../../../src/components/atoms/plate-number.tsx) | [`plate-number.stories.tsx`](../../../src/stories/components/atoms/plate-number.stories.tsx) |
| `progress` | Atom | [`src/components/atoms/progress.tsx`](../../../src/components/atoms/progress.tsx) | [`progress.stories.tsx`](../../../src/stories/components/atoms/progress.stories.tsx) |
| `radio` | Atom | [`src/components/atoms/radio.tsx`](../../../src/components/atoms/radio.tsx) | [`radio.stories.tsx`](../../../src/stories/components/atoms/radio.stories.tsx) |
| `scroll-area` | Atom | [`src/components/atoms/scroll-area.tsx`](../../../src/components/atoms/scroll-area.tsx) | [`scroll-area.stories.tsx`](../../../src/stories/components/atoms/scroll-area.stories.tsx) |
| `segmented` | Atom | [`src/components/atoms/segmented.tsx`](../../../src/components/atoms/segmented.tsx) | [`segmented.stories.tsx`](../../../src/stories/components/atoms/segmented.stories.tsx) |
| `separator` | Atom | [`src/components/atoms/separator.tsx`](../../../src/components/atoms/separator.tsx) | [`separator.stories.tsx`](../../../src/stories/components/atoms/separator.stories.tsx) |
| `skeleton` | Atom | [`src/components/atoms/skeleton.tsx`](../../../src/components/atoms/skeleton.tsx) | [`skeleton.stories.tsx`](../../../src/stories/components/atoms/skeleton.stories.tsx) |
| `spinner` | Atom | [`src/components/atoms/spinner.tsx`](../../../src/components/atoms/spinner.tsx) | [`spinner.stories.tsx`](../../../src/stories/components/atoms/spinner.stories.tsx) |
| `switch` | Atom | [`src/components/atoms/switch.tsx`](../../../src/components/atoms/switch.tsx) | [`switch.stories.tsx`](../../../src/stories/components/atoms/switch.stories.tsx) |
| `textarea` | Atom | [`src/components/atoms/textarea.tsx`](../../../src/components/atoms/textarea.tsx) | [`textarea.stories.tsx`](../../../src/stories/components/atoms/textarea.stories.tsx) |
| `tooltip` | Atom | [`src/components/atoms/tooltip.tsx`](../../../src/components/atoms/tooltip.tsx) | [`tooltip.stories.tsx`](../../../src/stories/components/atoms/tooltip.stories.tsx) |
| `alert` | Molecule | [`src/components/molecules/alert.tsx`](../../../src/components/molecules/alert.tsx) | [`alert.stories.tsx`](../../../src/stories/components/molecules/alert.stories.tsx) |
| `alert-dialog` | Molecule | [`src/components/molecules/alert-dialog.tsx`](../../../src/components/molecules/alert-dialog.tsx) | [`alert-dialog.stories.tsx`](../../../src/stories/components/molecules/alert-dialog.stories.tsx) |
| `card` | Molecule | [`src/components/molecules/card.tsx`](../../../src/components/molecules/card.tsx) | [`card.stories.tsx`](../../../src/stories/components/molecules/card.stories.tsx) |
| `choice-tile` | Molecule | [`src/components/molecules/choice-tile.tsx`](../../../src/components/molecules/choice-tile.tsx) | [`choice-tile.stories.tsx`](../../../src/stories/components/molecules/choice-tile.stories.tsx) |
| `chart` | Molecule | [`src/components/molecules/chart.tsx`](../../../src/components/molecules/chart.tsx) | [`chart.stories.tsx`](../../../src/stories/components/molecules/chart.stories.tsx) |
| `description-list` | Molecule | [`src/components/molecules/description-list.tsx`](../../../src/components/molecules/description-list.tsx) | [`description-list.stories.tsx`](../../../src/stories/components/molecules/description-list.stories.tsx) |
| `dropdown-menu` | Molecule | [`src/components/molecules/dropdown-menu.tsx`](../../../src/components/molecules/dropdown-menu.tsx) | [`dropdown-menu.stories.tsx`](../../../src/stories/components/molecules/dropdown-menu.stories.tsx) |
| `empty-state` | Molecule | [`src/components/molecules/empty-state.tsx`](../../../src/components/molecules/empty-state.tsx) | [`empty-state.stories.tsx`](../../../src/stories/components/molecules/empty-state.stories.tsx) |
| `field` | Molecule | [`src/components/molecules/field.tsx`](../../../src/components/molecules/field.tsx) | [`field.stories.tsx`](../../../src/stories/components/molecules/field.stories.tsx) |
| `info-tip` | Molecule | [`src/components/molecules/info-tip.tsx`](../../../src/components/molecules/info-tip.tsx) | [`info-tip.stories.tsx`](../../../src/stories/components/molecules/info-tip.stories.tsx) |
| `list-row` | Molecule | [`src/components/molecules/list-row.tsx`](../../../src/components/molecules/list-row.tsx) | [`list-row.stories.tsx`](../../../src/stories/components/molecules/list-row.stories.tsx) |
| `no-access` | Molecule | [`src/components/molecules/no-access.tsx`](../../../src/components/molecules/no-access.tsx) | [`no-access.stories.tsx`](../../../src/stories/components/molecules/no-access.stories.tsx) |
| `not-found-state` | Molecule | [`src/components/molecules/not-found-state.tsx`](../../../src/components/molecules/not-found-state.tsx) | [`not-found-state.stories.tsx`](../../../src/stories/components/molecules/not-found-state.stories.tsx) |
| `page-error` | Molecule | [`src/components/molecules/page-error.tsx`](../../../src/components/molecules/page-error.tsx) | [`page-error.stories.tsx`](../../../src/stories/components/molecules/page-error.stories.tsx) |
| `pagination` | Molecule | [`src/components/molecules/pagination.tsx`](../../../src/components/molecules/pagination.tsx) | [`pagination.stories.tsx`](../../../src/stories/components/molecules/pagination.stories.tsx) |
| `select-menu` | Molecule | [`src/components/molecules/select-menu.tsx`](../../../src/components/molecules/select-menu.tsx) | [`select-menu.stories.tsx`](../../../src/stories/components/molecules/select-menu.stories.tsx) |
| `stat-card` | Molecule | [`src/components/molecules/stat-card.tsx`](../../../src/components/molecules/stat-card.tsx) | [`stat-card.stories.tsx`](../../../src/stories/components/molecules/stat-card.stories.tsx) |
| `stepper` | Molecule | [`src/components/molecules/stepper.tsx`](../../../src/components/molecules/stepper.tsx) | [`stepper.stories.tsx`](../../../src/stories/components/molecules/stepper.stories.tsx) |
| `table` | Molecule | [`src/components/molecules/table.tsx`](../../../src/components/molecules/table.tsx) | [`table.stories.tsx`](../../../src/stories/components/molecules/table.stories.tsx) |
| `tabs` | Molecule | [`src/components/molecules/tabs.tsx`](../../../src/components/molecules/tabs.tsx) | [`tabs.stories.tsx`](../../../src/stories/components/molecules/tabs.stories.tsx) |
| `timeline` | Molecule | [`src/components/molecules/timeline.tsx`](../../../src/components/molecules/timeline.tsx) | [`timeline.stories.tsx`](../../../src/stories/components/molecules/timeline.stories.tsx) |
| `upload` | Molecule | [`src/components/molecules/upload.tsx`](../../../src/components/molecules/upload.tsx) | [`upload.stories.tsx`](../../../src/stories/components/molecules/upload.stories.tsx) |
| `data-table` | Organism | [`src/components/organisms/data-table.tsx`](../../../src/components/organisms/data-table.tsx) | [`data-table.stories.tsx`](../../../src/stories/components/organisms/data-table.stories.tsx) |
| `page-header` | Organism | [`src/components/organisms/page-header.tsx`](../../../src/components/organisms/page-header.tsx) | [`page-header.stories.tsx`](../../../src/stories/components/organisms/page-header.stories.tsx) |
| `page-skeleton` | Organism | [`src/components/organisms/page-skeleton.tsx`](../../../src/components/organisms/page-skeleton.tsx) | [`page-skeleton.stories.tsx`](../../../src/stories/components/organisms/page-skeleton.stories.tsx) |
| `sheet` | Organism | [`src/components/organisms/sheet.tsx`](../../../src/components/organisms/sheet.tsx) | [`sheet.stories.tsx`](../../../src/stories/components/organisms/sheet.stories.tsx) |
| `side-panel` | Organism | [`src/components/organisms/side-panel.tsx`](../../../src/components/organisms/side-panel.tsx) | [`side-panel.stories.tsx`](../../../src/stories/components/organisms/side-panel.stories.tsx) |
| `sidebar` | Organism | [`src/components/organisms/sidebar.tsx`](../../../src/components/organisms/sidebar.tsx) | [`sidebar.stories.tsx`](../../../src/stories/components/organisms/sidebar.stories.tsx) |

Why some of them sit where they do:

- `tooltip`: several parts (`TooltipContent`), but one element with its slots that uses no other Masar component.
- `card`: a molecule. Its header, content and footer hold buttons, badges and text.
- `sheet`: an organism. It slides over the page and holds a whole form, like a modal.
- `table`: a molecule, not an atom. Its rows hold other components (badges, plates, buttons, avatars), and it sets the density for everything inside it.
- `header-actions`: the top bar's title and action slots, which pages portal into. `parent-link` and `page-header` use it.
- `chart`, `dropdown-menu`: a frame plus its tooltip, legend or items, one job.
- `no-access`, `not-found-state`, `page-error`: the empty and error states, an icon, a line and a button.
- `page-skeleton`: the loading shape of a whole page: dashboard, list or detail. `LoadingRegion` wraps a page's own loading shape.
- `side-panel`: the host, the slide and the panel itself (`SidePanel`, `SidePanelClose`). The Fuel and Maintenance panels fill it with their own content.

## In product folders

These stay in their feature folder (rule 4). They are the candidates to turn into Masar organisms, or a template, when a second feature needs them.

| Component | Folder | Could become |
|---|---|---|
| `office-sidebar`, `name-menu`, `notification-bell` | `layout/` | Organisms of the office shell, on top of `sidebar` and `dropdown-menu` |
| `fleet-map`, `live-fleet-view` | `map/` | A map organism, with `mini-map` (`overview/`), `fill-map` (`fuel/`) and `depot-picker` (`settings/`); all four draw `map-marker` |
| `import-wizard` | `fuel/`, `shipments/` | One import-wizard organism: the two files do the same job |
| `vehicle-upkeep` | `fleet/` | A vehicle detail section, built from `stat-card` and `card` |
| `inbox`, `thread-list`, `composer` | `messages/` | A conversation organism |
| `report-chart`, `report-filters`, `period-bar` | `reports/` | Report organisms, on top of `chart` |
| `board-panel` | `maintenance/` | A board column organism |
| `bottom-nav` | `driver/` | The driver app's navigation organism |
| `auth-shell` | `auth/` | The first **template**: the frame around sign-in, forgot, reset and invite |

Also left where they are: `layout/app-toaster.tsx` (the shell's toast setup), `layout/live-pulse.tsx` and `layout/sidebar-auto-collapse.tsx` (behaviour, they draw nothing), `layout/demo-controls.tsx` (demo only), `fleet/movement.tsx` (the tone and icon of each vehicle movement, data for `badge`), `fleet/status-tone.ts` (the badge tone of every status) and `brand/` (brand art).
