# Masar Fleet: engineering audit

Date: 2026-10-14. Scope: `src/` at HEAD of `main` (215 commits). This was a read-only audit.
Checks run: `npx tsc --noEmit` passed with 0 errors. `npx eslint src --quiet` reported 0 problems.
There is no test suite, so nothing ran. `next build` was not run because it would overwrite the `.next/` that the running dev server on :3000 uses.

---

## 1. Architecture summary

| Layer | What it is | Where |
|---|---|---|
| Framework | Next 16.3.6 (App Router, Turbopack) and React 19.2. `src/proxy.ts` replaces middleware; it only handles the locale prefix and the `x-masar-path` header, does no auth, and its matcher skips `/api`. | `src/proxy.ts`, `src/app/[lang]/…` |
| Apps | Office console (`(office)` routes, ar/en) and a driver PWA (ar/en/ur/hi/bn). Both sit under one root layout, and the locale comes from `next/root-params`. | `src/app/[lang]/layout.tsx`, `src/i18n/dictionary.ts` |
| Auth | HMAC-signed stateless cookies `masar_user` and `masar_driver` (`id.exp.sig`, 14 days). There are 5 office roles, mapped to modules by `PERMISSIONS`. Pages call `pageAccess()` and actions call `requireAccess(module, level)`. | `src/lib/session.ts`, `src/lib/auth/{permissions,guard}.ts` |
| Mutations | Server Actions (`"use server"`) in `src/server/*-actions.ts` and `actions.ts`. Inputs are typed in TS only; nothing checks them at runtime. | `src/server/` |
| Domain | Pure functions with errors returned as values. `complianceSnapshot` is the single source of truth for compliance. | `src/domain/`, `docs/engineering/decisions.md` |
| Data | Drizzle 0.45 over 29 tables. Locally it uses PGlite (also on Vercel previews, in `/tmp`). Hosted it uses Supabase via postgres-js on the session pooler with `max: 1` and a 15 s statement timeout. `db` comes from a top-level await. | `src/db/client.ts`, `src/db/schema.ts` |
| Migrations | There are 27 SQL migrations (0000–0026). They run inside the app on the first connection (advisory lock 424243). A seed follows (lock 424242) and then a demo-credential top-up. | `src/db/hosted-migrate.ts`, `src/server/bootstrap.ts` |
| Background | `runEngine` handles rules, alerts and SOS escalation. It is throttled to 20 s and triggered by `/api/tick`, which every open page polls. Off Vercel, `instrumentation.ts` also triggers it every 60 s. On Vercel the only cron is a daily `/api/health`. | `src/server/engine.ts`, `src/instrumentation.ts`, `vercel.json` |
| Files | PDFs, images and audio are stored as `bytea` in Postgres and served through route handlers. | `src/server/{doc-files,wo-files}.ts`, `src/app/api/*-files` |
| UI | Tailwind v4 tokens (`src/styles/tokens/*.css`: colour, density, typography), shadcn on base-ui, recharts and maplibre-gl. Maps are lazy-loaded, except `FillMap`. The UI is RTL-first, and charts are mirrored in RTL. | `src/components/{ui,fleet,…}` |
| Tenancy | Single tenant. `branchId` is a UI filter, not an authorization boundary. RLS is enabled on all tables with **no policies**, which denies the Supabase Data API; the app role bypasses RLS. | `src/db/schema.ts` |

---

## 2. Top risks (ranked)

Tags: **P0** = fix before any non-demo or real-customer use; **P1** = next sprint; **P2** = backlog. Effort: **S** < 1 day, **M** 1–3 days, **L** > 3 days.

### P0

**R1. Anyone can sign in as any user, admin included, without a password. P0 / S**
- `src/server/auth-actions.ts:70-76`: `demoSignInAction(userId)` issues a session for any active user id. The ids are predictable (`u-admin`, `u-ops`, … in `src/db/demo-credentials.ts`).
- `auth-actions.ts:190-195`: `driverDemoSignInAction` does the same for drivers.
- Server Actions are public POST endpoints, so hiding the button does not protect them.
- **Fix:** gate both actions on a server-only `DEMO_MODE=1` env var, return `not_found` otherwise, and add a test for it. Also gate `ensureCredentials` (`bootstrap.ts:44-62`). It currently re-inserts the demo users and sets the public `DEMO_PASSWORD` ("masar-demo-2026") / `DEMO_PIN` ("2026") on every row whose hash is null, which also covers invited users who have not accepted yet.

