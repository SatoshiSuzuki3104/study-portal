const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { createHash, webcrypto } = require('node:crypto');
const src = fs.readFileSync(path.join(__dirname, '../../sw.js'), 'utf8');
const scope = 'https://example.invalid/study-portal/';
function worker(
  network = async () => {
    throw Error('offline');
  },
  { failMigration = false, failArtMigration = false, failOpen = false, failRead = false } = {},
) {
  const handlers = new Map(),
    stores = new Map();
  let claimed = false,
    skipped = false;
  const key = (request) => (typeof request === 'string' ? request : request.url || request.href);
  function store(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    return {
      addAll: async (requests) => {
        for (const r of requests) map.set(key(r), new Response('app'));
      },
      keys: async () => [...map.keys()].map((url) => new Request(url)),
      match: async (r, opts) => {
        if (failRead && name === config.CACHE) throw Error('read failed');
        let v = map.get(key(r));
        if (!v && opts?.ignoreSearch) {
          const u = new URL(key(r));
          u.search = '';
          for (const [k, val] of map) {
            const x = new URL(k);
            x.search = '';
            if (x.href === u.href) {
              v = val;
              break;
            }
          }
        }
        return v?.clone();
      },
      put: async (r, v) => {
        if (
          failMigration &&
          name === config.CACHE &&
          key(r).includes('/assets/world-encyclopedia/')
        ) {
          throw Error('quota exceeded');
        }
        if (
          failArtMigration &&
          name === config.CACHE &&
          (key(r).includes('/assets/grove-') || key(r).includes('/assets/startup/'))
        ) {
          throw Error('art quota exceeded');
        }
        map.set(key(r), v.clone());
      },
      delete: async (r) => map.delete(key(r)),
    };
  }
  const self = {
    registration: { scope },
    location: { origin: new URL(scope).origin },
    addEventListener: (name, fn) => handlers.set(name, fn),
    skipWaiting: async () => {
      skipped = true;
    },
    clients: {
      claim: async () => {
        claimed = true;
      },
    },
  };
  const sandbox = {
    self,
    URL,
    Request,
    Response,
    AbortController,
    crypto: webcrypto,
    setTimeout,
    clearTimeout,
    fetch: network,
    caches: {
      open: async (name) => {
        if (failOpen) throw Error('storage unavailable');
        return store(name);
      },
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
    },
  };
  const config = vm.runInNewContext(
    src + '\n({CACHE,ICON_CACHE,ENTRY,ASSETS,GROVE_ART_DIGESTS})',
    sandbox,
  );
  async function lifecycle(name) {
    let promise;
    handlers.get(name)({
      waitUntil: (p) => {
        promise = p;
      },
    });
    await promise;
  }
  function fetchEvent(url, mode = 'cors', method = 'GET') {
    let promise;
    handlers.get('fetch')({
      request: { url, mode, method },
      respondWith: (p) => {
        promise = p;
      },
    });
    return promise;
  }
  return {
    config,
    store,
    stores,
    lifecycle,
    fetchEvent,
    claimed: () => claimed,
    skipped: () => skipped,
  };
}
test('actual install registration is inside the bounded static probe before the growing digest map', () => {
  const probe = fs.readFileSync(
    path.join(__dirname, '../../scripts/nexus_sre_static_probe.py'),
    'utf8',
  );
  const limit = Number(/^LIMIT = (\d+)$/m.exec(probe)?.[1]);
  assert.ok(Number.isSafeInteger(limit) && limit > 0);
  const bytes = Buffer.from(src);
  const registration = Buffer.from("self.addEventListener('install'");
  assert.ok(bytes.subarray(0, limit).includes(registration));
  assert.ok(
    bytes.indexOf(registration) < bytes.indexOf(Buffer.from('// BEGIN GENERATED GROVE ART SHA256')),
  );
});
test('install caches all declared app files and preserves compatibility entrypoints', async () => {
  const w = worker();
  await w.lifecycle('install');
  assert.equal(w.stores.get(w.config.CACHE).size, w.config.ASSETS.length);
  assert.equal(w.skipped(), true);
  assert.match(w.config.CACHE, /grove-layout967-v1-meadow-painted1/);
  assert.ok(w.config.ASSETS.includes('./frontend/study/grove-meadow-art.mjs'));
  assert.ok(w.config.ASSETS.includes('./frontend/study/grove-meadow-art-data.mjs'));
  for (const asset of [
    'assets/startup/observers.webp',
    'frontend/home/counter.mjs?v=2',
    'frontend/home/achievements.mjs',
    'frontend/home/hidden-birds.css?v=7',
    'frontend/home/hidden-birds.mjs?v=9',
    'frontend/home/hidden-bird-art.mjs?v=4',
    'assets/bird-medals/reliefs.webp',
    'assets/bird-medals/ornate.webp',
    'frontend/home/character-art.js',
    'frontend/home/observatory.css',
    'frontend/home/observatory.js',
    'frontend/study/grove-log.mjs',
    'frontend/study/grove-backup.mjs',
    'frontend/study/grove-planting.mjs',
    'frontend/study/grove-paper-art.mjs',
    'frontend/study/grove-paper-trial.mjs',
    'frontend/study/grove-ecosystem.mjs',
    'frontend/study/grove-mvp.mjs',
    'frontend/study/grove-ui.mjs',
    'frontend/study/grove-scene.mjs',
    'frontend/study/grove-explore.mjs',
    'frontend/study/grove-sync.mjs',
    'frontend/study/grove-tree-catalog.mjs',
    'frontend/study/grove-catalog.mjs',
    'frontend/study/grove-material-icons.mjs',
    'assets/grove/materials-0.webp',
    'assets/grove/materials-1.webp',
    'assets/grove/materials-2.webp',
    'assets/grove/materials-3.webp',
    'assets/grove/materials-4.webp',
    'assets/grove/materials-5.webp',
    'assets/grove/materials-6.webp',
    'frontend/study/grove-cuisine-catalog.mjs',
    'frontend/study/grove-real-recipes.mjs',
    'frontend/study/grove-kitchen-ui.mjs',
    'frontend/study/grove-kitchen-catalog.mjs',
    'frontend/study/grove-recipe-art.mjs',
    'frontend/study/grove-kitchen-diary.mjs',
    'assets/grove-kitchen/recipe_001.jpg',
    'assets/grove-kitchen/recipe_002.jpg',
    'assets/grove-kitchen/recipe_003.jpg',
    'assets/grove-kitchen/recipe_004.jpg',
    'assets/grove-kitchen/recipe_005.jpg',
    'assets/grove-kitchen/recipe_006.jpg',
    'assets/grove-kitchen/recipe_007.jpg',
    'assets/grove-kitchen/recipe_008.jpg',
    'assets/grove-kitchen/recipe_009.jpg',
    'assets/grove-kitchen/recipe_010.jpg',
  ]) {
    const response = await w.fetchEvent(scope + asset);
    assert.equal(await response.text(), 'app', asset);
  }
  for (const file of ['world500.js', 'world-encyclopedia.js', 'portal4.js']) {
    const asset = w.config.ASSETS.find((entry) =>
      new URL(entry, scope).pathname.endsWith('/' + file),
    );
    assert.ok(asset);
    assert.ok(await w.store(w.config.CACHE).match(new URL(asset, scope)));
  }
  const html = fs.readFileSync(
    path.join(__dirname, '../../技術資格 Study Portal Ver.2.6.html'),
    'utf8',
  );
  const portalScript = html.match(/<script src="(portal4\.js\?[^"]+)"/)[1];
  assert.ok(w.config.ASSETS.includes('./' + portalScript));
  assert.equal(await (await w.fetchEvent(scope + 'portal4.js?v=6.0-activity-days')).text(), 'app');
});
test('COSMOS index and existing assets remain available offline from both public paths', async () => {
  const w = worker();
  await w.lifecycle('install');
  const cache = w.store(w.config.CACHE);
  const urls = [
    'cosmos/index.html',
    'cosmos/atlas.css?v=693',
    'cosmos/atlas.mjs?v=final04-3',
    'cosmos/catalog.mjs?v=final04-3',
    'assets/cosmos/apollo17-blue-marble.webp',
    'assets/cosmos/pia22921.jpg',
    'assets/cosmos/pia23791.jpg',
    'assets/cosmos/pia18182.jpg',
    'assets/cosmos/pia01492.jpg',
    'assets/cosmos/lspm-j0207.jpg',
    'assets/exoplanets/gallery/eso1821a.webp',
  ];
  for (const asset of urls) {
    assert.ok(w.config.ASSETS.includes('./' + asset));
    await cache.put(scope + asset, new Response(asset));
    assert.equal(await (await w.fetchEvent(scope + asset)).text(), asset);
  }
  assert.equal(
    await (await w.fetchEvent(scope + 'cosmos/', 'navigate')).text(),
    'cosmos/index.html',
  );
});
test('character art preserves offline access without precaching the HOME portrait', async () => {
  const entry = scope + 'frontend/home/character-art.js?v=2';
  const atlas = scope + 'assets/startup/observers.webp';
  const portrait = scope + 'assets/startup/labo.webp';
  let online = true;
  const w = worker(async (request) => {
    if (!online) throw Error('offline');
    return new Response(
      request.url.includes('/assets/') && !request.url.includes('?')
        ? groveAssetBytes(request.url.slice(scope.length))
        : 'app',
    );
  });
  await w.lifecycle('install');
  const cache = w.store(w.config.CACHE);
  assert.ok(await cache.match(entry));
  assert.ok(await cache.match(atlas));
  const portraits = ['asto', 'terra', 'meteo', 'labo', 'rio', 'infra'].map(
    (id) => scope + `assets/startup/${id}.webp`,
  );
  for (const url of portraits) {
    assert.equal(await cache.match(url), undefined);
    assert.deepEqual(
      Buffer.from(await (await w.fetchEvent(url)).arrayBuffer()),
      groveAssetBytes(url.slice(scope.length)),
    );
  }
  online = false;
  for (const url of portraits) {
    assert.deepEqual(
      Buffer.from(await (await w.fetchEvent(url)).arrayBuffer()),
      groveAssetBytes(url.slice(scope.length)),
    );
  }

  const updated = worker();
  const portraitBytes = groveAssetBytes('assets/startup/labo.webp');
  await updated.store('study-portal-old').put(portrait, new Response(portraitBytes));
  await updated.lifecycle('install');
  await updated.lifecycle('activate');
  assert.deepEqual(
    Buffer.from(await (await updated.fetchEvent(portrait)).arrayBuffer()),
    portraitBytes,
  );
  assert.equal(updated.stores.has('study-portal-old'), false);
});
test('activation migrates old encyclopedia resources but leaves unrelated caches alone', async () => {
  const w = worker();
  await w.lifecycle('install');
  const item = scope + 'assets/world-encyclopedia/WX.json';
  await w.store('study-portal-old').put(item, new Response('old content'));
  await w.store('other-app').put(scope + 'other', new Response('unrelated'));
  await w.lifecycle('activate');
  assert.equal(await (await w.store(w.config.CACHE).match(item)).text(), 'old content');
  assert.equal(w.stores.has('study-portal-old'), false);
  assert.equal(w.stores.has('other-app'), true);
  assert.equal(w.claimed(), true);
});
test('individual items and status bypass generic service worker cache', () => {
  const w = worker();
  for (const url of [
    'assets/world-encyclopedia/items/WX.01.json',
    'assets/world-encyclopedia/status/WX.01.json',
  ]) {
    assert.equal(w.fetchEvent(scope + url), undefined);
  }
  assert.equal(w.fetchEvent('https://other.invalid/a'), undefined);
  assert.equal(w.fetchEvent(scope + 'world500.js', 'cors', 'POST'), undefined);
});
test('offline app fallback ignores query version but stays inside app scope', async () => {
  const w = worker();
  await w.lifecycle('install');
  const response = await w.fetchEvent(scope + 'world500.js?v=test');
  assert.equal(await response.text(), 'app');
  assert.equal(w.fetchEvent('https://example.invalid/another/world500.js'), undefined);
});
test('legacy navigation redirects to stable entry URL', async () => {
  const w = worker();
  const r = await w.fetchEvent(scope, 'navigate');
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), new URL(w.config.ENTRY, scope).href);
});

