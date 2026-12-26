#!/usr/bin/env bash
# Starts the server and worker with render.yaml's own start commands, waits for /health and stops them with SIGTERM.
# Then does it again with a broken bundle, which must leave the plain build running.
# Needs `build` and `bundle` run, and an empty Postgres and Redis at DATABASE_URL and REDIS_URL.
set -euo pipefail

export NODE_ENV=production OPENAI_API_KEY=unused RESEND_API_KEY=unused EMAIL_FROM=ci@example.com
export BETTER_AUTH_SECRET=placeholder-better-auth-secret-never-used BETTER_AUTH_URL=https://example.com

boot() {
  local app="$1" port="$2" running="$3" log start pid
  log="$(mktemp)"
  start="$(sed -n "s#^    startCommand: \(cd apps/$app .*\)#\1#p" render.yaml)"
  PORT="$port" bash -c "$start" >"$log" 2>&1 &
  pid=$!
  if ! curl -fsS --retry 60 --retry-delay 1 --retry-all-errors "http://127.0.0.1:$port/health" >/dev/null 2>&1; then
    cat "$log"
    return 1
  fi
  # Both builds answer the same, so only the command line tells which one runs.
  tr '\0' ' ' <"/proc/$pid/cmdline" | grep "$running/$app.js"
  kill -TERM "$pid"
  if ! wait "$pid"; then
    cat "$log"
    return 1
  fi
}

boot_both_builds() {
  local app="$1" port="$2" bundle="apps/$1/dist/src/bundle/app.js"
  boot "$app" "$port" dist/src/bundle
  mv "$bundle" "$bundle.whole"
  echo 'throw new Error("Broken on purpose");' >"$bundle"
  boot "$app" "$port" dist/src
  mv "$bundle.whole" "$bundle"
}

boot_both_builds server 3000
boot_both_builds worker 3001
