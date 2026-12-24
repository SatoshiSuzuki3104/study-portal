const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-repository.js'),
  'utf8',
);
function repo(config, fetch) {
  const sandbox = {
    localStorage: { getItem: () => JSON.stringify(config) },
    fetch,
    AbortController,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    atob,
  };
  return vm.runInNewContext(src + '\ncreateObservationRepository()', sandbox);
}
test('rejects missing config and server secret', async () => {
  const r = repo({ url: 'https://example.supabase.co', key: 'sb_secret_example' });
  assert.equal(r.cfg(), null);
  await assert.rejects(r.req('rows', {}, r.cfg()), /接続設定/);
});
test('public key accepted and pagination keeps query', async () => {
  const calls = [];
  const r = repo(
    { url: 'https://example.supabase.co/', key: 'sb_publishable_example' },
    async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        json: async () => (calls.length === 1 ? Array.from({ length: 500 }, (_, i) => i) : [500]),
      };
    },
  );
  assert.equal((await r.allRows('rows', { metric_id: 'eq.WX.01' }, r.cfg())).length, 501);
  assert.equal(new URL(calls[1].url).searchParams.get('offset'), '500');
  assert.equal(new URL(calls[1].url).searchParams.get('metric_id'), 'eq.WX.01');
  assert.equal(calls[0].options.headers.apikey, 'sb_publishable_example');
});
test('HTTP errors do not become empty success', async () => {
  const r = repo(
    { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
    async () => ({ ok: false, status: 503 }),
  );
  await assert.rejects(r.req('rows', {}, r.cfg()), /503/);
});

test('run history replaces legacy errors and preserves fixed codes and run metadata', async () => {
  const rows = [
    { source_id: 'fixture', status: 'failed', accepted: 0, error: 'SYNTHETIC_DIAGNOSTIC' },
    { source_id: 'fixture', status: 'partial', accepted: 1, error: 'HTTP_429\n' },
    { status: 'failed', error: 'HTTP_429' },
    { status: 'failed', error: 'HTTP_600' },
    { status: 'failed', error: 'NETWORK_ERROR' },
    { status: 'success', error: null },
    { status: 'success' },
  ];
  const r = repo(
    { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
    async () => ({
      ok: true,
      json: async () => rows,
    }),
  );
  const runs = await r.req('world500_runs', {}, r.cfg());
  assert.deepEqual(JSON.parse(JSON.stringify(runs)), [
    { ...rows[0], error: 'COLLECTION_ERROR' },
    { ...rows[1], error: 'PARTIAL_COVERAGE' },
    rows[2],
    { ...rows[3], error: 'COLLECTION_ERROR' },
    ...rows.slice(4),
  ]);
  assert.equal((await r.req('world500_records', {}, r.cfg()))[0].error, rows[0].error);
});

test('JMA live extrema source is admitted by the world observation registry', () => {
  const template = fs.readFileSync(
    path.join(__dirname, '../../frontend/world/world.template.js'),
    'utf8',
  );
  const registry = template.match(/const sources = \{[\s\S]*?\n  \};/);
  assert.ok(registry);
  const sources = vm.runInNewContext(registry[0] + '\nsources');
  assert.ok(Object.hasOwn(sources, 'jma_osaka_temp_live'));
  assert.match(sources.jma_osaka_temp_live[1], /^https:\/\/www\.data\.jma\.go\.jp\//);
});

test('exact row ceiling succeeds, excess fails and final request is bounded', async () => {
  for (const size of [501, 502]) {
    const calls = [];
    const r = repo(
      { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
      async (url) => {
        const p = new URL(url).searchParams,
          offset = +p.get('offset'),
          limit = +p.get('limit');
        calls.push([offset, limit]);
        return {
          ok: true,
          json: async () =>
            Array.from(
              { length: Math.max(0, Math.min(limit, size - offset)) },
              (_, i) => offset + i,
            ),
        };
      },
    );
    if (size === 501) assert.equal((await r.allRows('rows', {}, r.cfg(), 501)).length, 501);
    else await assert.rejects(r.allRows('rows', {}, r.cfg(), 501), /表示上限/);
    assert.deepEqual(calls, [
      [0, 500],
      [500, 1],
      [501, 1],
    ]);
  }
});
test('identical concurrent reads coalesce but returned rows are independent', async () => {
  let calls = 0;
  const r = repo(
    { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
    async () => {
      calls++;
      return { ok: true, json: async () => [{ value: 1 }] };
    },
  );
  const [a, b] = await Promise.all([
    r.req('rows', { a: 1, b: 2 }, r.cfg()),
    r.req('rows', { b: 2, a: 1 }, r.cfg()),
  ]);
  assert.equal(calls, 1);
  a[0].value = 9;
  assert.equal(b[0].value, 1);
  await r.req('rows', { a: 1, b: 2 }, r.cfg());
  assert.equal(calls, 2);
});
test('distinct credentials never share pending requests', async () => {
  let calls = 0;
  const r = repo(
    { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
    async () => {
      calls++;
      return { ok: true, json: async () => [] };
    },
  );
  await Promise.all([
    r.req('rows', {}, r.cfg()),
    r.req('rows', {}, { ...r.cfg(), key: 'sb_publishable_other' }),
  ]);
  assert.equal(calls, 2);
});
test('at most four reads are active and failures release the queue', async () => {
  let active = 0,
    peak = 0;
  const r = repo(
    { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
    async (url) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      if (new URL(url).searchParams.get('id') === '2') return { ok: false, status: 400 };
      return { ok: true, json: async () => [] };
    },
  );
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, (_, id) => r.req('rows', { id }, r.cfg())),
  );
  assert.equal(peak, 4);
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 11);
});
test('transient reads retry once, permanent and long Retry-After errors do not', async () => {
  for (const [status, retryAfter, expected, success] of [
    [503, null, 2, true],
    [429, '60', 1, false],
    [400, null, 1, false],
    [503, '0', 2, true],
  ]) {
    let count = 0;
    const r = repo(
      { url: 'https://example.supabase.co', key: 'sb_publishable_example' },
      async () => {
        count++;
        if (count === 1) return { ok: false, status, headers: { get: () => retryAfter } };
        return { ok: true, json: async () => [] };
      },
    );
    const p = r.req('rows', {}, r.cfg());
    if (success) await p;
    else await assert.rejects(p, new RegExp(String(status)));
    assert.equal(count, expected);
  }
});

test('concurrent scans share pages and ceiling probe only until settlement', async () => {
  const calls = [];
  const c = { root: 'https://fixture.invalid', key: 'public' };
  const r = repo(null, async (url) => {
    const q = new URL(url).searchParams;
    const offset = Number(q.get('offset'));
    calls.push([offset, Number(q.get('limit'))]);
    const rows = Array.from({ length: Math.min(500, 501 - offset) }, () => ({ data: [1] }));
    return { ok: true, json: async () => rows };
  });
  const scan = () => r.allRows('rows', { order: 'id' }, c, 501);
  const results = await Promise.all(Array.from({ length: 8 }, scan));
  assert.deepEqual(calls, [
    [0, 500],
    [500, 1],
    [501, 1],
  ]);
  results[0][500].data[0] = 2;
  assert.equal(results[1][500].data[0], 1);
  await scan();
  assert.equal(calls.length, 6);
});

test('page errors are shared without retries or negative caching', async () => {
  let calls = 0;
  const r = repo(null, async () => {
    calls++;
    return { ok: false, status: 503 };
  });
  const scan = () => r.allRows('rows', {}, { root: 'https://fixture.invalid', key: 'public' });
  await Promise.all([assert.rejects(scan(), /503/), assert.rejects(scan(), /503/)]);
  assert.equal(calls, 1);
  await assert.rejects(scan(), /503/);
  assert.equal(calls, 2);
});