test('failed migration retains the previous offline cache', async () => {
  const w = worker(undefined, { failMigration: true });
  await w.lifecycle('install');
  const item = scope + 'assets/world-encyclopedia/WX.json';
  await w.store('study-portal-old').put(item, new Response('old content'));
  await w.lifecycle('activate');
  assert.equal(w.stores.has('study-portal-old'), true);
  assert.equal(await (await w.store('study-portal-old').match(item)).text(), 'old content');
  assert.equal(w.claimed(), true);
});

test('online app request succeeds when Cache Storage is unavailable', async () => {
  const w = worker(async () => new Response('live app'), { failOpen: true });
  const response = await w.fetchEvent(scope + 'world500.js');
  assert.equal(await response.text(), 'live app');
});

test('offline navigation returns recovery page when cache cannot be opened or read', async () => {
  for (const options of [{ failOpen: true }, { failRead: true }]) {
    const w = worker(undefined, options);
    const response = await w.fetchEvent(new URL(w.config.ENTRY, scope).href, 'navigate');
    assert.equal(response.status, 503);
    assert.match(await response.text(), /保存データは削除していません/);
  }
});

test('retained encyclopedia cache is usable after migration failure without mixing app versions', async () => {
  const w = worker(undefined, { failMigration: true });
  await w.lifecycle('install');
  const old = w.store('study-portal-old');
  const item = scope + 'assets/world-encyclopedia/WX.json';
  await old.put(item, new Response('retained encyclopedia'));
  await old.put(scope + 'world500.js', new Response('old app'));
  await w.lifecycle('activate');
  assert.equal(await (await w.fetchEvent(item)).text(), 'retained encyclopedia');
  assert.equal(await (await w.fetchEvent(scope + 'world500.js')).text(), 'app');
  assert.equal(w.fetchEvent(scope + 'assets/world-encyclopedia/items/WX.01.json'), undefined);
});

