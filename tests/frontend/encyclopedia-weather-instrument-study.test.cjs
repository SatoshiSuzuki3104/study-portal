const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(
  path.join(__dirname, '../../assets/world-encyclopedia/weather-instrument-study.mjs'),
  'utf8',
);
const study = vm.runInNewContext(
  source.replace(/export function /g, 'function ') +
    '\n({ weatherInstrumentStudy, weatherInstrumentStudyIds, renderWeatherInstrumentStudy })',
);
test('25 explicitly mapped ids have independent general study and source', () => {
  const ids = study.weatherInstrumentStudyIds();
  assert.equal(ids.length, 25);
  assert.equal(new Set(ids).size, 25);
  assert.equal(new Set(ids.map((id) => study.weatherInstrumentStudy(id).key)).size, 6);
  for (const id of ids) {
    const d = study.weatherInstrumentStudy(id);
    for (const field of ['structure', 'principle', 'definition', 'example', 'maintenance'])
      assert.ok(d[field].length > 10);
    assert.equal(d.signal.length, 4);
    assert.match(d.source, /^https:\/\//);
    assert.match(d.note, /未取得/);
    assert.match(d.note, /現地実測とは異なる/);
  }
  assert.equal(study.weatherInstrumentStudy('WX.21'), null);
  assert.equal(study.weatherInstrumentStudy('RIV.01'), null);
  assert.equal(study.weatherInstrumentStudy('toString'), null);
});
test('rendering does not depend on selected series or saved row', () => {
  function E(tag, text) {
    return {
      tag,
      text,
      children: [],
      style: {},
      addEventListener(event, callback) {
        this[event] = callback;
      },
      append(...children) {
        this.children.push(...children);
      },
    };
  }
  const section = (root, title, body) => root.append(E('h4', title), E('p', body));
  const safeLink = (url, label) => E('a', label);
  const flat = (n) => [n, ...n.children.flatMap(flat)];
  for (const id of study.weatherInstrumentStudyIds()) {
    const nodes = flat(study.renderWeatherInstrumentStudy(id, { E, section, safeLink }));
    assert.equal(nodes.filter((n) => n.tag === 'li').length, 4);
    assert.ok(nodes.some((n) => n.text === '仮想数値例'));
    assert.ok(nodes.some((n) => n.text === '自治体電気職の点検'));
    assert.equal(nodes.filter((n) => n.tag === 'img').length, 1);
    const buttons = nodes.filter((n) => n.tag === 'button');
    assert.equal(buttons.length, study.weatherInstrumentStudy(id).key === 'pressure' ? 2 : 1);
    buttons.forEach((button) => button.click());
    const images = flat(nodes[0]).filter((n) => n.tag === 'img');
    assert.equal(images.length, 1 + buttons.length);
    assert.ok(images.slice(1).every((n) => /^https:\/\//.test(n.src)));
  }
});
