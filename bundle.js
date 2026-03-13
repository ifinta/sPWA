#!/usr/bin/env node
/**
 * bundle_sw.js — Bundle all build assets into index.html with a fixed service-worker deployment.
 *
 * Usage:  node bundle_sw.js <source-folder> <deploy-folder> <base-path>
 *
 * Arguments:
 *   source-folder  Build output (e.g. dist/app/)
 *   deploy-folder  Root of deploy tree (e.g. deploy/)
 *   base-path      The sub-path the app is served under, e.g. "app" in i.e. http://<user>.github.io/app/
 *
 * Examples:
 *   node bundle_sw.js dist/app deploy app                    →  json + Dioxus SPA
 */

const fs   = require('fs');
const path = require('path');
const zlib = require('zlib');

// ── CLI args ─────────────────────────────────────────────────────────────────
const srcFolder    = process.argv[2];
const deployFolder = process.argv[3];
const basePath     = (process.argv[4] || '').replace(/^\/|\/$/g, '');
const basePrefix   = basePath ? '/' + basePath + '/' : '/';

if (!srcFolder || !deployFolder) {
    console.error('Usage: node bundle_sw.js <source-folder> <deploy-folder> [base-path]');
    process.exit(1);
}

if (!fs.existsSync(srcFolder)) {
    console.error(`Error: source folder not found: ${srcFolder}`);
    process.exit(1);
}

// ── Mime type map ────────────────────────────────────────────────────────────
const MIME_BY_EXT = {
    '.html':        'text/html',
    '.css':         'text/css',
    '.js':          'application/javascript',
    '.json':        'application/json',
    '.map':         'application/json',
    '.webmanifest': 'application/manifest+json',
    '.png':         'image/png',
    '.ico':         'image/x-icon',
    '.svg':         'image/svg+xml',
    '.wasm':        'application/wasm',
    '.woff':        'font/woff',
    '.woff2':       'font/woff2',
};

// ── Collect files recursively ────────────────────────────────────────────────
function walkDir(dir, base) {
    let results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel  = path.join(base, entry.name);
        if (entry.isDirectory()) {
            results = results.concat(walkDir(full, rel));
        } else if (entry.isFile()) {
            results.push(rel);
        }
    }
    return results;
}

// Only skip sw.js — index.html IS embedded so the SW can serve it
const SKIP = new Set(['sw.js']);
const allFiles = walkDir(srcFolder, '')
    .filter(f => !SKIP.has(f));

// ── Build the compressed ASSETS and MIME objects ─────────────────────────────
const compactAssets = {};
const mimeTypes = {};
let totalRaw = 0;
let totalCompact = 0;

for (const relPath of allFiles) {
    const absPath  = path.join(srcFolder, relPath);
    const buf      = fs.readFileSync(absPath);
    const ext      = path.extname(relPath).toLowerCase();
    const mime     = MIME_BY_EXT[ext] || 'application/octet-stream';
    const key      = relPath.split(path.sep).join('/');

    mimeTypes[key] = mime;
    totalRaw      += buf.length;

    const gzBuf = zlib.gzipSync(buf, { level: 9 });
    compactAssets[key] = gzBuf.toString('base64');
    totalCompact += gzBuf.length;
}

// ── Read PWA metadata from source manifest ───────────────────────────────────
let pwaName       = 'App';
let pwaShortName  = 'App';
let pwaThemeColor = '#f5f5f5';
let pwaManifestFile = null;
let pwaIconFile   = 'icon.png';
let pwaFaviconFile = 'favicon.ico';
let pwaIconFiles  = [];
let pwaIconData   = {};