test('versioned app requests share a declared cache key without changing network URLs', async () => {
  const requests = [];
  const w = worker(async (request) => {
    requests.push(request.url);
    return new Response('fresh app');
  });
  await w.lifecycle('install');
  const initial = w.stores.get(w.config.CACHE).size;
  for (const version of ['6.0', '6.1', '6.2']) {
    const url = scope + 'world500.js?v=' + version;
    assert.equal(await (await w.fetchEvent(url)).text(), 'fresh app');
  }
  assert.equal(requests.length, 3);
  assert.equal(requests[2], scope + 'world500.js?v=6.2');
  assert.equal(w.stores.get(w.config.CACHE).size, initial);
  const declared = w.config.ASSETS.filter((asset) =>
    new URL(asset, scope).pathname.endsWith('/world500.js'),
  );
  assert.equal(declared.length, 1);
  const cacheKey = new URL(declared[0], scope).href;
  assert.equal(await (await w.store(w.config.CACHE).match(cacheKey)).text(), 'fresh app');
  for (const url of requests) {
    if (url !== cacheKey) assert.equal(await w.store(w.config.CACHE).match(url), undefined);
  }
});

test('encyclopedia resources keep distinct revision cache keys', async () => {
  const w = worker(async (request) => new Response(request.url));
  const item = scope + 'assets/world-encyclopedia/WX.json';
  for (const version of ['1', '2']) {
    await w.fetchEvent(item + '?v=' + version);
  }
  const c = w.store(w.config.CACHE);
  assert.equal(await (await c.match(item + '?v=1')).text(), item + '?v=1');
  assert.equal(await (await c.match(item + '?v=2')).text(), item + '?v=2');
});

