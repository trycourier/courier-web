#!/bin/bash
#
# Builds one package and prints the raw and gzipped size of each bundle at the top of
# its dist/. The build also writes a treemap of the bundle to <package>/stats.html.
#
# Usage: yarn analyze <package>   e.g. `yarn analyze courier-ui-inbox`
#        (the @trycourier/ prefix is optional)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ $# -eq 0 ]; then
  echo "Usage: yarn analyze <package>   e.g. yarn analyze courier-ui-inbox" >&2
  exit 1
fi

PACKAGE_NAME="${1#@trycourier/}"
TARGET_DIR="$ROOT_DIR/@trycourier/$PACKAGE_NAME"

# Only the Vite-built packages produce the bundles and treemap this reports on.
if [ ! -f "$TARGET_DIR/vite.config.ts" ]; then
  echo "No Vite package at @trycourier/$PACKAGE_NAME" >&2
  exit 1
fi

cd "$TARGET_DIR"
rm -rf dist
yarn build

echo
echo "@trycourier/$PACKAGE_NAME"
found=0
for bundle in dist/*.js dist/*.mjs dist/*.cjs; do
  [ -f "$bundle" ] || continue
  found=1
  raw=$(wc -c < "$bundle" | tr -d ' ')
  gzipped=$(gzip -c "$bundle" | wc -c | tr -d ' ')
  awk -v name="$bundle" -v raw="$raw" -v gz="$gzipped" \
    'BEGIN { printf "  %-18s %8.2f KB   gzip %8.2f KB\n", name, raw / 1024, gz / 1024 }'
done

if [ "$found" -eq 0 ]; then
  echo "No JavaScript bundle found in dist/" >&2
  exit 1
fi
echo "  treemap: @trycourier/$PACKAGE_NAME/stats.html"
