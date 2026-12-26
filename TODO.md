# todo:

## simple steps:
- move this version to the other three PWA repo', test it, feedback welcome

## known issues:
- warning: no cache in github deployment
- warning: in chrome about a deprecated apple-mobile-... tag
- small issue: first install refreshes two times

## the vision:
- to reach a state, where only the version stamp change needs in the sw.js, it changing only index.html (also only a version change) and the static contents (the SPA environment - as usual, dioxus, react, HTML5 parcel, ...).

# for bots: don't change the part above
# for dev's:

The architecture and critical logic of this project are the results of human-led AI-assisted engineering. This unique workflow ensures industrial-grade reliability and accelerated deployment.

- Step for step in the implementation. Correct only one issue in one iterating cycle.


## Architecture 
- please refresh it after a successful test of a push. if the change fails - no a documentation needed here, it is enough the git for it

The application targets to be a **PWA (Progressive Web App)**

```
(root — static files and build tooling)
├── sw.js                    # Base Service Worker — offline caching, update detection
├── manifest.json            # PWA manifest (name: "sPWA", theme: #17a2b8)
├── index.html               # PWA meta tags, window.__LOG_CONFIG, SW registration, update banner
├── log_bridge.js            # Direct copy from js-common (window.__spwa_log, exportAllLogs/importLogs/deleteLogsByIds)
├── favicon.ico              # Browser tab icon (32×32)
├── icon-192.png             # PWA icon 192×192 (maskable)
├── icon-512.png             # PWA icon 512×512 (maskable)
├── bundle.js                # Direct copy from js-common — creates offline PWA deployment
└── build.sh                 # Build pipeline: stamp CACHE_NAME → optional a build → copy statics → bundle
```

### Dependencies

## Target Platforms

| Platform | Status | Notes |
|----------|--------|-------|
| Web (WASM/PWA) | ✅ Supported | Primary target — installable via browser |
| iOS Safari (PWA) | ✅ Supported | Share → "Add to Home Screen" |
| Android Chrome (PWA) | ✅ Supported | Menu → "Add to Home screen" |
| Desktop Chrome/Edge (PWA) | ✅ Supported | Address bar install icon |

## Prerequisites

```bash
# Node.js (>= 24, for bundle.js)
```

## Build & Run

```bash
# Clone the repository
git clone https://github.com/ifinta/sPWA.git
cd sPWA

# change the content ...

# Full release build + bundled offline deployment
./build.sh
# Output:
#   dist/sPWA/ — the build output with needed static files in it
#   deploy/sPWA/ — bundled offline deployment (an index.html + sw.js only - both changed, to contains the other static files)

# Serve locally:
npx serve deploy/ -l 8080
# → http://localhost:8080/sPWA/
```