**R2. Any signed-in role can wipe the database. P0 / S**
- `src/server/actions.ts:485-491`: `resetDemoAction` wipes and reseeds everything behind only `requireUser()`.
- The other demo levers (`playHeroAction` L450, `cutWaslAction` L457, `restoreWaslAction` L464, `hardImpactAction` L473) are guarded the same way and also inject fake incidents into live data.
- **Fix:** require `DEMO_MODE` and `requireAccess("workspace","act")` (admin) on all of these. Better still, move them to a separate `demo-actions.ts` that is imported only when demo mode is on.

**R3. A cold start can drop production tables. P0 / S**
- `src/db/hosted-migrate.ts:45`: `if (!tracked) await dropOurTables(db);`. If the `drizzle` schema or migrations table is missing (restored backup, different schema search_path, manual cleanup), the next serverless boot deletes all data.
- **Fix:** never drop on boot. Fail loudly and require an explicit `MASAR_ALLOW_RESET=1` plus a manual CLI. Move hosted migrations out of the request path into a build/deploy step (`drizzle-kit migrate` in CI). This also removes the extra connection opened at `client.ts:49` on every cold start.
- **Status:** fixed on `sec/safe-migrations`. Boot no longer migrates or drops; hosted migrations run as `npm run db:migrate:hosted` from the Vercel build command, and a hosted `db:reset` needs `MASAR_ALLOW_RESET=1`. See `docs/deploy.md`.

**R4. No tests and no CI. P0 / M**
- There are no `*.test.*` or `*.spec.*` files, no test script in `package.json`, and no `.github/`. Nothing is checked before Vercel deploys `main`.
- **Fix:** see Section 3. At minimum, run tsc, eslint, a Vitest domain-and-authz suite and `next build` on every PR.

### P1

**R5. Stored XSS via uploaded SVG. P1 / S**
- `src/server/wo-files.ts:42`: `fileTypeOk = /^(image|audio)\//.test(type) || type === "application/pdf"` accepts `image/svg+xml`.
- The MIME type comes from the client, and the route `src/app/api/wo-files/[fileId]` serves it inline on the app origin. A maintenance user could plant script that runs as the admin who opens it.
- **Fix:**
  - Allow-list `image/{jpeg,png,webp}`, `audio/{mpeg,mp4,webm}` and `application/pdf`, and sniff the magic bytes as `recordDocument` already does.
  - Serve with `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff`, and use `attachment` for anything else.
  - Share one serving helper with `doc-files` (see Section 3).

**R6. No runtime input validation on Server Actions. P1 / M**
- Examples:
  - `actions.ts:165` (`fuelVerdictAction`): `verdict` is not checked against its enum.
  - `actions.ts:302` (`moveWorkOrderAction`): `to` is not validated.
  - `actions.ts:315-325` (`setWorkshopAction`): `workshopId` is not checked for existence.
  - `actions.ts:426` (`sendMessageAction`): no length cap on `body`, and `driverId` is not checked.
  - `.trim()` on non-strings throws a 500.
- Good existing patterns: `driver-maintenance.ts` `clean()`, the day regex in `planning-actions.ts`, `cleanConfig` in `report-actions.ts:16`, and the import caps `slice(0,5000)` / `slice(0,2000)`.
- **Fix:** add `zod` (or valibot) and wrap every action as `action(schema, module, level, fn)` so auth and parsing cannot be forgotten.

**R7. Multi-write flows are not atomic. P1 / M**
- The whole codebase has one `db.transaction` (`src/server/operations.ts:466`). Flows that can leave half-applied state:
  - `setWorkshopAction` (`actions.ts:315-325`): update, then move.
  - `resetPasswordAction` (`auth-actions.ts:108-128`)
  - `acceptInviteAction` (`user-actions.ts:107-140`): the token can be consumed twice in a race; only the unique email index saves it.
  - Incident and SOS escalation.
