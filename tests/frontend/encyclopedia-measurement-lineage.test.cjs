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

test('river general study remains available without a saved series', () => {
  const study = vm.runInNewContext(
    source.replace(/export function /g, 'function ') + '\ngeneralMeasurementStudy',
  );
  for (const id of ['RIV.01', 'RIV.02']) {
    const d = study(id);
    assert.match(d.note, /採用型式/);
    assert.equal(d.topics.length, 7);
    assert.match(d.topics[1][1], /9.81 kPa/);
    assert.match(d.topics[2][1], /Δt\/2/);
    assert.equal(d.links.length, 2);
  }
  assert.match(study('RIV.02').topics[6][1], /片方が欠測/);
  assert.equal(study('FIN.01'), null);
  assert.match(explain({ id: 'RIV.01' }).status, /未取得/);
});

test('river rendering displays the diagram and general content with no row', () => {
  const render = vm.runInNewContext(
    source.replace(/export function /g, 'function ') + '\nrenderMeasurementLineage',
  );
  function E(tag, text) {
    return {
      tag,
      text,
      style: {},
      children: [],
      addEventListener(event, callback) {
        this[event] = callback;
      },
      append(...children) {
        this.children.push(...children);
      },
    };
  }
  const section = (root, title, text) => root.append(E('h4', title), E('p', text));
  const safeLink = (url, label) => E('a', label);
  const flatten = (n) => [n, ...n.children.flatMap(flatten)];
  for (const c of [{ id: 'RIV.01' }, { id: 'RIV.02' }]) {
    const nodes = flatten(render(c, { E, section, safeLink }));
    assert.ok(nodes.some((n) => n.text === '保存系列未選択・未取得'));
    assert.ok(nodes.some((n) => n.text === '水位観測の一般原理（保存データ不要）'));
    assert.ok(nodes.some((n) => n.tag === 'img' && n.src.startsWith('data:image/svg+xml')));
    assert.ok(nodes.some((n) => n.text === '自治体電気職の点検'));
    assert.equal(nodes.filter((n) => n.tag === 'img').length, 1);
    const controls = nodes.filter((n) => n.tag === 'button');
    assert.equal(controls.length, 2);
    controls[0].click();
    const photos = flatten(nodes[0]).filter((n) => n.tag === 'img');
    assert.equal(photos.length, 2);
    assert.match(photos[1].src, /^https:/);
    assert.match(photos[1].alt, /枚方ではない/);
  }
});