test('world icons update online, survive activation and remain available offline', async () => {
  const icon = scope + 'assets/world-icons/WX.01.png';
  const png = (body) => new Response(body, { headers: { 'Content-Type': 'image/png' } });
  let state = 'new';
  const w = worker(async () => {
    if (state === 'offline') throw Error('offline');
    if (state === 'missing') return new Response(null, { status: 404 });
    if (state === 'html')
      return new Response('not an image', { headers: { 'Content-Type': 'text/html' } });
    return png(state);
  });
  await w.lifecycle('install');
  await w.store('study-portal-old').put(icon, png('old'));
  await w.lifecycle('activate');
  const cache = w.store(w.config.ICON_CACHE);
  assert.equal(await (await cache.match(icon)).text(), 'old');
  assert.equal(w.stores.has('study-portal-old'), false);
  assert.equal(await (await w.fetchEvent(icon)).text(), 'new');
  state = 'offline';
  assert.equal(await (await w.fetchEvent(icon)).text(), 'new');
  state = 'html';
  assert.equal(await (await w.fetchEvent(icon)).text(), 'new');
  state = 'missing';
  assert.equal((await w.fetchEvent(icon)).status, 404);
  assert.equal(await cache.match(icon), undefined);
  state = 'offline';
  assert.equal((await w.fetchEvent(icon)).type, 'error');
});

