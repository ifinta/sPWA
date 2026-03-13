#!/usr/bin/env bash
# build.sh — build profil and prepare output for deployment
#
# What it does:
#   1. Stamps a fresh CACHE_NAME (date+time) into sw.js
#   2. here coming the build process, if this App needs such step (no a pure, static, small HTML5...)
#   3. Copies static assets into the build output
#
# Usage:
#   ./build.sh          — full build
#   ./build.sh --dry    — print the new CACHE_NAME without building

set -euo pipefail

DRY=false
[[ "${1:-}" == "--dry" ]] && DRY=true

# ── 1. Generate CACHE_NAME ────────────────────────────────────────────────────
BUILD_TS="$(date +%Y%m%d.%H%M)"
GIT_HASH="$(git rev-parse --short=8 HEAD)"
CACHE_NAME="sPWA-${BUILD_TS}-${GIT_HASH}"
SW_FILE="sw.js"

echo "CACHE_NAME → ${CACHE_NAME}"
$DRY && exit 0

# ── 2. Stamp CACHE_NAME into sw.js ───────────────────────────────────────────
sed -i "s|^const CACHE_NAME = '.*';|const CACHE_NAME = '${CACHE_NAME}';|" "${SW_FILE}"
echo "Stamped ${SW_FILE}"

# ── 2. Stamp CACHE_NAME into a visible place in your source ──────────────────
sed -i "s|.*<div>Version:</div>.*|<div>Version: '${CACHE_NAME}'</div>|" index.html
echo "Stamped index.html"

# ── 3. Build ──────────────────────────────────────────────────────────────────
echo "Running: ... implement the build process here ..."
# for a static, simple, small HTML5 app you needs nothing here

# ── 4. Copy static assets into build output ───────────────────────────────────
OUT="dist"
echo "Copying static assets → ${OUT}/"
mkdir -p "${OUT}"
cp icon-192.png icon-512.png favicon.ico manifest.json sw.js "${OUT}/"

echo ""
echo "✓ Build complete — CACHE_NAME: ${CACHE_NAME}"
echo "  Output: ${OUT}/"

# ── 5. Bundle for offline PWA ─────────────────────────────────────────────────
echo ""
echo "Bundling for offline PWA deployment…"
node bundle.js -j -dioxus "${OUT}" deploy sPWA
