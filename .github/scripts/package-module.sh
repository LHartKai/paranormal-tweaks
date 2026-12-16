#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/../.." && pwd)"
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

# Foundry extracts this archive into the module's data folder, so its files
# must sit at the ZIP root and must not be nested in another module directory.
(
  cd "$STAGING_DIR"
  zip -qr "$OUTPUT_FILE" .
)

ZIP_CONTENTS="$(unzip -Z1 "$OUTPUT_FILE")"
for required_file in module.json scripts/main.js scripts/tweaks/hideout-dice.mjs; do
  if ! grep -Fxq "$required_file" <<<"$ZIP_CONTENTS"; then
    echo "Package archive is missing root entry: $required_file" >&2
    exit 1
  fi
done

if grep -Eq '^paranormal-tweaks/' <<<"$ZIP_CONTENTS"; then
  echo "Package archive has an unexpected outer paranormal-tweaks/ directory." >&2
  exit 1
fi

echo "Foundry package created and validated: $OUTPUT_FILE"
