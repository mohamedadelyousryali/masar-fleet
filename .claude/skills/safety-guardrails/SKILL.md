---
name: safety-guardrails
description: Rules for risky or costly actions in this project: database migrations, secrets and env vars, deleting things, force pushes, and anything that costs money. Use before touching src/db, migrations, auth or session code, environment variables, Vercel or Supabase settings, deleting branches/files, or whenever a tool or service asks to upgrade or add a payment method. Read this even when the user did not mention risk.
---

# safety-guardrails

This is a portfolio project on free tiers, with the owner learning. The aim is that no mistake costs money, loses data, or leaks a secret. When a rule below applies, stop and ask the user in simple Egyptian Arabic, explain the risk in one sentence, and wait for a clear yes.

## Never spend money
Do not use, enable or suggest anything paid or that needs a card: Supabase branching (Pro-only; do not call the Supabase `create_branch`/`merge_branch`/`reset_branch` tools), Vercel Pro features, extra seats, paid add-ons, domain purchases, upgrading a plan. If a service says "upgrade", stop and tell the user. Free-tier limits to respect: Vercel Hobby caps deployments per day (batch small tweaks), Supabase Free pauses a project after about a week idle and has few connections.

## Database (Supabase, Drizzle)
- Migrations in `src/db/migrations` run automatically at app start (`src/db/hosted-migrate.ts`). Merging a migration to main therefore changes the production database within minutes, and there is no undo button. Ask first, show the SQL in plain words, say what data it affects.
- Never edit an existing migration file that has been applied; add a new one.
- `hosted-migrate.ts` drops and rebuilds the app's tables if the Drizzle tracking table is missing. Do not touch that file, or run anything resembling a reset or seed against the hosted database, without an explicit yes.
- Do not run destructive SQL (`drop`, `truncate`, `delete` without `where`) through the Supabase tools. Prefer read-only queries to look at data.

## Secrets
- `.env*` files stay git-ignored (only `.env.example`, with empty values, is committed). Never print, log, commit or paste real values of `DATABASE_URL`, `POSTGRES_*`, `SUPABASE_*KEY`, `AUTH_SECRET`, `CRON_SECRET`.
- Before every commit, scan the staged diff for key-looking strings (`eyJ`, `sk_`, `postgres://user:pass@`, long random tokens).
- If a secret ever reached git history, treat it as leaked: rotate it at the provider first, then clean history with the `git-rescue` skill. Deleting the file is not enough.
- Never decrypt Vercel env values to look at them unless the user asks.

## Git
- No commits or pushes to `main` except through `merge-to-main`.
- No `--force`, `reset --hard`, `clean -fd`, `checkout .` or `branch -D` without showing exactly what will be lost and getting a yes. If you must rewrite history on a branch, use `--force-with-lease` and only on a branch only the user uses.
- Do not delete a remote branch that has commits not in main.

## Changes that touch many things
Shared UI (`Button`, `PlateNumber`, `DataTable`, tokens) and auth/session code affect every page. Say so before editing, and check at least two other pages in the preview afterwards.