for (const mf of ['manifest.json', 'site.webmanifest']) {
    const mfPath = path.join(srcFolder, mf);
    if (fs.existsSync(mfPath)) {
        try {
            const manifest = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
            pwaName      = manifest.name || pwaName;
            pwaShortName = manifest.short_name || pwaShortName;
            pwaThemeColor = manifest.theme_color || pwaThemeColor;
            pwaManifestFile = mf;
            if (manifest.icons && manifest.icons.length > 0) {
                pwaIconFiles = manifest.icons.map(ic => ic.src.replace(/^\//, ''));
                const icon = manifest.icons.find(ic => ic.sizes === '192x192')
                          || manifest.icons[0];
                pwaIconFile = icon.src.replace(/^\//, '');
                for (const ic of manifest.icons) {
                    const icFile = ic.src.replace(/^\//, '');
                    const icPath = path.join(srcFolder, icFile);
                    if (fs.existsSync(icPath)) {
                        const icBuf = fs.readFileSync(icPath);
                        const icMime = ic.type || MIME_BY_EXT[path.extname(icFile).toLowerCase()] || 'image/png';
                        pwaIconData[icFile] = `data:${icMime};base64,${icBuf.toString('base64')}`;
                    }
                }
            }
        } catch (e) { /* ignore parse errors */ }
        break;
    }
}

// ── Build PWA <head> tags (embedded data URIs) ───────────────────────────────
function buildPwaHeadTags(prefix) {
    if (!pwaManifestFile) return '';

    const mfPath = path.join(srcFolder, pwaManifestFile);
    const manifest = JSON.parse(fs.readFileSync(mfPath, 'utf8'));

    // Force absolute paths based on the deployment prefix
    manifest.start_url = prefix;
    manifest.scope = prefix;
    manifest.id = prefix;

    if (manifest.icons) {
        manifest.icons = manifest.icons.map(ic => {
            const icFile = ic.src.replace(/^\//, '');
            if (pwaIconData[icFile]) {
                return { ...ic, src: pwaIconData[icFile] };
            }
            return ic;
        });
    }
    const manifestJson = JSON.stringify(manifest);
    const touchIconDataUri = pwaIconData[pwaIconFile] || `${prefix}${pwaIconFile}`;
    const faviconPath = path.join(srcFolder, pwaFaviconFile);
    let faviconDataUri = `${prefix}${pwaFaviconFile}`;
    if (fs.existsSync(faviconPath)) {
        const favBuf = fs.readFileSync(faviconPath);
        faviconDataUri = `data:image/x-icon;base64,${favBuf.toString('base64')}`;
    }

    return `
<link rel="manifest" id="__pwa_manifest">
<link rel="apple-touch-icon" href="${touchIconDataUri}">
<link rel="icon" type="image/x-icon" href="${faviconDataUri}">
<script>
(function(){
  var m = ${JSON.stringify(manifestJson)};
  var b = new Blob([m], {type: 'application/manifest+json'});
  document.getElementById('__pwa_manifest').href = URL.createObjectURL(b);
})();
</script>`;
}

// ── Marker used for JSON extraction ──────────────────────────────────────────
const MARKER = '__EMBEDDED_ASSETS_START__';

// ── Wrapper HTML for app index.html (carries all assets, not displayed) ──────
function generateAppIndexHtml(dataSection) {
    return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>App Assets</title></head>
<body>
${dataSection}
</body></html>`;
}

// ── Bootloader HTML (carries the compressed app index.html) ──────────────────
function generateBootloader(prefix, dataSection) {
    const pwaTags = buildPwaHeadTags(prefix);
    return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Loading…</title>
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="theme-color" content="${pwaThemeColor}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="${pwaShortName}">${pwaTags}
<style>body{display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-family:sans-serif;background:${pwaThemeColor};color:#333}
.spinner{width:40px;height:40px;border:4px solid #ddd;border-top-color:#00acc1;border-radius:50%;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}</style></head>
<body><div style="text-align:center"><div class="spinner" style="margin:0 auto 16px"></div><p>Loading app…</p></div>
${dataSection}
<script>
if ('serviceWorker' in navigator) {
  if (window.location.pathname.slice(-1) !== '/') {
    window.location.replace(window.location.pathname + '/' + window.location.search + window.location.hash);
  } else if (navigator.serviceWorker.controller) {
    window.location.reload();
  } else {
    var reloading = false;
    function doReload() {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    }
    navigator.serviceWorker.addEventListener('controllerchange', doReload);
    setInterval(function() {
      if (navigator.serviceWorker.controller) doReload();
    }, 100);
    navigator.serviceWorker.register('${prefix}sw.js', { scope: '${prefix}', updateViaCache: 'none' });
  }
} else {
  document.body.innerHTML = '<p>Service Workers are not supported in this browser.</p>';
}
</script></body></html>`;
}

// ── Output ───────────────────────────────────────────────────────────────────
const outFolder = basePath ? path.join(deployFolder, basePath) : deployFolder;
fs.mkdirSync(outFolder, { recursive: true });

// Level 2: app index.html contains ALL assets
const allAssetsJson = JSON.stringify({ assets: compactAssets, mime: mimeTypes });
const appDataSection = `<script type="application/json" id="${MARKER}">\n${allAssetsJson}\n</script>`;
const appIndexHtml = generateAppIndexHtml(appDataSection);

// Level 1: bootloader contains ONE file — the app index.html (gzip+base64)
const appGz = zlib.gzipSync(Buffer.from(appIndexHtml, 'utf8'), { level: 9 });
const bootPayload = JSON.stringify({
    assets: { 'index.html': appGz.toString('base64') },
    mime:   { 'index.html': 'text/html' }
});
const bootDataSection = `<script type="application/json" id="${MARKER}">\n${bootPayload}\n</script>`;
const outputHtml = generateBootloader(basePrefix, bootDataSection);

// Copy the fixed sw.js from the source folder
const swSrc = path.join(srcFolder, 'sw.js');
if (!fs.existsSync(swSrc)) {
    console.error(`Error: sw.js not found in ${srcFolder}`);
    process.exit(1);
}
fs.copyFileSync(swSrc, path.join(outFolder, 'sw.js'));
fs.writeFileSync(path.join(outFolder, 'index.html'), outputHtml, 'utf8');

// ── Summary ──────────────────────────────────────────────────────────────────
const swSize   = fs.statSync(path.join(outFolder, 'sw.js')).size;
const htmlSize = Buffer.byteLength(outputHtml, 'utf8');
console.log(`Bundled ${allFiles.length} files — json-in-html + dioxus SPA mode`);
console.log(`  PWA: ${pwaShortName} (${pwaName}), theme: ${pwaThemeColor}`);
console.log(`  Base path: ${basePath ? '/' + basePath + '/' : '/ (root)'}`);
console.log(`  Raw assets: ${(totalRaw / 1024).toFixed(1)} KB`);
console.log(`  Output sw.js: ${(swSize / 1024).toFixed(1)} KB (copied)`);
console.log(`  Output index.html: ${(htmlSize / 1024).toFixed(1)} KB`);
console.log(`  Compressed assets: ${(totalCompact / 1024).toFixed(1)} KB (${(100 * totalCompact / totalRaw).toFixed(0)}% of raw)`);
console.log(`  Deploy folder: ${outFolder}/`);
if (pwaManifestFile) {
    console.log(`  PWA assets embedded: manifest + ${pwaIconFiles.length} icon(s) + favicon`);
}
console.log('');
for (const relPath of allFiles) {
    const size = fs.statSync(path.join(srcFolder, relPath)).size;
    const mime = mimeTypes[relPath.split(path.sep).join('/')];
    console.log(`  ${relPath} (${(size / 1024).toFixed(1)} KB) → ${mime}`);
}
