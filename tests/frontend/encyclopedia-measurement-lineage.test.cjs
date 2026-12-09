const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
const source = read('assets/world-encyclopedia/measurement-lineage.mjs');
const explain = vm.runInNewContext(
  source.replace(/export function /g, 'function ') + '\nmeasurementLineage',
);
const row = (id, sourceId, dataType, extra = {}) => ({
  id,
  r: { source_id: sourceId, data_type: dataType, payload: { extra } },
});
test('bundle and maintained entrypoint load the same separate module on demand', () => {
  for (const file of ['frontend/encyclopedia/encyclopedia.template.js', 'world-encyclopedia.js']) {
    const entrypoint = read(file);
    assert.ok(entrypoint.includes("import(new URL('measurement-lineage.mjs', BASE))"));
    assert.ok(!entrypoint.includes('function measurementLineage(c)'));
  }
});
test('river observations and paired differences are distinct', () => {
  assert.equal(explain(row('RIV.01', 'mlit_hirakata_gauge_probe', 'OBS')).status, '河川実測系列');
  const d = explain(row('RIV.02', 'mlit_hirakata_gauge_probe', 'DERIVED'));
  assert.equal(d.status, '実測由来派生');
  assert.match(d.process, /当日0時と前日0時/);
  assert.match(d.equipment, /採用型式は未確認/);
});
test('weather forecast and historical analysis follow different paths', () => {
  assert.match(explain(row('WX.07', 'om_forecast', 'FCST')).process, /日較差/);
  assert.equal(explain(row('WX.01', 'om_archive', 'ANALYSIS')).status, '解析・再解析');
  assert.equal(explain(row('WX.01', 'jma_osaka_temp_live', 'OBS')).status, '実測・観測');
  assert.match(explain(row('UP.07', 'om_extra_upper', 'FCST')).process, /θ/);
});
test('missing and unknown sources never invent a particular instrument', () => {
  assert.match(explain({ id: 'RIV.02' }).status, /未取得/);
  assert.match(explain(row('FIN.01', 'unknown', 'OBS')).status, /個別調査未完了/);
  assert.match(explain(row('WX.01', 'om_forecast', 'OBS')).status, /個別調査未完了/);
});
test('derived ocean and sounding series retain their input provenance', () => {
  assert.equal(explain(row('SEA.16', 'jma_kii_sst', 'DERIVED')).status, '解析由来派生');
  assert.equal(explain(row('UP.28', 'noaa_igra_derived', 'DERIVED')).status, '高層観測由来派生');
});

test('new source families distinguish observations, forecast models and derived values', () => {
  assert.match(explain(row('AIR.07', 'osaka_air_all_obs', 'OBS')).equipment, /蛍光/);
  assert.equal(explain(row('AIR.07', 'om_air', 'FCST')).status, '大気組成モデル予報');
  assert.match(explain(row('AIR.23', 'om_air514', 'FCST')).process, /分母0/);
  assert.match(explain(row('EQ.03', 'jma_quake509', 'DERIVED')).process, /重複なく/);
  assert.match(explain(row('SW.11', 'noaa_plasma', 'OBS')).process, /P＝/);
  assert.match(explain(row('SW.16', 'goes_proton', 'DERIVED')).process, /S1–S5/);
});
