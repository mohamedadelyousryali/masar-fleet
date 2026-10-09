---
name: start-task
description: Start any new piece of work on a clean branch. Use this whenever the user says they want to build, change, fix, tweak, add or try something in the project, even if they never mention git or branches ("let's add X", "change the button", "fix the fuel page", "start working on Y"). Creates a correctly named branch from an up-to-date main so work never lands on main by accident.
---

# start-task

Every change starts on its own branch. The reason: `main` is what Vercel publishes to production, so anything committed there goes live within a minute. A branch gives the user a safe place to try things, and Vercel builds a private preview URL for it for free.

The user is a product designer learning git by doing. Teach as you go: after each step, add one or two plain sentences in simple Egyptian Arabic saying what you did and why. Keep it short, no lecture.

## Steps

1. **Check where we are.** Run `git status --short` and `git branch --show-current`.
   - Uncommitted changes exist: stop and ask whether they belong to the new task. Never carry them silently onto a new branch and never discard them.
   - Already on a feature branch with unfinished work: ask whether to continue it or start another one.
2. **Sync main.** `git fetch origin main`, then branch from `origin/main` so the branch starts from what is really live: `git switch -c <name> origin/main`.
3. **Name the branch** `<type>/<short-kebab-description>`:
   - `feat/` new behaviour or screen, `fix/` something broken, `ui/` visual polish only, `chore/` tooling/docs, `db/` schema or migration.
   - Keep it to 2-4 words: `feat/work-order-quote`, `ui/plate-sizes`, `fix/fuel-500`.
   - One branch = one idea. If the request has two unrelated parts, say so and suggest two branches.
4. **Restate the task** in one sentence plus 2-4 "done when" checks (what the user will look at to decide it works). For anything touching data or more than a couple of files, add a short plan and wait for a yes before editing.
5. Tell the user the branch name and that nothing is live until they merge it.

## Why not just work on main
In this project main auto-deploys. Earlier work pushed small tweaks straight to main and some of them broke production (database connection errors had to be fixed and reverted live). A branch makes a mistake cheap.
