const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
const create = vm.runInNewContext(code + '\ncreateSharedObservationHistory');

const c = { root: 'one', key: 'public-one' };
const q = {
  start: '2024-01-01',
  end: '2024-03-31',
  kind: 'AUTO',
  metrics: ['WX.01', 'WX.02'],
  locations: ['A', 'B'],
};
const request = {
  start: '2024-02-01',
  end: '2024-03-01',
  kind: 'OBS',
  metric: 'WX.01',
  location: 'A',
  source: 'jma',
};
const row = (id, overrides = {}) => ({
  record_id: id,
  metric_id: 'WX.01',
  location_id: 'A',
  source_id: 'jma',
  data_type: 'OBS',
  local_date: '2024-02-02',
  payload: { fetched_at: '2024-02-03T00:00:00Z' },
  ...overrides,
});

test('complete graph history can answer narrower exact encyclopedia history', () => {
  const cache = create(() => 0);
  const rows = [
    row('1'),
    row('2', { source_id: 'other' }),
    row('3', { location_id: 'B' }),
    row('4', { data_type: 'FCST' }),
    row('5', { local_date: '2024-03-02' }),
    row('6', { metric_id: 'WX.02' }),
  ];
  cache.remember(cache.use(c), q, rows);
  assert.equal(JSON.stringify(cache.find(c, request)), JSON.stringify([rows[0]]));
  assert.equal(cache.find(c, { ...request, start: '2023-12-31' }), null);
  assert.equal(cache.find(c, { ...request, location: 'C' }), null);
});

test('expiry, credential change and reset prevent old responses', () => {
  let time = 0;
  const cache = create(() => time);
  const ticket = cache.use(c);
  cache.remember(ticket, q, [row('1')]);
  assert.equal(cache.find(c, request).length, 1);
  time = 60000;
  assert.equal(cache.find(c, request), null);
  cache.clear();
  cache.remember(ticket, q, [row('1')]);
  assert.equal(cache.find(c, request), null);
  cache.remember(cache.use(c), q, [row('1')]);
  assert.equal(cache.find({ ...c, key: 'public-two' }, request), null);
  assert.equal(cache.find(c, request), null);
});

test('malformed, duplicate, and wrong-kind rows do not establish coverage', () => {
  const cache = create(() => 0);
  const ticket = cache.use(c);
  cache.remember(ticket, q, [row('1'), row('1')]);
  cache.remember(ticket, q, [row('2', { location_id: 'C' })]);
  cache.remember(ticket, { ...q, kind: 'FCST' }, [row('3')]);
  assert.equal(cache.find(c, request), null);
  cache.remember(ticket, { ...q, kind: 'OBS' }, [row('4')]);
  assert.equal(cache.find(c, { ...request, kind: 'FCST' }), null);
});

const world = fs.readFileSync('frontend/world/world.template.js', 'utf8');

test('encyclopedia shares one HTTP page and keeps the post-refresh response cached', async (t) => {
  const { createServer } = require('node:http');
  const { once } = require('node:events');
  const calls = [];
  const waiting = [];
  let bodyBytes = 0;
  const send = (response, rows) => {
    const body = JSON.stringify(rows);
    bodyBytes += Buffer.byteLength(body);
    response.end(body);
  };
  const server = createServer((request, response) => {
    calls.push(request.url);
    const handle = waiting.shift();
    if (handle) handle(response);
    else send(response, [row]);
  });
  t.after(() => server.closeAllConnections());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  const nextRequest = () => new Promise((resolve) => waiting.push(resolve));
  const source = world.slice(
    world.indexOf('    async history(r, days) {'),
    world.indexOf('    qualifications:'),
  );
  const cache = new Map();
  let time = 0;
  const bridge = vm.runInNewContext(
    code + '\nconst { allRows } = createObservationRepository();\n({' + source + '})',
    {
      encHistoryCache: cache,
      encStrictKey: (row) => row.location_id,
      cfg: () => ({ root, key: 'fixture' }),
      validDate: () => true,
      validate: (rows) => rows,
      today: () => '2026-12-12',
      shift: () => '2026-11-12',
      sharedObservationHistory: { find: () => null },
      Date: { now: () => time },
      AbortController,
      URLSearchParams,
      fetch: (url, options) => {
        assert.equal(new URL(url).origin, root);
        return fetch(url, { ...options, redirect: 'error' });
      },
      setTimeout,
      clearTimeout,
    },
  );
  const row = {
    local_date: '2026-12-12',
    metric_id: 'WX.01',
    location_id: 'synthetic',
    source_id: 'fixture',
    data_type: 'OBS',
    value: 1,
  };
  const firstRequest = nextRequest();
  const first = bridge.history(row, 30);
  const concurrent = bridge.history(row, 30);
  const firstResponse = await firstRequest;
  send(firstResponse, [row]);
  assert.deepEqual(await first, await concurrent);
  t.diagnostic(`Concurrent history: ${calls.length} HTTP responses, ${bodyBytes} body bytes`);
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0], root).searchParams.get('limit'), '500');

  time = 300000;
  const expiredRequest = nextRequest();
  const expired = bridge.history(row, 30);
  const expiredResponse = await expiredRequest;
  cache.clear();
  const refreshedRequest = nextRequest();
  const refreshed = bridge.history(row, 30);
  send(await refreshedRequest, [{ ...row, value: 2 }]);
  assert.equal((await refreshed)[0].value, 2);
  send(expiredResponse, [row]);
  assert.equal((await expired)[0].value, 1);
  assert.equal((await bridge.history(row, 30))[0].value, 2);
  assert.equal(calls.length, 3);

  const failureRequest = nextRequest();
  const failure = bridge.history(row, 366);
  const failedResponse = await failureRequest;
  failedResponse.writeHead(503).end();
  await assert.rejects(failure, /503/);
  const retryRequest = nextRequest();
  const retry = bridge.history(row, 366);
  send(await retryRequest, [row]);
  assert.equal((await retry)[0].value, 1);
  assert.equal(calls.length, 5);
});

test('a superseded upper-air failure keeps the replacement station request', async () => {
  const start = world.indexOf(
    '    async function draw(force = false)',
    world.indexOf('  function upperStationPanel()'),
  );
  const source = world.slice(start, world.indexOf('    panel.ontoggle', start));
  const pending = [];
  let credentials = 'first-key';
  const draw = vm.runInNewContext(source + '\ndraw', {
    requestId: 0,
    select: { value: '47778' },
    currentDate: '2026-12-12',
    cfg: () => ({ root: 'fixture', key: credentials }),
    body: { replaceChildren() {}, append() {} },
    el: () => ({}),
    upperStations: { 47778: ['fixture'] },
    upperStationCache: new Map(),
    loadUpperStation: () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
  });
  const old = draw();
  const replacement = draw(true);
  pending[0].reject(Error('fixture timeout'));
  await old;
  const revisit = draw();
  assert.equal(pending.length, 2);
  pending[1].resolve({ rows: [], profileRows: [] });
  await Promise.all([replacement, revisit]);
  credentials = 'second-key';
  const differentConnection = draw();
  assert.equal(pending.length, 3);
  pending[2].resolve({ rows: [], profileRows: [] });
  await differentConnection;
});
