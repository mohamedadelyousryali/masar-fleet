#!/usr/bin/env bash
# PreToolUse hook for Bash. Stops `git push` to main, force pushes, and
# `git commit` while on main. main is what Vercel publishes to production, so
# it only changes through the merge-to-main skill (which sets ALLOW_MAIN_PUSH=1
# after the user says yes).
# Exit code 2 = block the command and show the message to Claude.
set -u

cmd=$(python3 -c 'import json,sys
try:
    print(json.load(sys.stdin).get("tool_input",{}).get("command",""))
except Exception:
    print("")' 2>/dev/null)

case "$cmd" in
  *"git push"*|*"git commit"*|*"git merge"*) ;;
  *) exit 0 ;;
esac

branch=$(git branch --show-current 2>/dev/null || true)
allow=0
case "$cmd" in *"ALLOW_MAIN_PUSH=1"*) allow=1 ;; esac

block() { echo "BLOCKED: $1" >&2; exit 2; }

# Force pushes are never allowed from here.
if echo "$cmd" | grep -Eq 'git push.*( --force( |$)| -f( |$)|\+[A-Za-z0-9_/.-]+)'; then
  block "Force push is not allowed. Use the git-rescue skill, and ask the user first."
fi

# Pushing to main (explicitly, or while standing on main).
if echo "$cmd" | grep -Eq 'git push'; then
  if echo "$cmd" | grep -Eq '(^|[ :])(main|master)( |$)|HEAD:(main|master)' || { [ "$branch" = main ] || [ "$branch" = master ]; }; then
    [ "$allow" = 1 ] && exit 0
    block "main is production. Work on a branch (start-task skill) and ship it with merge-to-main."
  fi
fi

# Committing directly on main.
if echo "$cmd" | grep -Eq 'git (commit|merge)' && { [ "$branch" = main ] || [ "$branch" = master ]; }; then
  # merge-to-main merges on main on purpose, with ALLOW_MAIN_PUSH=1.
  [ "$allow" = 1 ] && exit 0
  block "You are on main. Create a branch first (start-task skill); use git-rescue if changes are already made."
fi

exit 0