- **Fix:** wrap these in `db.transaction` and mark tokens used with a conditional `UPDATE … WHERE used_at IS NULL RETURNING`.

**R8. The engine throttle is racy and production has no scheduler. P1 / S**
- `src/server/engine.ts:36-51` reads `engine_ran_at` and then writes it. Concurrent `/api/tick` calls (every open tab) can both run the engine and produce duplicate alerts or escalations.
- On Vercel, `instrumentation.ts` is disabled and `vercel.json` only pings `/api/health` daily. SOS escalation and expiry alerts therefore stop when nobody has a page open.
- **Fix:**
  - Claim the run atomically: `UPDATE system_state SET value=now() WHERE key='engine_ran_at' AND value < now()-'20s' RETURNING`, or use `pg_try_advisory_xact_lock`.
  - Add a Vercel cron for `/api/engine`, which already uses a bearer token with `timingSafeEqual`, every minute or every 5 minutes depending on plan.

**R9. Money is stored as float. P1 / M**
- `src/db/schema.ts` uses `real`:
  - `workOrders.costSar` L517
  - quotes L531-540
  - `fuelTransactions.liters/amountSar` L389-390 and `vatSar` L406
  - `documentRenewals.costSar` L601
- Sums in reports and VAT will drift.
- **Fix:** migrate to `numeric(12,2)` (or integer halalas) and parse to number at the edge. This needs a careful migration plus a backfill check.

**R10. Session hardening. P1 / M**
- Sessions cannot be revoked. A password reset, role change or deactivation does not end existing cookies: `auth-actions.ts:127` only clears the current browser.
- `src/lib/session.ts:101-106` (`getCurrentDriver`) does not re-check that the driver is active or unlocked.
- `session.ts:88-90` writes `lastSeen` on reads.
- **Fix:** add a `session_version` (or `tokens_valid_after`) column checked in `getCurrentUser`/`getCurrentDriver`, add a driver status check, and throttle the `lastSeen` writes.

**R11. Secrets fall back to derived values. P1 / S**
- `session.ts:19-24` falls back to `sha256(DATABASE_URL)` and then to `"masar-local-dev-only"`. `src/lib/auth/tick-secret.ts:7-11` does the same.
- A leaked database URL therefore lets an attacker forge sessions.
- **Fix:** throw at boot when `NODE_ENV==="production"` and `AUTH_SECRET` is unset.

**R12. Password-reset links can be poisoned through the Host header. P1 / S**
- `auth-actions.ts:101-103` builds the link from the `Host` / `x-forwarded-proto` request headers.
- **Fix:** use a configured `APP_URL`.

### P2

**R13. Some API routes ignore module permissions. P2 / S**
- `src/app/api/live/route.ts:6-9` returns the full live fleet snapshot to any user, including `finance`, which has no `map` access.
- `src/app/api/tick/route.ts:42` returns `sidebarCounts` to any role.
- **Fix:** add `requireAccess("map","view")` and filter the counts by `accessTo`.

**R14. Branch is not enforced on the server, and filtering happens after loading all rows. P2 / M**
- Every list loads all rows and then filters in JavaScript:
  - `src/server/attention.ts:78,161,193,201`
  - `reports.ts:108-112`
  - `report-data.ts:64`
  - `ops.ts:494`
  - the `overview/page.tsx:118`, `compliance/page.tsx:125`, `shipments/page.tsx:145` and `incidents/page.tsx:38` pages
- A branch-scoped user (`users.branchId`) can still read other branches through actions and routes.
- **Fix:** push `branchId` into the SQL `WHERE`, add indexes, and decide whether branch is an authorization boundary. If it is, enforce it in the guard.