test('world icon cache preserves exact revision identity and rejects non-PNG responses', async () => {
  const icon = scope + 'assets/world-icons/WX.01.png';
  let offline = false;
  const w = worker(async (request) => {
    if (offline) throw Error('offline');
    if (request.url.endsWith('bad.png')) return new Response('wrong content');
    return new Response(request.url, { headers: { 'Content-Type': 'image/png' } });
  });
  for (const version of ['1', '2']) await w.fetchEvent(icon + '?v=' + version);
  assert.equal((await w.fetchEvent(scope + 'assets/world-icons/bad.png')).status, 502);
  offline = true;
  for (const version of ['1', '2']) {
    assert.equal(await (await w.fetchEvent(icon + '?v=' + version)).text(), icon + '?v=' + version);
  }
  assert.equal((await w.fetchEvent(icon + '?v=3')).type, 'error');
});

test('cached and live batch requests use the numbering API of the loaded HTML', async () => {
  const html = fs.readFileSync(
    path.join(__dirname, '../../技術資格 Study Portal Ver.2.6.html'),
    'utf8',
  );
  const script = fs.readFileSync(path.join(__dirname, '../../direct414.js'), 'utf8');
  const current =
    html.slice(
      html.indexOf('function questionSectionSize'),
      html.indexOf('function registrationRule'),
    ) + html.match(/function printedQuestion\([^}]+}/)[0];
  const legacy = 'function printedQuestion(q){return q}';
  const jsUrl = scope + html.match(/src="(direct414\.js[^"]*)"/)[1];
  for (const offline of ['html', 'js', 'none', 'both']) {
    const w = worker(async (request) => {
      const js = (request.url || request).includes('direct414.js');
      if (offline === 'both' || offline === (js ? 'js' : 'html')) throw Error('offline');
      return new Response(js ? script : current);
    });
    const entry = new URL(w.config.ENTRY, scope).href;
    await w.store(w.config.CACHE).put(entry, new Response(legacy));
    // The direct script is identical before and after the HTML change.
    await w.store(w.config.CACHE).put(
      new URL(
        w.config.ASSETS.find((a) => a.includes('direct414.js')),
        scope,
      ).href,
      new Response(script),
    );
    const shell = await (await w.fetchEvent(entry, 'navigate')).text();
    const direct = await (await w.fetchEvent(jsUrl)).text();
    const prompts = [];
    const sandbox = {
      state: { sel: { id: 'sekoP', year: '2024', sub: 0, q: 44 }, chat: {} },
      qual: () => ({ id: 'sekoP' }),
      sub: () => ({ count: 73 }),
      gen: () => '',
      target: () => '',
      studySourceMode: () => 'web',
      answerEntries: () => [],
      recordKey: (q) => q,
      openUrl: () => {},
      copyGenreText: (s) => prompts.push(s),
      window: {
        confirm: (s) => {
          prompts.push(s);
          return true;
        },
      },
    };
    vm.runInNewContext(
      [
        shell,
        direct.match(/function direct414BatchQuestions[\s\S]*?\n}/)[0],
        direct.match(/function requestStudyBatch\(\)[\s\S]*?\n  }/)[0],
        'requestStudyBatch()',
      ].join('\n'),
      sandbox,
    );
    assert.equal(prompts.length, 2);
    for (const p of prompts)
      assert.ok(
        p.includes(['html', 'both'].includes(offline) ? '問44、問45、問46' : '問A44、問B1、問B2'),
        p,
      );
  }
});

