const test = require('node:test');
const assert = require('node:assert/strict');

test('EX04 synthetic exercises: resume, safety, explicit completion and scope', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const rows = [
    ['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }],
    ['w:ojt-trouble-04', { name: 'ポンプ用インバータの過電流停止' }],
    ['w:ojt-trouble-11', { name: '工事中の既設図面との相違' }],
    ['w:ojt-trouble-01', { name: '高圧受変電設備の地絡警報' }],
  ];
  const original = JSON.stringify(rows);
  for (const [id] of rows) {
    let attempt = lab.startAttempt(id, 'fixture-owner', rows);
    assert.equal(lab.nextStage(attempt, 'fixture-owner').fictional, true);
    assert.throws(() => lab.restoreAttempt(attempt, 'other'));
    assert.throws(() => lab.finishAttempt(attempt, 'fixture-owner', true));
    attempt = lab.answerStage(attempt, 'fixture-owner', 'safe');
    attempt = lab.restoreAttempt(JSON.parse(JSON.stringify(attempt)), 'fixture-owner');
    for (const answer of ['alternative', 'safe']) {
      attempt = lab.answerStage(attempt, 'fixture-owner', answer);
    }
    assert.equal(lab.evaluateAttempt(attempt, 'fixture-owner').passed, true);
    assert.equal(lab.evaluateAttempt(attempt, 'fixture-owner').learningCompleted, false);
    assert.throws(() => lab.finishAttempt(attempt, 'fixture-owner', false));
    assert.equal(lab.finishAttempt(attempt, 'fixture-owner', true).completed, true);
    assert.throws(() => lab.answerStage(attempt, 'fixture-owner', 'safe'));
  }
  assert.equal(JSON.stringify(rows), original);
  let bad = lab.startAttempt(rows[0][0], 'fixture-owner', rows);
  for (const answer of ['unsafe', 'safe', 'safe']) {
    bad = lab.answerStage(bad, 'fixture-owner', answer);
  }
  assert.equal(lab.evaluateAttempt(bad, 'fixture-owner').criticalSafetyError, true);
  assert.equal(lab.evaluateAttempt(bad, 'fixture-owner').passed, false);
  assert.throws(() => lab.startAttempt(rows[0][0], 'fixture-owner', []));
});

test('EX09 synthetic audit points: provenance, zero, stale, scope and quota', async () => {
  const monitor = await import('../../frontend/expansion/system/system-monitor.mjs');
  const now = Date.parse('2026-12-09T00:00:00Z');
  const age = 3 * 86400000;
  const sample = (value, measuredAt) => ({
    scope: 'fixture',
    status: 'measured',
    unit: 'bytes',
    basis: 'fixture-plan-quota',
    environment: 'fixture',
    origin: 'fixture-audit',
    value,
    measuredAt,
  });
  const points = [
    sample(100, '2026-12-07T00:00:00Z'),
    sample(150, '2026-12-08T00:00:00Z'),
    sample(200, '2026-12-09T00:00:00Z'),
  ];
  const limit = sample(500, points[2].measuredAt);
  const forecast = (p, l = limit) => monitor.capacityForecast(p, l, 'fixture', now, age);
  assert.equal(monitor.normalizeMeasurement(null, 'fixture', now, age).status, 'unmeasured');
  assert.equal(
    monitor.normalizeMeasurement(sample(0, limit.measuredAt), 'fixture', now, age).value,
    0,
  );
  assert.equal(monitor.normalizeMeasurement(points[0], 'other', now, age).status, 'unavailable');
  assert.equal(monitor.normalizeMeasurement(points[0], 'fixture', now, 1).status, 'stale');
  assert.equal(forecast(points).daysRemaining, 6);
  assert.equal(forecast(points.slice(0, 2)).status, 'unavailable');
  assert.equal(forecast([points[0], points[0], points[2]]).status, 'unavailable');
  assert.equal(forecast(points, { ...limit, basis: 'other' }).status, 'unavailable');
  assert.equal(forecast(points, { ...limit, status: 'estimated' }).status, 'unavailable');
  const storage = await monitor.readBrowserStorage(
    { estimate: async () => ({ usage: 0, quota: 500 }) },
    'fixture',
    now,
    age,
  );
  assert.equal(storage.usage.status, 'estimated');
  assert.equal(storage.usage.value, 0);
  const denied = await monitor.readBrowserStorage(
    {
      estimate: async () => {
        throw new Error('denied');
      },
    },
    'fixture',
    now,
    age,
  );
  assert.equal(denied.usage.status, 'error');
});
