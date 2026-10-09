---
name: merge-to-main
description: Ship a finished feature branch to production by merging it into main, then clean up. Use when the user says merge, ship, publish, go live, "it is done", or "put it on main". Checks the preview first, merges, watches the production deploy, deletes the branch, and explains how to roll back.
---

# merge-to-main

Merging into main publishes to production on Vercel. This is the one step that is not undoable by waiting, so do it deliberately. The user works alone, so no pull request is needed; the safety comes from the branch and the preview. If the user asks for a PR (to practise the concept or leave a record), open one with the GitHub tools instead and merge from there.

Explain each step in a sentence or two of simple Egyptian Arabic.

## Steps

1. **Ready check.** All of these must be true, otherwise say what is missing and stop:
   - Working tree clean and everything pushed (`git status`, `git log origin/<branch>..HEAD` is empty).
   - The latest Vercel preview for this branch is READY (check with `list_deployments` filtered by branch). An ERROR preview never gets merged.
   - The user says they have looked at the preview URL. Ask once if unsure.
   - Database changes (anything in `src/db/migrations` or `src/db/schema`): the production database migrates itself the moment the new version starts. Read the `safety-guardrails` skill and get an explicit yes first.
2. **Bring the branch up to date.** `git fetch origin main`; if main moved, `git merge origin/main` into the branch, resolve conflicts here (never on main), push, and wait for the preview again.
3. **Run `explain-my-diff`** on `origin/main..<branch>` so the user knows exactly what is about to go live.
4. **Merge.** `git switch main && git pull --ff-only origin main && git merge --no-ff <branch> -m "Merge <branch>: <what it does>"` then `git push origin main`. The repo's push guard blocks pushes to main by default; the user must say "yes, merge to main" in this conversation, and then the guard is allowed through with `ALLOW_MAIN_PUSH=1 git push origin main`. Use plain `--no-ff` merges so each feature is one visible unit in history.
5. **Watch production.** Check `list_deployments` with `target=production` until READY or ERROR. If ERROR, offer an immediate rollback (below) before anything else.
6. **Clean up.** Delete the branch locally and on GitHub: `git branch -d <branch>` and `git push origin --delete <branch>`. Old branches pile up fast and make it hard to see what is real work. Confirm the delete with the user only if the branch had unmerged commits.
7. Tell the user the production URL (`masar-fleet-ten.vercel.app`) to check.

## Rolling back
Fastest: in Vercel, Deployments, pick the last good production deployment, Promote / Instant Rollback (deployments with `isRollbackCandidate: true`). This restores the old version instantly without touching git, but it does not undo database migrations. Afterwards fix the problem on a new branch with `fix/` and merge normally. `git revert <merge-commit> -m 1` undoes a merge in history without rewriting it.
