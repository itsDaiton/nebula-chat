#!/usr/bin/env bash
# The paths-filter definition for build.yml: each package rebuilds on its own folder and on every workspace lib it
# depends on, transitively, read from package.json so a new dependency needs no second edit here.
set -euo pipefail

deps_of() {
  jq -r '[(.dependencies // {}), (.devDependencies // {}) | keys[] | select(startswith("@nebula-chat/")) | ltrimstr("@nebula-chat/")] | unique[]' "$1/package.json"
}

# The lib folders a package needs, itself excluded, closed over the libs' own dependencies.
closure() {
  local seen=" " queue=("$@") next
  while ((${#queue[@]})); do
    next="${queue[0]}"
    queue=("${queue[@]:1}")
    [[ "$seen" == *" $next "* ]] && continue
    [ -d "libs/$next" ] || continue
    seen+="$next "
    while IFS= read -r dep; do queue+=("$dep"); done < <(deps_of "libs/$next")
  done
  echo "$seen"
}

for dir in apps/* libs/*; do
  [ -f "$dir/package.json" ] || continue
  id="${dir#*/}"
  echo "$id:"
  echo "  - '$dir/**'"
  mapfile -t direct < <(deps_of "$dir")
  for lib in $(closure "${direct[@]}"); do
    [ "$lib" = "$id" ] || echo "  - 'libs/$lib/**'"
  done
done

cat <<'YAML'
# `scripts/` belongs to no workspace package, so it is outside the build matrix and gets its own lint/format/typecheck job.
scripts:
  - 'scripts/**'
  - 'tsconfig.scripts.json'
  - 'eslint.config.ts'
  - 'prettier.config.mts'
# Root-level files that change how every package is installed, linted, typechecked or built: any of these rebuilds everything.
shared:
  - 'scripts/boot-bundles.sh'
  - 'scripts/bundle-app.ts'
  - 'scripts/bundleChecks.ts'
  - 'scripts/bundleLauncher.cjs'
  - 'scripts/post-sonar-quality-comment.ts'
  - 'scripts/path-filters.sh'
  - '.github/workflows/build.yml'
  - 'pnpm-workspace.yaml'
  - 'pnpm-lock.yaml'
  - 'package.json'
  - '.npmrc'
  - 'eslint.config.ts'
  - 'prettier.config.mts'
  - 'tsconfig.scripts.json'
  - 'turbo.json'
YAML