**R15. Performance hot spots. P2 / M**
- `findDriverByPhone` (`auth-actions.ts:140-145`) loads every driver on each PIN login. Store a normalized phone column with a unique index.
- Files are stored as `bytea` (`schema.ts:566-589`), so they bloat the database and backups and are read as whole rows. Move them to Supabase Storage or Vercel Blob with signed URLs.
- `revalidatePath("/[lang]","layout")` runs on every mutation in about 6 action files, which purges the whole app cache. Scope it with `revalidateTag`.
- The pool runs `max: 1` (`client.ts:22-34`), so parallel queries in a page are serialized.
- `FillMap` is imported statically (`fuel/[incidentId]/page.tsx:10`). It is the only map that is not wrapped in `dynamic()`.

**R16. Timezones and schema hygiene. P2 / S**
- These timestamps lack a time zone: `passwordResets.expiresAt/usedAt` (`schema.ts:151-152`) and `driverAssignments.startedAt/endedAt` (L217-218). Convert them to `timestamptz`.
- Riyadh-date parsing (`actions.ts:351`, "+03:00") is correct but ad hoc. Centralize it in one `riyadhDay()` helper.
- RLS with no policies is fine today. Document it as deliberate deny-all, and never expose the anon key.

**R17. Hygiene. P2 / S**
- The stray dependency `"cn": "^0.4.0"` in `package.json` is unused.
- `README.md` is still create-next-app boilerplate.
- `/api/sms/inbound` is open when `NODE_ENV!=="production"`, which also covers previews.

---

## 3. Dead code, duplication, tests, CI

**Unused exports** (no references outside their own file):

| File | Export |
|---|---|
| `src/server/fleet.ts` | `getOverview` |
| `src/server/ops.ts` | `countActiveIncidents`, `incidentMetrics`, `listWorkshops` |
| `src/server/users.ts` | `userHistory` |
| `src/server/doc-files.ts` | `listDocFiles` |
| `src/lib/xlsx.ts` | `buildCsv` |
| `src/domain/…` | `dispatchBlockReasons` (block-rules), `missingDocs` and `FAHAS_TITLE` (guide), `limitStartsAt` (lifecycle), `isSilent` (silence), `OTHER_LABEL` (faults), `totalWork` (users/rules) |

**Unused component modules:**
- `components/ui/avatar.tsx`
- `ui/scroll-area.tsx`
- `ui/table.tsx`
- `components/compliance/overview-card.tsx`

Delete them, or add `knip` to CI to catch this automatically.

**Duplication:**
- `const refresh = () => revalidatePath(...)` is copied into about 6 action files.
- The file-serving route logic is copied between `api/doc-files/[fileId]` and `api/wo-files/[fileId]`. Extract a `serveBlob()` helper, which is also where the fix for R5 belongs.
- The guard, try-parse and revalidate sequence repeats in every action. A `defineAction` wrapper would cover R6 too.
- The i18n strings are split across `ar.json`/`en.json` plus about 9 TS dictionaries (`insights-`, `maintenance-`, `monitoring-`, `report-builder-`, `driver-`, `compliance-dictionary.ts`, `landing.ts`, `fill.ts`, `feedback.ts`). Nothing checks that ar and en have the same keys for the TS ones. Add a key-parity test.

**Test coverage: 0%.** In priority order, the gaps are:
1. Authz matrix: every exported action and route × the 5 roles plus driver plus anonymous should give the expected allow or deny. This catches R1, R2 and R13.
2. `src/domain/*` pure functions (compliance snapshot, block rules, lifecycle, fuel checks), which are cheap to unit test with Vitest.
3. Session sign and verify, expiry and tamper handling, plus lockout and `burnTime`.
4. Migrations: apply 0000→0026 on a fresh PGlite and check the result against `schema.ts` (`drizzle-kit check`).
5. Import parsers (fuel and shipment CSV/XLSX) with malformed rows.
6. A Playwright smoke test of login → overview → create incident in both ar (RTL) and en.

**CI status: none.** There is no `.github/workflows`, and Vercel builds `main` directly. A proposed `ci.yml` on PRs runs:
1. `npm ci`
2. `tsc --noEmit`
3. `eslint --quiet`
4. `vitest run`
5. `next build`
6. `knip`
7. the Storybook job (Section 4)

---

## 4. Storybook proposal

**Versions** (checked with `npm view` on 2026-10-14):

