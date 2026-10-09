---
name: git-rescue
description: Fix git mistakes without losing work. Use when the user says they messed up, broke something, committed on the wrong branch or on main, pushed too early, committed a secret or a big file, has merge conflicts, wants to undo or go back, lost changes, or sees confusing git errors. Also use for "everything is red" after a bad merge.
---

# git-rescue

Mistakes in git are almost always recoverable as long as nothing is thrown away in a hurry. Stay calm and slow here: the user is learning and may be anxious. Speak in simple Egyptian Arabic, reassure briefly, explain what happened and why the fix works.

## First, always
1. Do not run any destructive command yet. Run `git status`, `git branch --show-current`, `git log --oneline -n 10`, and `git log origin/main..HEAD --oneline` to see the real situation.
2. Make a safety copy before fixing: `git branch backup/<what>-$(date +%m%d-%H%M)`. A branch is just a pointer; this makes the next steps undoable.
3. Say what you found in one sentence, then propose the fix and wait for a yes if it changes history or touches the remote.

## Situations

**I committed on main (not pushed).** Move the commits to a new branch and put main back:
create the branch where you are, `git switch -c fix/<name>`, so it holds the commits. Then point local main back at the live one: `git branch -f main origin/main`. Work is safe on the new branch and main is clean again.

**I pushed to main by mistake.** If the deploy is broken, roll back production first in Vercel (promote the last good deployment). Then undo in history without rewriting it: `git revert <sha>` on a branch, merge. Do not force-push main.

**Uncommitted changes on the wrong branch.** `git stash push -u -m "<why>"`, switch branch, `git stash pop`.

**Merge conflict.** Explain conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`: your version vs theirs). Resolve file by file keeping the intended behaviour of both sides, run build/lint, then `git add` and commit. If it gets worse, `git merge --abort` returns to before the merge.

**I want to undo my last commit.** Not pushed: `git reset --soft HEAD~1` keeps the changes staged. Pushed on a feature branch: prefer `git revert`.

**I committed a secret or huge file.** Not pushed: `git reset --soft HEAD~1`, remove it, add to `.gitignore`, recommit. Pushed: first rotate the secret at the provider (Supabase, Vercel, GitHub) because it is already exposed; then ask before any history rewrite, which needs a force push and is only for branches nobody else uses.

**I deleted/lost something.** `git reflog` lists where HEAD has been, even after resets; recover with `git branch recover/<name> <sha>`. Lost uncommitted edits cannot be recovered by git, so say so honestly and check editor history or `git stash list`.

**Too many old branches.** List with `git branch -r --merged origin/main`; those are safe to delete (their commits are already in main). Branches not merged need a look first.

## After the fix
Show the user how to see the state is healthy (`git status` clean, branch name, latest Vercel deploy READY) and name the habit that would have prevented it (usually: start a branch first, or run `save-work` before experimenting).
