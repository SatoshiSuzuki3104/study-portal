const test = require('node:test');
const assert = require('node:assert/strict');
const modules = import('../../frontend/study/grove-log.mjs');
const at = Date.parse('2028-02-29T04:00:00+09:00');
const scope = 'synthetic';
function study(ms) {
  return { id: 'lesson', mode: 'nexus', start: at - ms, end: at, review: false };
}
function workout(i) {
  return { id: 'event' + i, at: at + i, amount: 10, unit: '回', kind: 'スクワット' };
}
test('confirmed thresholds, preview, lifetime retention and backup replay', async () => {
  const { TREE_MS, syncTrees, restoreGrove, emptyGrove } = await modules;
  const saved = { sessions: [study(TREE_MS - 1000)], active: { start: at - 50000 } };
  syncTrees(saved, scope, at);
  assert.equal(saved.groveLog.plants.length, 0);
  saved.sessions = [study(TREE_MS)];
  syncTrees(saved, scope, at - 1);
  assert.equal(saved.groveLog.plants.length, 0);
  syncTrees(saved, scope, at);
  assert.equal(saved.groveLog.plants.length, 1);
  saved.sessions = [study(25 * TREE_MS)];
  syncTrees(saved, scope, at);
  const before = structuredClone(saved.groveLog);
  assert.equal(before.plants.length, 25);
  saved.sessions = [{ ...study(1000), revisions: saved.sessions }];
  syncTrees(saved, scope, at);
  assert.deepEqual(saved.groveLog, before);
  const target = { sessions: saved.sessions, groveLog: emptyGrove() };
  for (let i = 0; i < 2; i++) restoreGrove(target, saved, scope, at);
  assert.deepEqual(target.groveLog, before);
  assert.throws(() =>
    restoreGrove(
      target,
      { groveLog: { ...before, plants: [...before.plants, ...before.plants] } },
      scope,
      at,
    ),
  );
});
test('daily limit preserves real logs; repeated ID and restore do not reroll animals', async () => {
  const { logExercise, emptyGrove, restoreGrove } = await modules;
  const game = emptyGrove();
  const record = { groveLog: game };
  for (let i = 0; i < 4; i++) logExercise(record, scope, workout(i), at + 4);
  logExercise(record, scope, workout(0), at + 4);
  assert.equal(game.workouts.length, 4);
  assert.equal(game.workouts.filter((w) => w.animal).length, 3);
  assert.throws(() => logExercise(record, scope, workout(7), at));
  assert.throws(() => logExercise(record, scope, { ...workout(7), amount: 0 }, at + 10));
  const saved = { sessions: [] };
  for (let i = 0; i < 2; i++) restoreGrove(saved, { groveLog: game }, scope, at + 4);
  assert.deepEqual(saved.groveLog, game);
});
test('diary uses JST 04:00 and keeps workout counts separate from animals', async () => {
  const { TREE_MS, syncTrees, logExercise, dailyLog } = await modules;
  const saved = { sessions: [{ ...study(TREE_MS), end: at + 1000 }] };
  syncTrees(saved, scope, at + 1000);
  for (let i = 0; i < 4; i++) logExercise(saved, scope, workout(i), at + 4);
  const days = dailyLog(saved);
  assert.equal(days.get('2028-02-28').ms, TREE_MS);
  const today = days.get('2028-02-29');
  assert.equal(today.ms, 1000);
  assert.equal(today.workouts, 4);
  assert.equal(today.animals.length, 3);
  assert.equal(today.plants, 1);
  assert.equal(today.discoveries.length, 1);
});
test('real timer and exercise share the ecosystem; restored discoveries grant no second credit', async () => {
  const { enqueueGroveStudy, claimGroveStudy } = await import('../../frontend/study/grove-mvp.mjs');
  const { TREE_MS, collection, syncTrees, restoreGrove, logExercise } = await modules;
  const source = { sessions: [study(TREE_MS)] };
  enqueueGroveStudy(source, 'lesson');
  claimGroveStudy(source, scope, 'test', at);
  logExercise(source, scope, workout(0), at);
  syncTrees(source, scope, at);
  assert.equal(source.grove.ecosystem.animals.length, 1);
  assert.equal(source.groveLog.workouts.length, 1);
  assert.equal(source.groveLog.plants.length, 0);
  const restored = { sessions: source.sessions };
  for (let i = 0; i < 2; i++) {
    restoreGrove(restored, source, scope, at);
    syncTrees(restored, scope, at);
  }
  assert.deepEqual(
    collection(restored.groveLog),
    collection(source.groveLog, source.grove.ecosystem),
  );
  assert.equal(restored.grove, undefined);
});
