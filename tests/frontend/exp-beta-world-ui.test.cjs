const test = require('node:test');
const assert = require('node:assert/strict');

function makeFixture() {
  const result = {
    state: 'ready',
    interpretation: 'association-not-causation',
    r: -1,
    n: 30,
    start: '2026-01-01',
    end: '2026-01-30',
    units: ['C', 'kW'],
    uncertainty: 'synthetic',
    confounders: ['weekday'],
  };
  const context = { authorized: true, scope: 'owner', date: result.end, generation: 1 };
  const references = result.units.map((unit, i) => ({
    kind: 'observation',
    id: 'synthetic-' + i,
    scope: 'public',
    metricId: 'synthetic-' + i,
    sourceId: 'synthetic',
    location: 'synthetic',
    unit,
    timeBasis: 'JST',
    aggregation: 'daily',
    origin: 'synthetic',
    dataType: 'OBS',
    start: result.start,
    end: result.end,
    quality: 'verified',
    missingRate: 0,
  }));
  const request = {
    id: 'note-1',
    theme: 'synthetic study',
    references,
    analysisVersion: 'test',
    operationId: 'operation-1',
    expectedRevision: 0,
    now: '2026-02-01T00:00:00Z',
  };
  return { result, context, request };
}

async function verifyBridge(api, assert, makeRepository) {
  const { result, context, request } = makeFixture();
  let active = context;
  let saved;
  let writes = 0;
  const repository = makeRepository
    ? makeRepository({
        scope: context.scope,
        read: async () => saved ?? null,
        compareAndSwap: async (scope, version, next) => {
          if (scope !== active.scope || version !== (saved?.version ?? 0)) return false;
          saved = next;
          writes++;
          return true;
        },
        activeScope: () => active.scope,
      })
    : {
        save: async (note) => {
          if (!saved) writes++;
          saved = { ...note, revision: 1 };
          return saved;
        },
      };
  const input = { context, result, request, repository, getContext: () => active };
  const note = api.researchNoteInput({ ...request, result, scope: context.scope });
  assert.equal(note.references.length, 2);
  assert.ok(note.result.includes('相関は因果を示さない'));
  assert.equal((await api.saveResearchResult(input)).state, 'ready');
  assert.equal((await api.saveResearchResult(input)).state, 'ready');
  assert.equal(writes, 1);
  assert.equal((await api.saveResearchResult({ ...input, repository: null })).state, 'unavailable');
  active = { ...context, scope: 'other' };
  assert.equal((await api.saveResearchResult(input)).state, 'unavailable');
  active = context;
  const failure = { save: async () => { throw Error('storage'); } };
  assert.equal((await api.saveResearchResult({ ...input, repository: failure })).state, 'error');
  const badRefs = request.references.map((ref) => ({ ...ref, missingRate: 0.1 }));
  assert.throws(() => api.researchNoteInput({ ...request, result, scope: 'owner', references: badRefs }));
}

test('EXP-beta research bridge with synthetic repository', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  await verifyBridge(api, assert);
});
