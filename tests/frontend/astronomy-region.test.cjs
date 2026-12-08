const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/world.template.js'),
  'utf8',
);
const start = source.indexOf('  const astronomyLocations = ');
const end = source.indexOf('  function astronomyRegionControl(', start);
const expose = [
  'filter: astronomyRows',
  'normalize: normalizeAstronomySelection',
  'name: astronomyLocationName',
  'locations: astronomyLocations',
].join(', ');
const { filter, normalize, name, locations } = vm.runInNewContext(
  source.slice(start, end) + '\n({' + expose + '})',
);
const kyoto = 'naoj-astro:kyoto';
const home = 'tsukamoto-astro:34.7100,135.4700';
const rows = [
  { location_id: kyoto, data_type: 'CALC' },
  { location_id: home, data_type: 'CALC' },
  { location_id: kyoto, data_type: 'OBS' },
  {
    location_id: 'tsukamoto-grid:34.7000,135.5000',
    source_id: 'om_forecast',
    data_type: 'CALC',
  },
];

test('multi-location selection is exact and can be cleared, without fallback', () => {
  assert.equal(filter('AST.01', rows, [kyoto]).length, 1);
  assert.equal(filter('AST.01', rows, [kyoto, home]).length, 2);
  assert.equal(filter('AST.01', rows, []).length, 0);
  assert.equal(filter('AST.01', rows, ['naoj-astro:nara']).length, 0);
  assert.equal(filter('AST.01', rows, ['tsukamoto-model-grid']).length, 1);
});

test('common meteor calendar and unrelated metrics are not region filtered', () => {
  assert.equal(filter('AST.30', rows, []), rows);
  assert.equal(filter('WX.01', rows, [kyoto]), rows);
});

test('planet weather forecasts remain separate and match selected points', () => {
  const forecast = { location_id: kyoto, data_type: 'FCST', source_id: 'om_forecast' };
  const data = [...rows, forecast];
  assert.equal(filter('AST.29', data, [kyoto]).length, 2);
  assert.equal(filter('AST.01', data, [kyoto]).length, 1);
  assert.equal(filter('AST.29', data, ['naoj-astro:nara']).length, 0);
});

test('selection defaults to home, preserves explicit empty and drops unknown ids', () => {
  assert.equal(JSON.stringify(normalize(null)), JSON.stringify([home]));
  assert.equal(JSON.stringify(normalize([])), '[]');
  assert.equal(JSON.stringify(normalize([kyoto, 'unknown', kyoto])), JSON.stringify([kyoto]));
});

test('only redundant zero elevation is removed from region headings', () => {
  assert.equal(
    name({ payload: { location: { name: '和歌山県・和歌山・国立天文台基準座標（標高0m）' } } }),
    '和歌山県・和歌山・国立天文台基準座標',
  );
  assert.equal(name({ payload: { location: { name: '山頂（標高100m）' } } }), '山頂（標高100m）');
});

test('national selection uses all 49 source master IDs plus home and model grid', () => {
  const master = fs.readFileSync('world_backend/astro_location_master.py', 'utf8');
  const pref = [...master.matchAll(/\(\d+, "([a-z]+)", "/g)].map((match) => match[1]);
  assert.equal(pref.length, 47);
  const expected = [...pref, 'nemuro', 'ogasawara'].map((id) => 'naoj-astro:' + id);
  const actual = Array.from(locations, ([id]) => id);
  assert.equal(actual.length, 51);
  assert.equal(new Set(actual).size, 51);
  assert.ok(expected.every((id) => actual.includes(id)));
  assert.equal(JSON.stringify(normalize(['naoj-astro:tokyo'])), '["naoj-astro:tokyo"]');
});

test('canonical shared value replaces same-day legacy rows, never another day', () => {
  const legacy = { ...rows[0], local_date: '2026-12-08' };
  const previous = { ...legacy, local_date: '2026-12-07' };
  const shared = {
    location_id: 'astro-common:jst',
    local_date: legacy.local_date,
    data_type: 'CALC',
    payload: { extra: { spatial_scope: 'common_jst' } },
  };
  const result = filter('AST.15', [legacy, previous, shared], [kyoto]);
  assert.equal(result.length, 2);
  assert.ok(result.includes(previous));
  assert.ok(result.includes(shared));
  assert.equal(filter('AST.15', [legacy, shared], []).length, 1);
  assert.equal(filter('AST.01', [legacy, shared], [kyoto]).length, 1);
});
