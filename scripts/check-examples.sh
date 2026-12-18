#!/usr/bin/env bash
#
# Builds, type-checks and lints every example app the way a fresh clone would.
#
# Keeps going after a failure so one broken app can't hide another, then exits
# nonzero if anything failed. Vite builds don't type-check, and lint runs
# separately from `next build`, so those get their own steps.
#
# Usage: ./scripts/check-examples.sh [app ...]   (default: every app in examples/)
# Logs:  $LOG_DIR (default: a new temp dir, printed at the start)
#
# Expects `yarn install` and `yarn build-packages` to have run.

set -u
cd "$(dirname "$0")/.."

LOG_DIR="${LOG_DIR:-$(mktemp -d)}"
mkdir -p "$LOG_DIR"
echo "Logs: $LOG_DIR"

if [ "$#" -gt 0 ]; then
  apps=("$@")
else
  apps=()
  for dir in examples/*/; do
    # A removed example can leave ignored files behind (node_modules, build output).
    [ -f "$dir/package.json" ] || continue
    apps+=("$(basename "$dir")")
  done
fi

failed=0

# Build without credentials, even when you have a local .env, so the output
# matches CI and the smoke test sees every app signed out. A variable that is
# already set, even to nothing, wins over the same one in a .env file.
export VITE_USER_ID= VITE_JWT= NEXT_PUBLIC_USER_ID= NEXT_PUBLIC_JWT=

run() {
  local label="$1"
  shift
  if "$@" > "$LOG_DIR/$label.log" 2>&1; then
    printf '  pass  %s\n' "$label"
  else
    printf '  FAIL  %s  (%s)\n' "$label" "$LOG_DIR/$label.log"
    failed=1
  fi
}

has_script() {
  node -e "process.exit(require('./examples/$1/package.json').scripts?.['$2'] ? 0 : 1)"
}

for app in "${apps[@]}"; do
  echo "$app"
  run "$app-build" yarn workspace "$app" run build
  if has_script "$app" typecheck; then
    run "$app-typecheck" yarn workspace "$app" run typecheck
  fi
  if has_script "$app" lint; then
    run "$app-lint" yarn workspace "$app" run lint
  fi
done

exit "$failed"
