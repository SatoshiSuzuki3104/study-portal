const CACHE =
  'study-portal-v6.0-shared-ui-final-3-statistics-6-range-integrity-7-regression-8-clock-axis-5-startup-gallery-6-layout433-watercolor-logo-20261209-discovery-39-eso-gallery-planets-size-lazy-memory1-lazy-world6-axis10-etag1-restore512-backup521-restore521-mobile-layout-discovery40-audit-v91-css';
const ICON_CACHE = 'nexus-world-icons-v1';
const ENTRY = './%E6%8A%80%E8%A1%93%E8%B3%87%E6%A0%BC%20Study%20Portal%20Ver.2.6.html';
const ASSETS = [
  ENTRY,
  './cloud.js?v=6.0-compact-status-discovery-1-restore512',
  './storage.js',
  './nexus-startup-art.js?v=6-layout433',
  './nexus-discovery.js?v=40',
  './nexus-discovery-lab.mjs?v=1',
  './nexus-discovery-catalog.json?v=23',
  './paper.js',
  './portal4.js?v=6.0-shared-ui-final',
  './text417.js',
  './diary418.js',
  './world-loader.js?v=8',
  './world500-catalog.js',
  './world500.js?v=6.0-regression-8-clock-axis-10-mobile-layout-audit',
  './world-encyclopedia.js',
  './memory-loader.js?v=1',
  './memory.js',
  './direct414.js',
  './register414.html',
  './practice-data.js',
  './portal4.css?v=6.0-shared-ui-final-v91',
  './manifest.webmanifest?v=6.0-watercolor-20261209',
  './icon-192.png?v=20261209-watercolor',
  './icon-512.png?v=20261209-watercolor',
];
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(
        ASSETS.map((x) => new Request(new URL(x, self.registration.scope), { cache: 'reload' })),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const current = await caches.open(CACHE);
      const iconCache = await openAppCache(ICON_CACHE);
      for (const k of (await caches.keys()).reverse())
        if (k.startsWith('study-portal-') && k !== CACHE) {
          try {
            const old = await caches.open(k);
            for (const req of await old.keys()) {
              if (isWorldIcon(new URL(req.url))) {
                if (!iconCache) throw new Error('Icon cache unavailable');
                if (!(await iconCache.match(req))) {
                  const response = await old.match(req);
                  if (isPngResponse(response)) await iconCache.put(req, response);
                }
                continue;
              }
              if (
                new URL(req.url).pathname.startsWith(
                  new URL('./assets/world-encyclopedia/', self.registration.scope).pathname,
                ) &&
                !(await current.match(req))
              ) {
                const response = await old.match(req);
                if (response?.ok) await current.put(req, response);
              }
            }
            await caches.delete(k);
          } catch (_) {
            // Keep the old cache if migration fails (for example, storage quota).
            // A later worker activation can retry without losing offline resources.
          }
        }
      await self.clients.claim();
    })(),
  ),
);
// A disabled or full Cache Storage must not prevent normal online navigation.
async function openAppCache(name = CACHE) {
  try {
    return await caches.open(name);
  } catch (_) {
    return null;
  }
}

async function matchSafely(cache, request, options) {
  try {
    return await cache?.match(request, options);
  } catch (_) {
    return undefined;
  }
}

function isWorldIcon(url) {
  const root = new URL('./assets/world-icons/', self.registration.scope);
  return url.origin === root.origin && url.pathname.startsWith(root.pathname);
}

function isPngResponse(response) {
  return response?.ok && /^image\/png(?:\s*;|$)/i.test(response.headers.get('content-type') || '');
}

// Only generic encyclopedia resources may use a retained migration cache.
// Never load old application scripts or unverified individual articles here.
async function retainedEncyclopediaMatch(request) {
  try {
    for (const name of (await caches.keys()).reverse()) {
      if (!name.startsWith('study-portal-') || name === CACHE) continue;
      const response = await matchSafely(await caches.open(name), request);
      if (response?.ok) return response;
    }
  } catch (_) {}
  return undefined;
}

// Only the six measured public static assets may use an exact-URL validator.
const REVALIDATABLE = new Set([
  './world500-catalog.js',
  './world500.js',
  './world-encyclopedia.js',
  './memory.js',
  './nexus-discovery-lab.mjs',
  './nexus-discovery-catalog.json',
]);

