#!/usr/bin/env bash
# build.sh — build the app and create deployment bundle
#
# Pipeline:
#   1. Stage output into dist/ (preserves manually-added files like gun.js)
#   2. Stamp a fresh APP_VERSION into dist/<app>/sw.js and dist/<app>/index.html
#   3. Run bundle.js to create the deployment in deploy/<prefix>/
#
# Usage:
#   ./build.sh          — build + bundle for live server
#   ./build.sh -ghpages — build + bundle for GitHub Pages
#   ./build.sh --dry    — print the new APP_VERSION without building
APP_NAME="sPWA"
PREFIX="sPWA"

set -euo pipefail

DRY=false
GHPAGES=false
for arg in "$@"; do
  case "$arg" in
    --dry) DRY=true ;;
    -ghpages) GHPAGES=true ;;
  esac
done

# ── 1. Generate CACHE_NAME ────────────────────────────────────────────────────
BUILD_TS="$(date +%Y%m%d-%H%M)"
GIT_HASH="$(git rev-parse --short=8 HEAD)"

if $GHPAGES; then
  APP_VERSION="${APP_NAME}-gh-${BUILD_TS}-${GIT_HASH}"
else
  APP_VERSION="${APP_NAME}-app-${BUILD_TS}-${GIT_HASH}"
fi

echo "APP_VERSION → ${APP_VERSION}"
$DRY && exit 0

# ── 2. Stage to dist ───────────────────────────────────────────────────
DIST_DIR="dist/${PREFIX}"

echo "Staging static assets → ${DIST_DIR}/"
rm -rf "${DIST_DIR}"
mkdir -p "${DIST_DIR}"

# Copy root static assets into dist (no Rust build step — sPWA is pure HTML+JS)
cp index.html sw.js manifest.json log_bridge.js \
   favicon.ico icon-192.png icon-512.png \
   "${DIST_DIR}/"

# ── 4. Stamp CACHE_NAME ──────────────────────────────────────────────────────
sed -i "s|.*var APP_VERSION =.*|var APP_VERSION = '${APP_VERSION}';|" "${DIST_DIR}/sw.js"
echo "Stamped ${DIST_DIR}/sw.js"

sed -i "s|<div>Version:.*|<div>Version: '${APP_VERSION}'</div>|" "${DIST_DIR}/index.html"
sed -i "s|window.__APP_VERSION = '[^']*'|window.__APP_VERSION = '${APP_VERSION}'|" "${DIST_DIR}/index.html"
echo "Stamped ${DIST_DIR}/index.html"

# ── 4. Bundle for deployment ─────────────────────────────────────────────────
echo "Running: node bundle.js ${DIST_DIR} deploy ${PREFIX}"
node bundle.js "${DIST_DIR}" deploy "${PREFIX}"

echo ""
echo "Copying icons and manifest file to deploy folder"
cp manifest.json favicon.ico icon-192.png "deploy/${PREFIX}/"

echo ""
echo "✓ Build complete — APP_VERSION: ${APP_VERSION}"
echo "  Deploy from: deploy/${PREFIX}/"
echo "  Test:        npx serve deploy/ -l 8080  →  http://localhost:8080/${PREFIX}/"