| Package | Version |
|---|---|
| `storybook`, `@storybook/nextjs-vite`, `@storybook/addon-a11y`, `@storybook/addon-vitest`, `@storybook/addon-themes` | 10.6.2 |
| `@chromatic-com/storybook` | 5.5.1 |
| `@storybook/test-runner` | 0.26.0 |
| `vitest`, `@vitest/browser-playwright` | 5.0.4 |

- `@storybook/nextjs-vite` declares support for `next ^14 || ^15 || ^16`, `react ^19` and `vite ^5–8`.
- `@storybook/addon-vitest` declares support for `vitest ^3–5`.

**Framework choice: `@storybook/nextjs-vite`.** Turbopack is not a Storybook builder. The Vite framework gives the fastest startup and is the one the Vitest addon targets. Its built-in mocks for `next/navigation`, `next/link` and `next/image` work, and Tailwind v4 runs through `@tailwindcss/vite`. `@storybook/nextjs` (webpack) remains the fallback if a Next-specific feature breaks.

**Setup:**
- `.storybook/main.ts`:
  - `framework: "@storybook/nextjs-vite"`
  - `stories: ["../src/**/*.stories.tsx"]`, with stories co-located next to their components
  - `addons: [a11y, vitest, themes, docs]`
  - `viteFinal` adds `@tailwindcss/vite` and sets the alias `@ → src`
- `.storybook/preview.tsx`:
  - Imports `src/app/globals.css`, which pulls in the token CSS.
  - Loads the app fonts through CSS variables (`--font-sans`, `--font-mono`). Use a local `@font-face` because `next/font` is not reliable under Vite.

**Decorators (global toolbar):**
- **Locale and direction** (`ar` | `en` | `ur`): set `<html lang dir>` and wrap the story in base-ui's `DirectionProvider` (`components/ui/direction.tsx`). Pass the matching dictionary JSON to components that take `dict` props. RTL is the default, because Arabic is the primary locale.
- **Theme:** `withThemeByClassName({ themes: { light: "", dark: "dark" }, parentSelector: "html" })`, matching `app/[lang]/layout.tsx:44`.
- **Density:** a toolbar global sets `data-density="default|touch"` on the story root (`styles/tokens/density.css:21`).
- **Viewport:** desktop 1440, tablet and a 390 phone viewport for the driver PWA.

**Mocking:**
- Server-only modules:
  - Map `server-only` to an empty module.
  - Map `@/db/client`, `@/server/*` and `next/root-params` to stubs (`.storybook/mocks/*`) through `viteFinal` `resolve.alias`. Storybook 10 module mocking (`sb.mock()` in preview) is the preferred route.
  - Server Actions passed as props get `fn()` from `storybook/test`, so the interaction panel can assert on calls.
- i18n: `getDictionary()` is async and server-only. Stories should import `dictionaries/{en,ar}.json` statically, and a `useStoryDict()` helper reads the locale global.
- Map and charts: mock `maplibre-gl` with a canvas placeholder, or skip map stories at first. Recharts needs a fixed-size parent so `ResponsiveContainer` has a width.

**Addons and testing:**
- `@storybook/addon-a11y` with `parameters.a11y.test = "error"` runs axe in CI and fails on violations. Check contrast in both themes.
- `@storybook/addon-vitest` runs every story, including `play()` interaction tests, as a Vitest browser test in Playwright Chromium. That gives one runner for unit tests and stories.
- Visual regression (free): Playwright `toHaveScreenshot()` over the `storybook-static` index (`/iframe.html?id=…`) across the {ar-rtl, en-ltr} × {light, dark} matrix, with baselines committed under `tests/visual/`. Chromatic's free tier (5k snapshots/month) is the managed alternative.

**CI step** (job `storybook` in `ci.yml`):
1. `npx playwright install --with-deps chromium`
2. `npx vitest run --project storybook`
3. `npx storybook build -o storybook-static`
4. `npx playwright test tests/visual`
5. Upload the diff artefact on failure.