function assetValidator(request, saved, appAsset) {
  if (
    !appAsset ||
    !REVALIDATABLE.has(appAsset.split('?')[0]) ||
    saved?.status !== 200 ||
    saved.redirected ||
    saved.url !== request.url ||
    !request.headers ||
    request.mode === 'navigate' ||
    request.cache === 'reload' ||
    request.cache === 'no-store' ||
    [...request.headers.keys()].some(
      (name) => name.startsWith('if-') || name === 'range' || name === 'authorization',
    )
  )
    return null;
  const vary = saved.headers.get('vary');
  if (vary && vary.trim().toLowerCase() !== 'accept-encoding') return null;
  const etag = saved.headers.get('etag');
  return etag && /^(?:W\/)?"[^"]*"$/.test(etag) ? etag : null;
}

function compatibleNotModified(response, saved, etag) {
  if (response.status !== 304 || response.redirected) return false;
  const returned = response.headers.get('etag');
  if (returned && returned !== etag) return false;
  // If response metadata changed, obtain a full response instead of using old headers.
  return [
    'content-type',
    'content-security-policy',
    'cross-origin-resource-policy',
    'x-content-type-options',
    'vary',
  ].every(
    (name) => !response.headers.has(name) || response.headers.get(name) === saved.headers.get(name),
  );
}

self.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    u.origin !== self.location.origin ||
    !u.pathname.startsWith(new URL(self.registration.scope).pathname)
  )
    return;
  const root = new URL(self.registration.scope),
    appAsset = ASSETS.find((a) => new URL(a, root).pathname === u.pathname),
    isApp = Boolean(appAsset);
  const isLegacyEntry =
    event.request.mode === 'navigate' &&
    (u.pathname === root.pathname || u.pathname === new URL('./index.html', root).pathname);
  if (isLegacyEntry) {
    event.respondWith(Promise.resolve(Response.redirect(new URL(ENTRY, root).href, 302)));
    return;
  }
  const isEncy = u.pathname.startsWith(new URL('./assets/world-encyclopedia/', root).pathname);
  const isIcon = isWorldIcon(u);
  if (!isApp && !isEncy && !isIcon) return;
  /* Individual JSON is cached only after schema/revision validation by the encyclopedia loader. */ if (
    isEncy &&
    ['items/', 'status/'].some((part) =>
      u.pathname.startsWith(new URL('./assets/world-encyclopedia/' + part, root).pathname),
    )
  )
    return;
  event.respondWith(
    (async () => {
      // App files are static: store at the declared precache URL, not arbitrary query variants.
      // Encyclopedia and world icon requests keep their exact URL/revision identity.
      const cacheKey = isApp ? new URL(appAsset, root).href : event.request;
      const c = await openAppCache(isIcon ? ICON_CACHE : CACHE),
        controller = new AbortController(),
        timeout = setTimeout(() => controller.abort(), 4500);
      let network;
      try {
        const cached = isApp ? await matchSafely(c, cacheKey) : undefined;
        const validator = assetValidator(event.request, cached, appAsset);
        if (validator) {
          const headers = new Headers(event.request.headers);
          headers.set('If-None-Match', validator);
          network = await fetch(event.request, {
            headers,
            mode: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          });
          if (compatibleNotModified(network, cached, validator)) return cached;
        }
        if (!validator || network.status === 304)
          network = await fetch(event.request, { cache: 'no-cache', signal: controller.signal });
        if (network.ok && (!isIcon || isPngResponse(network))) {
          try {
            await c?.put(cacheKey, network.clone());
          } catch (_) {}
          return network;
        }
      } catch (_) {
      } finally {
        clearTimeout(timeout);
      }
      if (isIcon && network?.status === 404) {
        try {
          await c?.delete(event.request);
        } catch (_) {}
        return network;
      }
      const saved = await matchSafely(c, cacheKey);
      if (saved?.ok && (!isIcon || isPngResponse(saved))) return saved;
      if (isIcon && network?.ok) return new Response(null, { status: 502 });
      if (isEncy) {
        const retained = await retainedEncyclopediaMatch(event.request);
        if (retained) return retained;
      }
      if (event.request.mode === 'navigate') {
        const fallback = await matchSafely(c, new URL(ENTRY, root));
        if (fallback?.ok) return fallback;
        return new Response(
          '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Study Portal 復旧</title><body><h1>Portalを読み込めませんでした</h1><p>通信を確認し、再読み込みしてください。保存データは削除していません。</p><button onclick="location.reload()">再読み込み</button></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        );
      }
      return network || Response.error();
    })(),
  );
});
