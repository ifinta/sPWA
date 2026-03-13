# todo:

## simple steps:
- test, debug, develop = iterate ... up to the vision

## the vision:
- to reach a state, where no more code change in the sw.js needs, it changing only VERSION in index.html, because a needed change in the content and
the changes happens only in index.html (and in the static files).

# for bots: don't change the part above
# for dev's:
- Step for step in the implementation. Correct only one issue in one iterating cycle.

## Architecture 
- please refresh it after a successful test of a push. if the change fails - no a documentation needed here, it is enough the git for it

The application targets to be a **PWA (Progressive Web App) only**

```
(root — static files and build tooling)
├── sw.js                    # Base Service Worker — offline caching, update detection
├── manifest.json            # PWA manifest (name: "Istvan Finta - Profil", theme: #17a2b8)
├── index.html               # PWA meta tags, SW registration, update banner
├── favicon.ico              # Browser tab icon (32×32)
├── icon-192.png             # PWA icon 192×192 (maskable)
├── icon-512.png             # PWA icon 512×512 (maskable)
├── bundle_sw.js             # Node.js bundling script — creates offline PWA deployment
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
cd profil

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