**Deploy:** create a separate Vercel project in the same repo:
- Build command `npx storybook build -o storybook-static`
- Output directory `storybook-static`
- Framework preset "Other"
- Use Ignored Build Step `git diff --quiet HEAD^ HEAD -- src/components src/styles .storybook` so it only rebuilds on UI changes.
- Protect it with Vercel Deployment Protection.

**Effort:** about 1 day for setup (framework, Tailwind, decorators, mocks, CI), then about 0.5 day per 5 components including RTL and dark variants and a `play()` test. The first 15 components take about **3–4 days**.

**First 15 components** (shared primitives and the most-reused fleet components first):

| # | Component | Stories / interactions |
|---|---|---|
| 1 | `ui/button` | variants × sizes × disabled/loading, icon mirroring in RTL |
| 2 | `ui/badge` | all tones |
| 3 | `fleet/status-badge` | every vehicle and driver status, ar and en labels |
| 4 | `fleet/plate-number` | Saudi plate, Arabic and Latin, RTL |
| 5 | `ui/stat-card` | with trend, empty, loading |
| 6 | `ui/segmented` | keyboard arrows reversed in RTL |
| 7 | `ui/filter-chip` | toggle, clear, `play()` |
| 8 | `ui/select-menu` | open, select, `play()` |
| 9 | `ui/data-table` + `ui/pagination` | sort, empty, 1k rows, touch density |
| 10 | `ui/side-panel` / `ui/sheet` | opens from the correct side in RTL, focus trap |
| 11 | `ui/alert-dialog` | confirm and cancel flow with `fn()` action |
| 12 | `ui/chart` + `reports/report-chart` | RTL mirroring, dark theme |
| 13 | `fleet/page-header` + `fleet/no-access` + `fleet/page-error` | `retry` callback |
| 14 | `incidents/emergency-banner` | SOS states, reduced motion |
| 15 | `layout/notification-bell` | counts, empty, a11y label |

Next in line: `overview/period-tile`, `drivers/score`, `shipments/shipment-row`, `messages/composer`, `ui/info-tip`, `ui/skeleton`.

---

## 5. Engineering roadmap

**Milestone 1, "Safe to show a real customer" (1–1.5 weeks)**
- R1, R2, R3, R11 and R12: a `DEMO_MODE` gate, admin-only demo levers, no destructive migrate-on-boot, a mandatory `AUTH_SECRET` and an `APP_URL` for reset links.
- R5: the file-type allow-list plus a sandbox CSP, through a shared `serveBlob()`.
- R13: module checks on `/api/live` and `/api/tick`.
- CI v1: tsc, eslint, `next build` and a Vitest authz-matrix suite with a test for every exported action.
- Move hosted migrations into a deploy step.
- Exit criteria: the authz matrix is green, and a prod deploy with `DEMO_MODE` unset exposes no demo surface.

**Milestone 2, "Correct under load and concurrency" (2 weeks)**
- R6: a `defineAction(schema, module, level)` wrapper with zod, applied across all `src/server/*-actions.ts`.
- R7: transactions for multi-write flows and atomic token use.
- R8: an atomic engine claim plus a Vercel cron for `/api/engine`.
- R9 and R16: money to `numeric`, and `timestamptz` everywhere, with backfill migrations and tests.
- R10: a session version for revocation and a driver status check.
- Domain unit tests for `src/domain/*` (target 80% line coverage there) and migration tests on PGlite.

**Milestone 3, "Scale and design-system maturity" (2–3 weeks)**
- R14 and R15:
  - SQL-level branch scoping with indexes; decide whether branch is an authorization boundary.
  - Move files to object storage.
  - Indexed phone lookup.
  - Tag-scoped revalidation.
  - Raise the pool size (transaction pooler or `max` greater than 1).
  - Lazy-load `FillMap`.
  - Set a bundle budget with `@next/bundle-analyzer`.
- Storybook: the first 15 components, the a11y gate, Playwright visual regression in CI, and the Vercel-hosted `storybook-static`.
- Remove dead code from Section 3, add `knip` to CI, add an i18n key-parity test, and replace the README with real setup and env docs.
- Playwright E2E smoke tests in ar and en (office plus driver PWA) on preview deployments.
