const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (file) => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
const { metrics } = JSON.parse(read('world500_catalog.json'));
const { countReference, savedCountItems } = vm.runInNewContext(
  read('frontend/shared/utc-day.js') +
    read('frontend/world/count-references.js') +
    '\n({ countReference, savedCountItems })',
  { URL, fmt: (date) => date },
);
const metric = (id) => metrics.find((m) => m.id === id);
const earthquakeFilters = (id, row, day = '2026-12-16') => {
  const url = new URL(countReference(metric(id), row, day)[1]);
  assert.equal(url.pathname, '/earthquakes/map/');
  return JSON.parse(decodeURIComponent(url.hash.slice(1))).search.params;
};

test('event and object counters have human-readable links across the full catalog', () => {
  assert.equal(metrics.length, 700);
  for (const m of metrics.filter(({ unit }) => ['件', '個', '種', '意匠数'].includes(unit))) {
    assert.ok(countReference(m, null, '2026-12-16'), m.id);
  }
  for (const id of ['BIO.13', 'SOC.04', 'SOC.06', 'SOC.07'])
    assert.ok(countReference(metric(id), null, '2026-12-16'), id);
  for (const id of ['SW.07', 'SOC.16', 'SOC.21', 'WX.60'])
    assert.equal(countReference(metric(id), null, '2026-12-16'), null, id);
});

test('a saved reference uses the observation UTC day, including zero counts', () => {
  const row = { local_date: '2026-12-15', payload: { value_numeric: 0 } };
  const [label, href, note] = countReference(metric('SW.01'), row, '2026-12-16');
  assert.match(label, /2026-12-15 UTC/);
  const url = new URL(href);
  assert.equal(url.searchParams.get('date'), '2026-12-15T12:00:00.000Z');
  assert.match(url.searchParams.get('imageLayers'), /SDO,HMI,continuum/);
  assert.match(note, /黒点群数×10/);
});

test('USGS links use the JST day, coverage cutoff, magnitude and catalog filters', () => {
  const row = {
    local_date: '2026-12-15',
    payload: { coverage: { through: '2026-12-15T03:30:00Z' } },
  };
  assert.deepEqual(earthquakeFilters('EQ.02', row), {
    starttime: '2026-12-14T15:00:00.000Z',
    endtime: '2026-12-15T03:30:00.000Z',
    eventtype: 'earthquake',
    minmagnitude: 3,
    minlatitude: 24,
    maxlatitude: 46,
    minlongitude: 122,
    maxlongitude: 150,
  });
  const middle = earthquakeFilters('EQ.20', null);
  assert.equal(middle.endtime, '2026-12-16T14:59:59.999Z');
  assert.equal(middle.mindepth, 70);
  assert.equal(middle.maxdepth, 300);
  assert.equal(earthquakeFilters('EQ.18', null).minmagnitude, 7);
  const tonga = earthquakeFilters('EQ.48', null);
  assert.equal(tonga.minlongitude, -180);
  assert.equal(tonga.maxlongitude, -170);
});

test('municipal snapshots use saved article links with a fallback for older rows', () => {
  const row = {
    source_id: 'suita_news511',
    payload: { extra: { item_links: ['https://www.city.suita.osaka.jp/example'] } },
  };
  assert.equal(savedCountItems(row)[0].url, row.payload.extra.item_links[0]);
  row.payload.extra.item_details = [{ title: '発表A', url: row.payload.extra.item_links[0] }];
  assert.equal(savedCountItems(row)[0].label, '発表A');
  delete row.payload.extra;
  assert.equal(savedCountItems(row).length, 0);
});