test('grove paintings are cached on demand and available on a second offline visit', async () => {
  let online = true;
  const w = worker(async (request) => {
    if (!online) throw Error('offline');
    return new Response(
      request.url.includes('/assets/') && !request.url.includes('?')
        ? groveAssetBytes(request.url.slice(scope.length))
        : 'app',
    );
  });
  await w.lifecycle('install');
  const { BIOMES } = await import('../../frontend/study/grove-catalog.mjs');
  for (const { id } of BIOMES)
    for (const suffix of [
      '',
      '-small',
      ...(['machine', 'cloud', 'ocean', 'meadow', 'abyss'].includes(id) ? ['-back'] : []),
    ]) {
      const asset = 'assets/grove-worlds/' + id + suffix + '.webp';
      assert.ok(fs.existsSync(path.join(__dirname, '../..', asset)), asset);
      assert.ok(!w.config.ASSETS.includes('./' + asset));
      online = true;
      assert.deepEqual(
        Buffer.from(await (await w.fetchEvent(scope + asset)).arrayBuffer()),
        groveAssetBytes(asset),
      );
      online = false;
      assert.deepEqual(
        Buffer.from(await (await w.fetchEvent(scope + asset)).arrayBuffer()),
        groveAssetBytes(asset),
      );
    }
});

test('recipe artwork is fetched when viewed, not on app install, and retained for offline viewing', async () => {
  let online = true;
  const w = worker(async (request) => {
    if (!online) throw Error('offline');
    return new Response(
      request.url.includes('/assets/') && !request.url.includes('?')
        ? groveAssetBytes(request.url.slice(scope.length))
        : 'app',
    );
  });
  await w.lifecycle('install');
  for (const file of [
    'ingredients.webp',
    ...Array.from({ length: 12 }, (_, i) => 'recipe-art-' + i + '.webp'),
    ...Array.from({ length: 47 }, (_, i) => 'recipe_0' + (i + 11) + '.jpg'),
  ]) {
    const asset = 'assets/grove-kitchen/' + file;
    assert.ok(fs.existsSync(path.join(__dirname, '../..', asset)));
    assert.ok(!w.config.ASSETS.includes('./' + asset));
    online = true;
    assert.deepEqual(
      Buffer.from(await (await w.fetchEvent(scope + asset)).arrayBuffer()),
      groveAssetBytes(asset),
    );
    online = false;
    assert.deepEqual(
      Buffer.from(await (await w.fetchEvent(scope + asset)).arrayBuffer()),
      groveAssetBytes(asset),
    );
  }
});

const groveAssetBytes = (asset) => fs.readFileSync(path.join(__dirname, '../..', asset));

