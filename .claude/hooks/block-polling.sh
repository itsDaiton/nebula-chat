#!/usr/bin/env bash
# PreToolUse hook for Bash: blocks a foreground `sleep` that waits on CI or on a background task.
# Both report back by themselves, so the sleep only holds the turn (and the prompt cache) hostage.

set -u

payload="$(cat)"
command -v jq >/dev/null 2>&1 || exit 0
[ "$(printf '%s' "$payload" | jq -r '.tool_input.run_in_background // false')" = true ] && exit 0
# Heredoc bodies are files being written, not commands being run.
cmd="$(printf '%s' "$payload" | jq -r '.tool_input.command // empty' | awk '
  end != "" { if ($0 ~ "^[[:space:]]*" end "$") end = ""; next }
  { print }
  match($0, /<<-?[[:space:]]*["\047]?[A-Za-z_]+/) { end = substr($0, RSTART, RLENGTH); gsub(/[^A-Za-z_]/, "", end) }
')"

# A short pause (a server coming up) is fine; a loop repeats its sleep, so there any length counts.
long_sleep='(^|[^[:alnum:]_-])sleep[[:space:]]+([1-9][0-9]+|[1-9][0-9.]*[mh])'
loop_sleep='[[:space:]]do[[:space:]]+sleep[[:space:]]+[0-9]'
[[ "$cmd" =~ $long_sleep || "$cmd" =~ $loop_sleep ]] || exit 0

if [[ "$cmd" =~ /tasks/[[:alnum:]_-]+\.output ]]; then
  echo "[block-polling] BLOCKED: don't sleep on a background task. You are notified when it exits." >&2
  echo "Do other work or end the turn. To wait for one line of its output, use the Monitor tool." >&2
  exit 2
fi

if [[ "$cmd" =~ (/check-runs|/check-suites|/actions/runs|gh[[:space:]]+run[[:space:]]+(watch|view)|gh[[:space:]]+pr[[:space:]]+checks) ]]; then
  echo "[block-polling] BLOCKED: don't sleep on CI. Call subscribe_pr_activity and end the turn: results arrive as events." >&2
  echo "With no PR to subscribe to, run the wait with run_in_background: true; you are notified when it exits." >&2
  exit 2
fi

exit 0
