const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-repository.js'),
  'utf8',
);

function fixture(fetch, indexedDB) {
  const active = new Map();
  let next = 0;
  const config = { url: 'https://fixture.supabase.co', key: 'sb_publishable_fixture' };
  const sandbox = {
    localStorage: { getItem: () => JSON.stringify(config) },
    fetch,
    indexedDB,
    AbortController,
    URLSearchParams,
    atob,
    setTimeout: (callback, delay) => {
      assert.equal(delay, 12000);
      active.set(++next, callback);
      return next;
    },
    clearTimeout: (id) => {
      active.delete(id);
    },
  };
  const repo = vm.runInNewContext(source + '\ncreateObservationRepository()', sandbox);
  return { repo, active };
}

test('request timeout is cleared after success and every failure path', async () => {
  const responses = [
    async () => ({ ok: true, json: async () => [] }),
    async () => ({ ok: false, status: 503 }),
    async () => {
      throw Error('network fixture');
    },
    async () => ({
      ok: true,
      json: async () => {
        throw Error('JSON fixture');
      },
    }),
    async () => ({ ok: true, json: async () => ({ invalid: true }) }),
  ];
  for (const [index, fetch] of responses.entries()) {
    const { repo, active } = fixture(fetch);
    for (let i = 0; i < 20; i++) {
      const request = repo.req('rows', {}, repo.cfg());
      assert.equal(active.size, 1);
      if (index === 0) assert.equal((await request).length, 0);
      else await assert.rejects(request);
      assert.equal(active.size, 0);
    }
  }
});

test('timeout aborts the in-flight request and clears its own timer', async () => {
  const { repo, active } = fixture((url, options) => {
    return new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(Error('aborted')), { once: true });
    });
  });
  const request = repo.req('rows', {}, repo.cfg());
  assert.equal(active.size, 1);
  const callback = active.values().next().value;
  callback();
  await assert.rejects(request, /aborted/);
  assert.equal(active.size, 0);
});

function fakeDatabase() {
  const rows = new Map();
  let opens = 0;
  let keyScans = 0;
  let payloadScans = 0;
  const db = {
    transaction() {
      const transaction = {
        objectStore() {
          return {
            put: (item) => rows.set(item.key, item),
            delete: (key) => rows.delete(key),
            get(key) {
              const request = { result: rows.get(key) };
              queueMicrotask(() => request.onsuccess());
              return request;
            },
            getAll() {
              payloadScans++;
              throw Error('Full cache payload scan is forbidden');
            },
            index(name) {
              assert.equal(name, 'cachedAt');
              return {
                openKeyCursor(query, direction) {
                  assert.equal(direction, 'prev');
                  keyScans++;
                  const keys = [...rows.values()]
                    .sort((a, b) => b.cachedAt.localeCompare(a.cachedAt))
                    .map((item) => item.key);
                  let position = 0;
                  const request = {};
                  function step(count) {
                    position += count;
                    queueMicrotask(deliver);
                  }
                  function deliver() {
                    request.result =
                      position < keys.length
                        ? {
                            primaryKey: keys[position],
                            advance: step,
                            continue: () => step(1),
                          }
                        : null;
                    request.onsuccess();
                    if (!request.result) transaction.oncomplete();
                  }
                  queueMicrotask(deliver);
                  return request;
                },
              };
            },
          };
        },
      };
      return transaction;
    },
  };
  return {
    rows,
    get opens() {
      return opens;
    },
    get keyScans() {
      return keyScans;
    },
    get payloadScans() {
      return payloadScans;
    },
    indexedDB: {
      open(name, version) {
        assert.equal(name, 'study-portal-world500-cache');
        assert.equal(version, 2);
        opens++;
        const request = { result: db };
        queueMicrotask(() => request.onsuccess());
        return request;
      },
    },
  };
}

test('public day cache keeps at most 30 newest entries and reuses its connection', async () => {
  const database = fakeDatabase();
  const { repo } = fixture(undefined, database.indexedDB);
  for (let i = 0; i < 45; i++) {
    await repo.cachePut({
      key: 'day-' + i,
      cachedAt: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
      rows: [i],
    });
    assert.ok(database.rows.size <= 30);
  }
  assert.equal(database.rows.size, 30);
  assert.equal(await repo.cacheGet('day-14'), undefined);
  assert.equal((await repo.cacheGet('day-15')).rows[0], 15);
  assert.equal((await repo.cacheGet('day-44')).rows[0], 44);
  assert.equal(database.opens, 1);
  assert.equal(database.keyScans, 45);
  assert.equal(database.payloadScans, 0);
});

test('owner abort stops repository fetch and preserves independent requests', async () => {
  const signals = [];
  const { repo, active } = fixture((url, options) => {
    signals.push(options.signal);
    return new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(options.signal.reason), {
        once: true,
      });
    });
  });
  const owner = new AbortController();
  const other = new AbortController();
  const a = repo.req('rows', {}, repo.cfg(), owner.signal);
  const b = repo.req('rows', {}, repo.cfg(), owner.signal);
  const c = repo.req('rows', {}, repo.cfg(), other.signal);
  const results = Promise.allSettled([a, b, c]);
  owner.abort();
  await assert.rejects(a, { name: 'AbortError' });
  await assert.rejects(b, { name: 'AbortError' });
  assert.equal(signals[0].aborted, true);
  assert.equal(signals[1].aborted, true);
  assert.equal(signals[2].aborted, false);
  assert.equal(active.size, 1);
  await assert.rejects(repo.req('rows', {}, repo.cfg(), owner.signal), { name: 'AbortError' });
  assert.equal(signals.length, 3);
  other.abort();
  await results;
  assert.equal(active.size, 0);
});

test('owner abort reaches response body and clears repository timeout', async () => {
  const bodyStarted = Promise.withResolvers();
  const owner = new AbortController();
  const { repo, active } = fixture(async (url, options) => ({
    ok: true,
    json: () => {
      bodyStarted.resolve();
      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(options.signal.reason), {
          once: true,
        });
      });
    },
  }));
  const work = repo.req('rows', {}, repo.cfg(), owner.signal);
  const early = work.then(() => assert.fail('Body unexpectedly completed'));
  await Promise.race([bodyStarted.promise, early]);
  owner.abort();
  await assert.rejects(work, { name: 'AbortError' });
  assert.equal(active.size, 0);
});
