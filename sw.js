// Cache version — build.sh replaces it with real values, not to forget, update the build.sh for this format
const CACHE_NAME = 'sPWA-20260312.1902-0ceb4586';

function _ts() {
    const d = new Date();
    return d.toLocaleTimeString('en-GB', { hour12: false }) + '.' +
    String(d.getMilliseconds()).padStart(3, '0');
}

const LOG = (...args) => {
    const text = args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ');
    const entry = _ts() + ' ' + CACHE_NAME + ' [SW] ' + text;
    console.log(`[SW ${CACHE_NAME}]`, ...args);
};

const ERR = (...args) => {
    const text = args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ');
    const entry = _ts() + ' ' + CACHE_NAME + ' [SW ERR] ' + text;
    console.error(`[SW ${CACHE_NAME}]`, ...args);
};

LOG('Script evaluated');

// We don't use a pre-cache list because Dioxus generates hashed filenames
// (e.g. <project>-dxhABC123.js) that change with every build.
// Instead we cache at runtime: files are cached on first load.

self.addEventListener('install', event => {
    LOG('Install event — calling skipWaiting()');
    // Activate immediately, don't wait for the old SW to stop
    self.skipWaiting();
});

// not to forget, we don't using the cache - maybe it is not more a need, or can be much simple (sw.js and index.html not in the cache!!! and we have only this files and icons - but icons needed in raw form only temporary - with network on)
self.addEventListener('activate', event => {
    LOG('Activate event — cleaning old caches');
    // 1. Claim clients IMMEDIATELY
    event.waitUntil(self.clients.claim());

    // 2. Then proceed with cleanup and notifications
    // Delete old cache versions
    event.waitUntil(
        caches.keys().then(keys => {
            const old = keys.filter(k => k !== CACHE_NAME);
            LOG('Existing caches:', keys, '| Deleting:', old);
            // Track whether this is a genuine update (old caches exist)
            const isUpdate = old.length > 0;
            return Promise.all(old.map(k => caches.delete(k))).then(() => isUpdate);
        }).then(isUpdate => {
            LOG('Old caches deleted, calling clients.claim()');
            return self.clients.claim().then(() => isUpdate);
        }).then(isUpdate => {
            // Only notify clients to reload when we actually replaced an older version.
            // On iOS the SW can be terminated and re-activated by the OS —
            // that is NOT an update and must not trigger a reload loop.
            if (isUpdate) {
                return self.clients.matchAll({ type: 'window' }).then(clients => {
                    clients.forEach(c => c.postMessage({ type: '__sPWA_SW_UPDATED' }));
                    LOG('Update detected — notified', clients.length, 'client(s) to reload');
                });
            } else {
                LOG('No old caches found — not an update, skipping reload notification');
            }
        })
    );
});

self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    LOG('fetch event:', url.pathname);
    // Navigation requests (HTML pages) → network-first
    // This way index.html always refreshes when there is a network connection
    if (event.request.mode === 'navigate') {
        LOG('NAVIGATE fetch:', url.pathname);
        event.respondWith(
            fetch(event.request)
            .then(response => {
                LOG('NAVIGATE network response:', response.status, url.pathname);
                if (response.status === 200) {
                    const url = new URL(event.request.url);
                    // Only cache http/https to avoid extension errors
                    if (url.protocol.startsWith('http')) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
                        LOG('NAVIGATE cached fresh copy:', url.pathname);
                    }
                }
                return response;
            })
            .catch(err => {
                ERR('NAVIGATE network failed:', err.message || err, url.pathname);
                return caches.match(event.request)
                .then(cached => {
                    if (cached) {
                        LOG('NAVIGATE serving from cache:', url.pathname);
                        return cached;
                    }
                    LOG('NAVIGATE fallback to index.html');
                    return caches.match('index.html');
                });
            })
        );
        return;
    }

    // Hashed assets (.js, .wasm) → cache-first - not to forget, sw.js can restarted also by browser (yes, the SAME file, I seen in test) and with this bundler no a need for network and cache.... if index.html changes, it is a must to reload...
    // Their content never changes (guaranteed by the hash), so
    // it's enough to download once and always serve from cache afterwards.
    // IMPORTANT: exclude sw.js itself — the browser must always fetch it
    // fresh so it can detect updates and trigger the install event.
    const isCacheableAsset =
    /\.(js|wasm|css|png|jpg|svg|ico|woff2?)$/.test(url.pathname) &&
    !url.pathname.endsWith('/sw.js');

    if (isCacheableAsset) {
        LOG('cacheable asset:', url.pathname);
        event.respondWith(
            caches.match(event.request).then(cached => {
                if (cached) return cached;

                LOG('cacheable asset - not in cache, trying network:', url.pathname);
                // Not in cache, try network
                return fetch(event.request).then(response => {
                    if (response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
                    }
                    return response;
                }).catch(err => {
                    LOG('cacheable asset - network fails:', url.pathname);
                    // If network fails, try ANY cache version before giving up
                    return caches.match(event.request);
                });
            })
        );
        return;
    }

    // Everything else (API calls, manifest.json, etc.) → network-only, fallback to cache
    LOG('OTHER fetch:', url.pathname);
    event.respondWith(
        fetch(event.request)
        .then(response => {
            LOG('OTHER network response:', response.status, url.pathname);
            if (response.status === 200) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
            }
            return response;
        })
        .catch(err => {
            ERR('OTHER fetch failed, trying cache:', err.message || err, url.pathname);
            return caches.match(event.request);
        })
    );
});
