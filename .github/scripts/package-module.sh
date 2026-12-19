#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
STAGING_DIR="$ROOT_DIR/dist/paranormal-tweaks"
OUTPUT_FILE="$ROOT_DIR/paranormal-tweaks.zip"

rm -rf "$STAGING_DIR" "$OUTPUT_FILE"
mkdir -p "$STAGING_DIR"

rsync -a \
  --exclude='.git/' \
  --exclude='.github/' \
  --exclude='dist/' \
  --exclude='tests/' \
  --exclude='node_modules/' \
  --exclude='package.json' \
  --exclude='package-lock.json' \
  --exclude='.gitignore' \
  --exclude='CHANGELOG.md' \
  --exclude='README.md' \
  "$ROOT_DIR/" "$STAGING_DIR/"

# Foundry expects the ZIP to contain the module directory, with all module
# files nested inside it: paranormal-tweaks/module.json, scripts/, templates/, etc.
(
  cd "$ROOT_DIR/dist"
  zip -qr "$OUTPUT_FILE" "paranormal-tweaks"
)

ZIP_CONTENTS="$(unzip -Z1 "$OUTPUT_FILE")"
if ! grep -Fxq "paranormal-tweaks/" <<<"$ZIP_CONTENTS"; then
  echo "Package archive is missing the top-level paranormal-tweaks/ directory." >&2
  exit 1
fi

for required_file in paranormal-tweaks/module.json paranormal-tweaks/scripts/main.js paranormal-tweaks/scripts/tweaks/hideout-dice.mjs; do
  if ! grep -Fxq "$required_file" <<<"$ZIP_CONTENTS"; then
    echo "Package archive is missing required entry: $required_file" >&2
    exit 1
  fi
done

if grep -Ev '^paranormal-tweaks(/|$)' <<<"$ZIP_CONTENTS" | grep -q .; then
  echo "Package archive contains entries outside the top-level paranormal-tweaks/ directory." >&2
  exit 1
fi

echo "Foundry package created and validated: $OUTPUT_FILE"
