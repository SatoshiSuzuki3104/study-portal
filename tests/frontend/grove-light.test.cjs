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

test('全環境で植栽点が画面内に収まり、手前ほど大きい', async () => {
  const { forestPlots } = await import('../../frontend/study/grove-scene.mjs');
  const { BIOMES } = await import('../../frontend/study/grove-catalog.mjs');
  for (const { id } of BIOMES) {
    const plots = forestPlots(id).sort((a, b) => a.y - b.y);
    assert.equal(new Set(plots.map((p) => p.order)).size, 25);
    assert.ok(plots[0].size < plots.at(-1).size);
    for (const [i, p] of plots.entries()) {
      assert.ok(p.x > 85 && p.x < 1115 && p.y > 270 && p.y < 735, id);
      if (i) assert.ok(p.size >= plots[i - 1].size);
      for (const q of plots.slice(i + 1)) assert.ok(Math.hypot(q.x - p.x, q.y - p.y) > 85, id);
    }
  }
});
test('大阪の時計と獲得済み星座の巡回', async () => {
  const { groveLight, skyPatterns } = await import('../../frontend/study/grove-scene.mjs');
  const { CELESTIAL_PATTERNS } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const time = groveLight(Date.parse('2026-12-21T23:59:57+09:00'));
  assert.equal(time.seconds, 86397);
  assert.deepEqual(skyPatterns([], time.seconds), []);
  for (let n = 1; n <= CELESTIAL_PATTERNS.length; n++) {
    const earned = CELESTIAL_PATTERNS.slice(0, n);
    const shown = new Set();
    for (let minute = 0; minute < n; minute++) {
      const page = skyPatterns(earned, minute * 60);
      assert.equal(new Set(page).size, Math.min(5, n));
      for (const pattern of page) shown.add(pattern);
    }
    assert.deepEqual(shown, new Set(earned));
  }
});
test('時計の連続運針、航路の水深、閉鎖空間の遮蔽', async () => {
  const { osakaSeconds, skyWindows } = await import('../../frontend/study/grove-scene.mjs');
  const { handAngles, sailingPosition } = await import('../../frontend/study/grove-landmarks.mjs');
  assert.equal(osakaSeconds(Date.parse('2026-05-01T15:00:00.500Z')), 0.5);
  const a = handAngles(3 * 3600 + 30 * 60);
  assert.ok(Math.abs(a.hour - (7 * Math.PI) / 12) < 1e-10);
  assert.ok(Math.abs((a.minute % (Math.PI * 2)) - Math.PI) < 1e-10);
  for (let t = 0; t < 101; t += 0.1) {
    const { water, x } = sailingPosition(t);
    assert.ok(water > 188 && x >= 811 && x <= 919);
  }
  for (const id of ['machine', 'abyss', 'volcano', 'vent', 'crystal', 'coral'])
    assert.equal(skyWindows[id], undefined);
});

test('全30面で25区画のタップ範囲が交差せず、前景と地面が定義されている', async () => {
  const { forestPlots } = await import('../../frontend/study/grove-scene.mjs');
  const { depthProfiles } = await import('../../frontend/study/grove-depth.mjs');
  const { BIOMES } = await import('../../frontend/study/grove-catalog.mjs');
  for (const { id } of BIOMES) {
    const [edge, outline] = depthProfiles[id];
    assert.match(outline, /^M0 .*1200 /);
    const plots = forestPlots(id);
    for (const p of plots) {
      assert.ok(p.y > edge && p.size < 0.7);
      for (const q of plots)
        if (p.order < q.order)
          assert.ok(Math.abs(p.x - q.x) >= 1200 * 0.076 || Math.abs(p.y - q.y) >= 800 * 0.118, id);
    }
  }
});
test('星座は遮蔽物をまたがず、収まらない場合は巡回する', async () => {
  const { starSlots } = await import('../../frontend/study/grove-depth.mjs');
  const { skyPatterns } = await import('../../frontend/study/grove-scene.mjs');
  const mask = new Uint8Array(60 * 30);
  assert.deepEqual(starSlots(mask, 60, 30), []);
  for (let i = 0; i < mask.length; i++) if (Math.abs((i % 60) - 30) > 4) mask[i] = 255;
  const slots = starSlots(mask, 60, 30);
  assert.equal(slots.length, 2);
  for (const { x, r } of slots) assert.ok(x + r <= 104 || x - r >= 140);
  assert.deepEqual(skyPatterns([1, 2, 3], 60, 2), [3, 1]);
  assert.deepEqual(skyPatterns([1], 60, 0), []);
});
