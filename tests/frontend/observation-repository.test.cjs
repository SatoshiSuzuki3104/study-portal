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