test('grove art digest map matches all existing lazy images, without precaching them', () => {
  const w = worker();
  const names = [
    ...['asto', 'terra', 'meteo', 'labo', 'rio', 'infra'].flatMap((id) =>
      ['', '-concern', '-surprise'].map((suffix) => `assets/startup/${id}${suffix}.webp`),
    ),
    ...fs
      .readdirSync(path.join(__dirname, '../../assets/grove-worlds'))
      .filter((name) => /^[a-z]+(-(small|back))?\.webp$/.test(name))
      .map((name) => 'assets/grove-worlds/' + name),
    ...fs
      .readdirSync(path.join(__dirname, '../../assets/grove-meadow'), { recursive: true })
      .filter((name) => name.endsWith('.webp'))
      .map((name) => 'assets/grove-meadow/' + name.replaceAll('\\', '/')),
    ...fs
      .readdirSync(path.join(__dirname, '../../assets/grove-kitchen'))
      .filter((name) =>
        /^(?:(?:ingredients|recipe-art-\d+)\.webp|recipe_0(?:1[1-9]|[234]\d|5[0-7])\.jpg)$/.test(
          name,
        ),
      )
      .map((name) => 'assets/grove-kitchen/' + name),
  ].sort();
  assert.deepEqual(Object.keys(w.config.GROVE_ART_DIGESTS).sort(), names);
  for (const asset of names) {
    assert.equal(
      w.config.GROVE_ART_DIGESTS[asset],
      createHash('sha256').update(groveAssetBytes(asset)).digest('hex'),
    );
    assert.ok(!w.config.ASSETS.includes('./' + asset));
  }
});

test('activation preserves unchanged visited grove and kitchen art but refuses revised bytes and old scripts', async () => {
  const w = worker();
  const unchanged = [
    'assets/grove-worlds/meadow.webp',
    'assets/grove-worlds/meadow-small.webp',
    'assets/grove-kitchen/recipe-art-0.webp',
    'assets/grove-kitchen/recipe-art-11.webp',
  ];
  const changed = 'assets/grove-worlds/abyss.webp';
  const old = w.store('study-portal-old');
  for (const asset of unchanged) {
    await old.put(scope + asset, new Response(groveAssetBytes(asset)));
  }
  await old.put(scope + changed, new Response('revised bytes'));
  await old.put(scope + 'frontend/study/roadmap.mjs?v=4', new Response('old script'));
  await w.lifecycle('install');
  await w.lifecycle('activate');
  assert.equal(w.stores.has('study-portal-old'), false);
  for (const asset of unchanged) {
    const response = await w.fetchEvent(scope + asset);
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), groveAssetBytes(asset));
  }
  assert.equal((await w.fetchEvent(scope + changed)).status, 0);
  assert.equal(await (await w.fetchEvent(scope + 'frontend/study/roadmap.mjs?v=4')).text(), 'app');
});

test('migration quota failure retains old art and only verified unchanged bytes are available offline', async () => {
  const w = worker(undefined, { failArtMigration: true });
  const unchanged = 'assets/grove-worlds/meadow.webp';
  const changed = 'assets/grove-worlds/abyss.webp';
  const old = w.store('study-portal-old');
  await old.put(scope + unchanged, new Response(groveAssetBytes(unchanged)));
  await old.put(scope + changed, new Response('wrong revision'));
  await w.lifecycle('install');
  await w.lifecycle('activate');
  assert.equal(w.stores.has('study-portal-old'), true);
  assert.deepEqual(
    Buffer.from(await (await w.fetchEvent(scope + unchanged)).arrayBuffer()),
    groveAssetBytes(unchanged),
  );
  assert.equal((await w.fetchEvent(scope + changed)).status, 0);
});

