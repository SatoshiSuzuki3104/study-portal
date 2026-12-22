const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
const delta = vm.runInNewContext(code + '\nfetchHistoricalDelta');
const cacheFactory = vm.runInNewContext(code + '\ncreateHistoricalOverviewCache');

function row(id, revision = 1) {
  return {
    record_id: id,
    revision,
    fetched_at: '2026-01-01T00:00:00Z',
    payload: { data: 'x'.repeat(1000), revision },
  };
}

function manifest(rows) {
  return rows.map(({ record_id, revision, fetched_at }) => ({ record_id, revision, fetched_at }));
}

test('delta keeps unchanged rows, updates corrections and additions, removes absent IDs', async () => {
  const old = Array.from({ length: 100 }, (_, i) => row(String(i)));
  const next = [...old.slice(1, 99), row('99', 2), row('new')];
  let calls = 0;
  let bytes = 0;
  const readIndex = async () => {
    const result = manifest(next);
    bytes += JSON.stringify(result).length;
    return result;
  };
  const readChanged = async (ids) => {
    calls++;
    assert.deepEqual(Array.from(ids), ['99', 'new']);
    const result = next.filter((r) => ids.includes(r.record_id));
    bytes += JSON.stringify(result).length;
    return result;
  };
  const result = await delta(old, readIndex, readChanged, () => assert.fail('full read'));
  assert.equal(JSON.stringify(result), JSON.stringify(next));
  assert.equal(calls, 1);
  assert.ok(bytes < JSON.stringify(next).length / 2);
});

test('unchanged manifest needs no full row downloads', async () => {
  const old = [row('a'), row('b')];
  const readIndex = async () => manifest(old);
  const unexpected = () => assert.fail('unexpected full payload read');
  const result = await delta(old, readIndex, unexpected, unexpected);
  assert.equal(JSON.stringify(result), JSON.stringify(old));
});

test('inconsistent or failed index falls back without mixing snapshots', async () => {
  const old = [row('a'), row('b'), row('c')];
  const next = [row('a', 2), old[1], old[2]];
  let scans = 0;
  const readIndex = async () => manifest(++scans === 1 ? next : old);
  const readChanged = async () => [next[0]];
  const full = async () => next;
  assert.equal(await delta(old, readIndex, readChanged, full), next);
  const fail = async () => {
    throw Error('offline');
  };
  assert.equal(await delta(old, fail, readChanged, full), next);
  await assert.rejects(delta(old, fail, readChanged, fail), /offline/);
});

test('invalid duplicates and wrong revision fall back to complete rows', async () => {
  const old = [row('a'), row('b'), row('c')];
  const next = [row('a', 2), old[1], old[2]];
  const full = async () => next;
  const duplicate = async () => manifest([old[0], old[0]]);
  const unchanged = async () => [old[0]];
  const readIndex = async () => manifest(next);
  assert.equal(await delta(old, duplicate, unchanged, full), next);
  assert.equal(await delta(old, readIndex, unchanged, full), next);
});

test('expired snapshot is only a delta baseline, and retention and clear discard it', async () => {
  let now = 0;
  const cache = cacheFactory(() => now);
  const c = { root: 'p', key: 'k' };
  const task = async (previous) => ({ rows: [row('a')], prior: Boolean(previous) });
  const read = () => cache.read('date', c, new Map(), task, true);
  assert.equal((await read()).prior, false);
  now = 120000;
  assert.equal((await read()).prior, true);
  now += 30 * 60 * 1000;
  assert.equal((await read()).prior, false);
  cache.clear();
  assert.equal((await read()).prior, false);
});

test('daily reads and historical manifests page in day-index order with a unique tie-breaker', async () => {
  const world = fs.readFileSync('frontend/world/world.template.js', 'utf8');
  const start = world.indexOf('  async function fetchDayOverview(');
  const end = world.indexOf('\n  function ', start);
  const requests = [];
  const rows = Array.from({ length: 50 }, (_, i) => row(String(i)));
  const readOverview = vm.runInNewContext(world.slice(start, end) + '\nfetchDayOverview', {
    osakaLazySource: 'osaka_air_all_obs',
    chooseOsakaRepresentatives: () => ({ picks: [], counts: new Map() }),
    fetchHistoricalDelta: delta,
    allRows: async (table, params) => {
      requests.push({ table, ...params });
      if (params.source_id === 'eq.osaka_air_all_obs') return [];
      return params.select === '*' ? rows : manifest(rows);
    },
  });
  const day = '2026-12-09';
  const first = await readOverview(day, null);
  const refreshed = await readOverview(day, null, new Map(), first);
  assert.deepEqual(Array.from(refreshed.rows), rows);
  const ordinary = requests.filter((request) => request.source_id === 'neq.osaka_air_all_obs');
  assert.deepEqual(
    ordinary.map((request) => request.select),
    ['*', 'record_id,revision,fetched_at', 'record_id,revision,fetched_at'],
  );
  for (const request of ordinary) {
    assert.equal(request.table, 'world500_records');
    assert.equal(request.local_date, 'eq.' + day);
    assert.equal(request.order, 'metric_id.asc,data_type.asc,record_id.asc');
  }
});
