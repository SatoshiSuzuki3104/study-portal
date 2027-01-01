const CACHE =
  'study-portal-v6.0-shared-ui-final-3-statistics-6-range-integrity-7-regression-8-clock-axis-5-startup-gallery-14-scenes105-observers-home-labo1-watercolor-logo-20261209-discovery-39-eso-gallery-planets-size-lazy-memory1-lazy-world6-axis10-etag1-restore512-backup521-restore521-mobile-layout-discovery40-audit-v91-css-air-intervals-discovery-history-utc-chart-datum-gaps-photos228-card-backup521-review-first95-study-protection-discovery-preservation-audit-collapse-finite-event-ledger-chart-details-attempt-backup-egress485-analytics-layers-observation-cards-backdrop566-observation-quality-intelligence-home-storage-startup-weather1-news-fields-nature517-home-weather-research-legacy-snapshot-origin2-direct511-dialogue545-exp615-discovery-dialogue-panel-discovery-owner-ai-origin3-home-conversation-navigation-scroll-scheduled-digest-observation-list-science-evidence-home-central1-area-all1-previous-edition-home-portraits1-welcome1-home-todo1-news-filters1-news-previews1-knowledge-discovery1-home-redesign1-gallery-focus1-chart-preview1-atlas693-coverage1-forecast-history1-precision529-wx-area1-atlas2-atlas3-atlas4-public-run-errors-exp-news-archive1-photo-filter1-paper-discovery1-paper-keywords1-paper-quality1-final03-cosmos-final04-photos3-media2-obs5-photos9-roadmap1-grove-mvp1-facilities28-journal-grove-world1-explore1-aquatic1-grove-backup859-paper860-grove-sync859-home840-cuisine818-kitchen1-landmarks30-preserve3-painted30-farm-sky-motion-horizon-abyss-backup859-integrity2-hidden-birds2-kitchen-series2-materials196-recipe-art1-depth-pedometer840-phone-today';