test('portrait quota fallback uses release-verified bytes and retries migration on next activation', async () => {
  const w = worker(undefined, { failArtMigration: true });
  const old = w.store('study-portal-old');
  const portrait = 'assets/startup/labo.webp';
  const other = 'assets/startup/asto.webp';
  const script = scope + 'portal4.js';
  await old.put(script, new Response('obsolete'));
  await old.put(scope + portrait, new Response(groveAssetBytes(portrait)));
  await old.put(scope + other, new Response('wrong portrait'));
  await w.lifecycle('install');
  await w.lifecycle('activate');
  assert.equal(w.stores.has('study-portal-old'), true);
  assert.deepEqual(
    Buffer.from(await (await w.fetchEvent(scope + portrait)).arrayBuffer()),
    groveAssetBytes(portrait),
  );
  assert.equal((await w.fetchEvent(scope + other)).status, 0);
  assert.notEqual(await (await w.fetchEvent(script)).text(), 'obsolete');
  const next = worker();
  const retry = next.store('study-portal-old');
  await retry.put(scope + portrait, await old.match(scope + portrait));
  await retry.put(scope + other, await old.match(scope + other));
  await next.lifecycle('install');
  await next.lifecycle('activate');
  assert.equal(next.stores.has('study-portal-old'), false);
  assert.deepEqual(
    Buffer.from(await (await next.fetchEvent(scope + portrait)).arrayBuffer()),
    groveAssetBytes(portrait),
  );
  assert.equal((await next.fetchEvent(scope + other)).status, 0);
});

test('expression art survives 503 and quota-limited migration, rejecting changed bytes', async () => {
  const files = Object.keys(worker().config.GROVE_ART_DIGESTS).filter((name) =>
    /-(concern|surprise)\.webp$/.test(name),
  );
  assert.equal(files.length, 12);
  let online = true;
  const first = worker(async (request) =>
    online
      ? new Response(
          groveAssetBytes(new URL(request.url).pathname.slice(new URL(scope).pathname.length)),
        )
      : new Response(null, { status: 503 }),
  );
  for (const file of files) {
    online = true;
    await first.fetchEvent(scope + file);
    online = false;
    assert.deepEqual(
      Buffer.from(await (await first.fetchEvent(scope + file)).arrayBuffer()),
      groveAssetBytes(file),
    );
  }
  for (const failArtMigration of [true, false]) {
    const w = worker(undefined, { failArtMigration });
    const old = w.store('study-portal-previous');
    for (const file of files)
      await old.put(
        scope + file,
        new Response(file === files[0] ? 'old revision' : groveAssetBytes(file)),
      );
    await w.lifecycle('install');
    await w.lifecycle('activate');
    assert.equal(w.stores.has('study-portal-previous'), failArtMigration);
    assert.equal((await w.fetchEvent(scope + files[0])).ok, false);
    for (const file of files.slice(1))
      assert.deepEqual(
        Buffer.from(await (await w.fetchEvent(scope + file)).arrayBuffer()),
        groveAssetBytes(file),
      );
  }
});

test('wrong 200 cannot replace verified art or escape through active cache on 503', async () => {
  for (const [asset, other] of [
    ['assets/grove-kitchen/recipe_011.jpg', 'assets/grove-kitchen/recipe_012.jpg'],
    ['assets/startup/labo.webp', 'assets/startup/asto.webp'],
  ]) {
    const url = scope + asset;
    const good = groveAssetBytes(asset),
      bad = groveAssetBytes(other);
    let reply = () => new Response(bad);
    const w = worker(async () => reply());
    const cache = w.store(w.config.CACHE);
    assert.equal((await w.fetchEvent(url)).status, 502);
    assert.equal(await cache.match(url), undefined);
    for (const respond of [
      () => new Response(good),
      () => new Response(bad),
      () => new Response(null, { status: 503 }),
    ]) {
      reply = respond;
      assert.deepEqual(Buffer.from(await (await w.fetchEvent(url)).arrayBuffer()), good);
    }
    await cache.put(url, new Response(bad));
    assert.equal((await w.fetchEvent(url)).status, 503);
  }
});

test('the daily edition and both theme atlases are precached with the HOME module', async () => {
  const w = worker();
  await w.lifecycle('install');
  for (const asset of [
    'frontend/home/today.mjs?v=2',
    'frontend/home/today-events.mjs',
    'assets/home-koyomi/event-atlas-0.webp',
    'assets/home-koyomi/event-atlas-1.webp',
  ]) {
    assert.ok(w.config.ASSETS.includes('./' + asset), asset);
    assert.equal(await (await w.fetchEvent(scope + asset)).text(), 'app', asset);
  }
});
