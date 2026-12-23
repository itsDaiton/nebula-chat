#!/usr/bin/env bash
# PostToolUse hook: auto-fix the edited file, then feed what ESLint could not fix back to Claude (exit 2).
# The edit has already happened. Only the edited file is linted; the Stop hook typechecks the rest.

set -u

payload="$(cat 2>/dev/null || true)"
edited="$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty' 2>/dev/null)"

case "$edited" in
*.ts | *.tsx | *.js | *.jsx) ;;
*) exit 0 ;;
esac

repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$repo_root" || exit 0
[ -f "$edited" ] || exit 0

# Mid-change a just-added import is still unused, so CI alone reports those.
if ! findings="$(pnpm exec eslint --fix --quiet --no-warn-ignored \
  --rule '{"@typescript-eslint/no-unused-vars":"off"}' "$edited" 2>&1)"; then
  printf '[lint] fix these before moving on:\n%s\n' "$findings" >&2
  exit 2
fi

if ! restating="$(node --no-warnings scripts/restating-comments.ts "$edited" 2>&1)"; then
  printf '[lint] comment restates the code; delete it or say why:\n%s\n' "$restating" >&2
  exit 2
fi

exit 0
