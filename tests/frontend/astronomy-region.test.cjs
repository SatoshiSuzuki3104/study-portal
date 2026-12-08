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
].join(', ');
const { filter, normalize, name } = vm.runInNewContext(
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
