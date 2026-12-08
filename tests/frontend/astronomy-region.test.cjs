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
const filter = vm.runInNewContext(source.slice(start, end) + '\nastronomyRows');
const rows = [
  { location_id: 'naoj-astro:kyoto', data_type: 'CALC' },
  { location_id: 'tsukamoto-astro:34.7100,135.4700', data_type: 'CALC' },
  { location_id: 'naoj-astro:kyoto', data_type: 'OBS' },
];

test('regional astronomy uses exact location and CALC type, without fallback', () => {
  assert.equal(filter('AST.01', rows, 'naoj-astro:kyoto').length, 1);
  assert.equal(filter('AST.01', rows, 'naoj-astro:nara').length, 0);
  assert.equal(filter('AST.01', rows, 'all').length, 3);
});

test('common meteor calendar and unrelated metrics are not region filtered', () => {
  assert.equal(filter('AST.30', rows, 'naoj-astro:nara'), rows);
  assert.equal(filter('WX.01', rows, 'naoj-astro:nara'), rows);
});

test('planet weather forecasts remain separate and match the selected point', () => {
  const forecast = {
    location_id: 'naoj-astro:kyoto',
    data_type: 'FCST',
    source_id: 'om_forecast',
  };
  const data = [...rows, forecast];
  assert.equal(filter('AST.29', data, 'naoj-astro:kyoto').length, 2);
  assert.equal(filter('AST.01', data, 'naoj-astro:kyoto').length, 1);
  assert.equal(filter('AST.29', data, 'naoj-astro:nara').length, 0);
});
