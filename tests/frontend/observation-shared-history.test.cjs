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
