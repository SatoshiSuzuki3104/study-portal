const test = require('node:test');
const assert = require('node:assert/strict');

function verifyLearning(api, foundation, assert) {
  const query = { scope: 'owner', date: '2026-01-02', asOf: '2026-01-03T00:00:00Z' };
  const state = {
    v15: {
      learning: {
        'test|0|2026|1': { completed: true, completedDate: query.date },
        'test|0|2026|2': { completed: false, completedDate: null, checked: true },
        'test|0|2026|3': { completed: true, completedDate: '2026-01-01' },
        'test|0|2026|4': { checked: true, checkedDate: query.date },
      },
    },
    dailyActivity: { view: { kind: 'open', time: query.asOf } },
  };
  const original = JSON.stringify(state);
  const read = api.readLearningReferences(state, query);
  assert.equal(read.state, 'complete');
  assert.equal(read.records.length, 1);
  assert.equal(read.records[0].id, 'test|0|2026|1');
  assert.equal(read.records[0].acquiredAt, null);
  assert.equal(read.records[0].timePrecision, 'date');
  assert.equal(JSON.stringify(state), original);
  const run = (records) =>
    foundation.timeMachineFoundation({ ...query, currentScope: query.scope, records });
  const timeline = run(read.records);
  assert.equal(timeline.state, 'ready');
  assert.equal(timeline.sections.learning.length, 1);
  assert.equal(timeline.sections.learning[0].acquiredAt, null);
  assert.equal(timeline.sections.learning[0].timePrecision, 'date');
  assert.equal(run([{ ...read.records[0], confirmed: false }]).state, 'empty');
  assert.equal(run([{ ...read.records[0], acquiredAt: query.asOf }]).state, 'empty');
  assert.equal(run([{ ...read.records[0], timePrecision: undefined }]).state, 'empty');
  assert.equal(api.readLearningReferences({}, query).state, 'unavailable');
  assert.equal(
    api.readLearningReferences(state, { ...query, scope: 'guest' }).state,
    'unavailable',
  );
  assert.equal(
    api.readLearningReferences(state, { ...query, date: '2026-01-04' }).state,
    'unavailable',
  );
  state.v15.learning.unknown = { completed: true };
  assert.equal(api.readLearningReferences(state, query).state, 'unavailable');
  delete state.v15.learning.unknown;
  state.v15.learning['test|0|2026|1'].completed = false;
  assert.equal(api.readLearningReferences(state, query).records.length, 0);
}

test('EXP-beta explicit qualification completion dates without invented timestamps', async () => {
  const api = await import('../../frontend/expansion/world/host-bridge.mjs');
  const foundation = await import('../../frontend/expansion/world/foundation.mjs');
  verifyLearning(api, foundation, assert);
});

test('EXP-beta qualification-only snapshot never claims complete history', async () => {
  const { createTimelineReader } = await import('../../frontend/expansion/world/host-bridge.mjs');
  const c = {
    authorized: true,
    scope: 'owner',
    date: '2026-01-02',
    asOf: '2026-01-03T00:00:00Z',
    generation: 1,
  };
  const reader = createTimelineReader({
    getContext: () => c,
    getState: () => ({ diaryStudy: { items: {} }, v15: { learning: {} } }),
    readers: {
      observation: async () => ({ state: 'complete', records: [] }),
      news: async () => ({ state: 'complete', records: [] }),
    },
  });
  const snapshot = await reader(c);
  assert.equal(snapshot.complete, false);
  assert.equal(snapshot.learningCoverage, 'current-qualification-completions');
  assert.equal(snapshot.sectionStates.learning, 'complete');
});
