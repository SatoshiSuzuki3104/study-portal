const test = require('node:test');
const assert = require('node:assert/strict');

test('大阪の日没・太陽の移動と試遊の夜', async () => {
  const { groveLight } = await import('../../frontend/study/grove-scene.mjs');
  const light = (date, preview = false) =>
    groveLight(Date.parse('2026-' + date + ':00+09:00'), null, preview);
  const summer = light('06-21T17:00');
  const winter = light('12-21T17:00');
  assert.equal(summer.phase, '昼');
  assert.equal(winter.phase, '夕焼け');
  assert.ok(summer.sunset > winter.sunset + 110);
  assert.ok(light('06-21T08:00').x < summer.x);
  assert.equal(light('12-21T18:00').night, true);
  assert.equal(light('06-21T12:00', true).night, true);
});
test('HOMEの有効な当日予報だけを反映する', async () => {
  const { groveLight } = await import('../../frontend/study/grove-scene.mjs');
  const now = Date.parse('2026-06-21T01:00:00+09:00');
  const data = {
    forecastDate: '2026-06-21',
    forecastIssued: String(now - 1000),
    forecastUntil: String(now + 1000),
    forecastSummary: '雨',
    forecastWeather: '3',
  };
  assert.equal(groveLight(now, data).weather, 3);
  for (const patch of [
    { forecastDate: '2026-06-20' },
    { forecastUntil: now },
    { forecastIssued: now + 1 },
    { forecastWeather: '7' },
  ])
    assert.equal(groveLight(now, { ...data, ...patch }).weather, 0);
});
