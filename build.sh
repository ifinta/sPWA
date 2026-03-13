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
APP_NAME="sPWA"
SW_FILE="sw.js"

DEPLOY="deploy"
OUT="dist"
BUILD_TS="$(date +%Y%m%d-%H%M)"
GIT_HASH="$(git rev-parse --short=8 HEAD)"
VERSION="${APP_NAME}-${BUILD_TS}-${GIT_HASH}"

echo "VERSION → ${VERSION}"
$DRY && exit 0

# ── 2. Stamp VERSION into the service worker ──────────────────
sed -i "s|.*var APP_VERSION =.*|var APP_VERSION = '${VERSION}';|" sw.js
echo "Stamped sw.js"

# ── 2. Stamp VERSION into a visible place in your source ──────────────────
sed -i "s|.*<div>Version:.*|<div>Version: '${VERSION}'</div>|" index.html
echo "Stamped index.html"

# ── 3. Build ──────────────────────────────────────────────────────────────────
rm -rf "${OUT}"
mkdir -p "${OUT}"
echo "Running: ... implement the build process here ..."
cp index.html "${OUT}/"

# ── 4. Copy static assets into build output ───────────────────────────────────
echo "Copying static assets → ${OUT}/"
cp icon-192.png icon-512.png favicon.ico manifest.json sw.js "${OUT}/"

echo ""
echo "✓ Build complete — VERSION: ${VERSION}"
echo "  Output: ${OUT}/"

# ── 5. Bundle for offline PWA ─────────────────────────────────────────────────
echo ""
echo "Bundling for offline PWA deployment…"
node bundle.js "${OUT}" "${DEPLOY}"  "${APP_NAME}"

# ── 4. Copy manifest file and icons into deployment ───────────────────────────────────
echo ""
echo "  Copying manifest file, icons → ${DEPLOY}/${APP_NAME}/"
cp icon-192.png icon-512.png favicon.ico manifest.json "${DEPLOY}/${APP_NAME}/"
