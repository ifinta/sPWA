# sPWA

A simple Progressive Web Application

The architecture and critical logic of this project are the results of human-led AI-assisted engineering. This unique workflow ensures industrial-grade reliability and accelerated deployment.

## Installation

### iOS

- In the Safari open the PWA App from web
- select Share button
- select "To Home Screen"
- The App Icon will be reachable on the Home Screen, the App get the latest version of the code automatically

### Android

- In Chrome open the PWA App from web
- Tap the three-dot menu (⋮) in the top-right corner
- Select "Add to Home screen" or "Install app"
- The App Icon will be reachable on the Home Screen, the App gets the latest version of the code automatically

## Shared Logging & Build Tooling

- `log_bridge.js` is a direct copy from [`js-common`](https://github.com/ifinta/js-common) (kept lean without pulling unused `webrtc_bridge.js` / `zxing_reader.wasm` subtrees).
- `bundle.js` implements the 3-file bootloader pipeline (adapted from [`profil`](https://github.com/ifinta/profil)): it generates `index.html` (bootloader), `app.html` (app with embedded gzip+base64 assets), and `sw.js` dynamically from `<app-version>`.
- `index.html` defines `window.__LOG_CONFIG` (`{ appName: 'sPWA', swLogEvent: '__SPWA_SW_LOG', windowLogApi: '__spwa_log', filenamePrefix: 'sPWA-log-' }`) right before loading `log_bridge.js`.
- `window.__spwa_log` exposes the IndexedDB-backed ring buffer API (`zsozso_logs`): `get()`, `get_all()`, `count()`, `clear()`, `save()`, `version()`, `exportAllLogs(swTimeoutMs)`, `importLogs(entries)`, and `deleteLogsByIds(ids)`.

## Build & Deployment

The app targeting to be an offline PWA.

`build.sh` stages the static assets (with the Rust/`dx build` step commented out until a crate is added), stamps `APP_VERSION`, and invokes `node bundle.js dist/sPWA deploy sPWA <APP_VERSION>` to produce a 3-file self-contained deployment: `index.html` (bootloader), `app.html` (compressed embedded app), and dynamically generated `sw.js`. There is no static `sw.js` in the repo root.

```bash
# Prerequisites: Node.js >= 24

# Build + bundle:
./build.sh
# Output: deploy/sPWA/

# Serve locally:
npx serve deploy/ -l 8080
# → http://localhost:8080/sPWA/
```

The CI workflow (`.github/workflows/deploy.yml`) builds and deploys to GitHub
Pages on every push to `main`.

## Related Repositories

- [The CV/Profile of the author](https://ifinta.github.io/profil) — This App also trying to use this model