const ICON_CACHE = 'nexus-world-icons-v1';
const ENTRY = './%E6%8A%80%E8%A1%93%E8%B3%87%E6%A0%BC%20Study%20Portal%20Ver.2.6.html';
const ASSETS = [
  ENTRY,
  './frontend/study/roadmap.css?v=3',
  './frontend/study/roadmap.mjs?v=4',
  './frontend/study/roadmap-core.mjs',
  './frontend/study/grove-catalog.mjs',
  './frontend/study/grove-tree-catalog.mjs',
  './frontend/study/grove-material-icons.mjs',
  './assets/grove/materials-0.webp',
  './assets/grove/materials-1.webp',
  './assets/grove/materials-2.webp',
  './assets/grove/materials-3.webp',
  './assets/grove/materials-4.webp',
  './assets/grove/materials-5.webp',
  './assets/grove/materials-6.webp',
  './frontend/study/grove-cuisine-catalog.mjs',
  './frontend/study/grove-real-recipes.mjs',
  './frontend/study/grove-kitchen-ui.mjs',
  './frontend/study/grove-kitchen-catalog.mjs',
  './frontend/study/grove-recipe-art.mjs',
  './assets/grove-kitchen/recipe_001.jpg',
  './assets/grove-kitchen/recipe_002.jpg',
  './assets/grove-kitchen/recipe_003.jpg',
  './assets/grove-kitchen/recipe_004.jpg',
  './assets/grove-kitchen/recipe_005.jpg',
  './assets/grove-kitchen/recipe_006.jpg',
  './assets/grove-kitchen/recipe_007.jpg',
  './assets/grove-kitchen/recipe_008.jpg',
  './assets/grove-kitchen/recipe_009.jpg',
  './assets/grove-kitchen/recipe_010.jpg',
  './frontend/study/grove-ecosystem.mjs',
  './frontend/study/grove-mvp.mjs',
  './frontend/study/grove-ui.mjs',
  './frontend/study/grove-scene.mjs',
  './frontend/study/grove-depth.mjs',
  './frontend/study/grove-landmarks.mjs',
  './frontend/study/grove-explore.mjs',
  './frontend/study/grove-log.mjs',
  './frontend/study/grove-backup.mjs',
  './frontend/study/grove-sync.mjs',
  './frontend/study/grove-planting.mjs',
  './frontend/study/grove-paper-art.mjs',
  './frontend/study/grove-paper-trial.mjs',
  './frontend/home/conversation.css?v=2',
  './frontend/home/pedometer.css?v=1',
  './frontend/home/pedometer.mjs?v=2',
  './frontend/home/today.mjs?v=1',
  './frontend/home/conversation.mjs?v=2',
  './frontend/home/conversations.mjs?v=2',
  './frontend/home/hidden-birds.css?v=1',
  './frontend/home/hidden-birds.mjs?v=2',
  './frontend/home/hidden-bird-art.mjs?v=1',
  './cloud.js?v=6.0-compact-status-discovery-1-restore512-card-backup521-study-protection-attempt-backup-egress485-origin3-dialogue545-owner-release-config1-paper-notes1-birds2',
  './storage.js',
  './nexus-startup-art.js?v=16-character-gallery',
  './assets/startup/observers.webp',
  './assets/startup/observatory.webp',
  './assets/paper-discovery-atlas.webp',
  './frontend/home/observatory.css?v=12-paper-keywords',
  './frontend/home/character-art.js?v=2',
  './frontend/home/observatory.js?v=8',
  './nexus-startup-weather.js?v=2',
  './nexus-dialog-backdrop.js?v=1',
  './nexus-discovery.js?v=56-facilities28',
  './frontend/intelligence/intelligence.js?v=13-paper-quality',
  './frontend/intelligence/sources.json?v=3-paper-quality',
  './frontend/intelligence/keywords.json?v=1',
  './cosmos/index.html',
  './cosmos/atlas.css?v=693',
  './cosmos/atlas.mjs?v=final04-3',
  './cosmos/catalog.mjs?v=final04-3',
  './assets/cosmos/apollo17-blue-marble.webp',
  './assets/cosmos/pia22921.jpg',
  './assets/cosmos/pia23791.jpg',
  './assets/cosmos/pia18182.jpg',
  './assets/cosmos/pia01492.jpg',
  './assets/cosmos/lspm-j0207.jpg',
  './assets/exoplanets/gallery/eso1821a.webp',
  './nexus-discovery-lab.mjs?v=1',
  './nexus-discovery-catalog.json?v=28',
  './paper.js?v=6.0-paper-notes1',
  './research-routes/guided-routes.mjs',
  './frontend/expansion/research/observation-handoff.mjs',
  './portal4.js?v=6.0-shared-ui-intelligence-home-lab-navigation-scroll-science-todo1',
  './text417.js',
  './diary418.js',
  './world-loader.js?v=29-chart-preview-forecast-history1-precision529-wx-area1',
  './world500-catalog.js?v=6.0',
  './world500.js?v=6.0-regression-8-clock-axis-10-mobile-layout-audit-analysis-chart-datum-gaps-audit-collapse-finite-event-ledger-chart-details-egress485-analytics-layers-observation-cards-backdrop566-observation-quality-intelligence-home-legacy-snapshot-observation-list-science-area-all1-chart-preview1-forecast-history1-precision529-wx-area1',
  './world-encyclopedia.js?v=6.0-chart-layers-backdrop566',
  './memory-loader.js?v=1',
  './memory.js?v=6.0-voice11',
  './direct414.js',
  './register414.html',
  './practice-data.js',
  './portal4.css?v=6.0-shared-ui-final-v113-home-lab-ledger1-news-filters1',
  './chart-layers.js?v=3',
  './manifest.webmanifest?v=6.0-watercolor-20261209',
  './icon-192.png?v=20261209-watercolor',
  './icon-512.png?v=20261209-watercolor',
];
const APP_ROOT = new URL(self.registration.scope);
const ENTRY_URL = new URL(ENTRY, APP_ROOT).href;
const LEGACY_ENTRY_PATH = new URL('./index.html', APP_ROOT).pathname;
const ENCYCLOPEDIA_PATH = new URL('./assets/world-encyclopedia/', APP_ROOT).pathname;
const WORLD_ICONS_PATH = new URL('./assets/world-icons/', APP_ROOT).pathname;
const GROVE_ART = new URL('./assets/grove-worlds/', APP_ROOT).pathname;
const KITCHEN_ART = new URL('./assets/grove-kitchen/', APP_ROOT).pathname;
const LAZY_PORTRAITS = new Set(
  ['asto', 'terra', 'meteo', 'labo', 'rio', 'infra'].map(
    (id) => new URL(`./assets/startup/${id}.webp`, APP_ROOT).href,
  ),
);
const APP_ASSETS = new Map(
  ASSETS.map((asset) => {
    const url = new URL(asset, APP_ROOT);
    return [url.pathname, url.href];
  }),
);
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(
        Array.from(APP_ASSETS.values(), (url) => new Request(url, { cache: 'reload' })),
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
              const url = new URL(req.url);
              if (isWorldIcon(url)) {
                if (!iconCache) throw new Error('Icon cache unavailable');
                if (!(await iconCache.match(req))) {
                  const response = await old.match(req);
                  if (isPngResponse(response)) await iconCache.put(req, response);
                }
                continue;
              }
              if (
                (LAZY_PORTRAITS.has(url.href) || url.pathname.startsWith(ENCYCLOPEDIA_PATH)) &&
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
  return url.origin === APP_ROOT.origin && url.pathname.startsWith(WORLD_ICONS_PATH);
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

// Only measured public static assets may use an exact-URL validator.
const REVALIDATABLE = new Set(
  [
    './world500-catalog.js',
    './world500.js',
    './world-encyclopedia.js',
    './memory.js',
    './nexus-discovery-lab.mjs',
    './nexus-discovery-catalog.json',
    './chart-layers.js',
    './nexus-dialog-backdrop.js',
    './nexus-startup-weather.js',
  ].map((asset) => new URL(asset, APP_ROOT).pathname),
);

function assetValidator(request, saved, pathname) {
  if (
    !REVALIDATABLE.has(pathname) ||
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
    !u.pathname.startsWith(APP_ROOT.pathname)
  )
    return;
  const cosmosIndex = new URL('./cosmos/index.html', APP_ROOT);
  const appAsset = APP_ASSETS.get(
    u.pathname === new URL('./cosmos/', APP_ROOT).pathname ? cosmosIndex.pathname : u.pathname,
  );
  const isLegacyEntry =
    event.request.mode === 'navigate' &&
    (u.pathname === APP_ROOT.pathname || u.pathname === LEGACY_ENTRY_PATH);
  if (isLegacyEntry) {
    event.respondWith(Promise.resolve(Response.redirect(ENTRY_URL, 302)));
    return;
  }
  const isEncy = u.pathname.startsWith(ENCYCLOPEDIA_PATH);
  const isIcon = isWorldIcon(u);
  const isGroveArt =
    !u.search &&
    u.pathname.startsWith(GROVE_ART) &&
    /^[a-z]+(-(small|back))?\.webp$/.test(u.pathname.slice(GROVE_ART.length));
  const isKitchenArt =
    !u.search &&
    u.pathname.startsWith(KITCHEN_ART) &&
    /^(?:(?:recipe-art-(?:[0-9]|10)|ingredients)\.webp|recipe_0(?:1[1-9]|[234][0-9]|5[0-7])\.jpg)$/.test(
      u.pathname.slice(KITCHEN_ART.length),
    );
  if (
    !isGroveArt &&
    !isKitchenArt &&
    !appAsset &&
    !isEncy &&
    !isIcon &&
    !LAZY_PORTRAITS.has(u.href)
  )
    return;
  /* Individual JSON is cached only after schema/revision validation by the encyclopedia loader. */ if (
    isEncy &&
    ['items/', 'status/'].some((part) => u.pathname.startsWith(ENCYCLOPEDIA_PATH + part))
  )
    return;
  event.respondWith(
    (async () => {
      // App files are static: store at the declared precache URL, not arbitrary query variants.
      // Encyclopedia and world icon requests keep their exact URL/revision identity.
      const cacheKey = appAsset ?? event.request;
      const c = await openAppCache(isIcon ? ICON_CACHE : CACHE),
        controller = new AbortController(),
        timeout = setTimeout(() => controller.abort(), 4500);
      let network;
      try {
        const cached = appAsset ? await matchSafely(c, cacheKey) : undefined;
        const validator = assetValidator(event.request, cached, u.pathname);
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
        const fallback = await matchSafely(c, ENTRY_URL);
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
