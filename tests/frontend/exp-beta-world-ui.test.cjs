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
    inputVersion: 'sha256:' + String(i + 1).repeat(64),
  }));
  result.series = references.map(
    ({ metricId, sourceId, location, unit, timeBasis, aggregation, origin, inputVersion }) => ({
      metricId,
      sourceId,
      location,
      unit,
      timeBasis,
      aggregation,
      origin,
      inputVersion,
    }),
  );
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
  const failure = {
    save: async () => {
      throw Error('storage');
    },
  };
  assert.equal((await api.saveResearchResult({ ...input, repository: failure })).state, 'error');
  const badRefs = request.references.map((ref) => ({ ...ref, missingRate: 0.1 }));
  assert.throws(() =>
    api.researchNoteInput({ ...request, result, scope: 'owner', references: badRefs }),
  );
}

test('EXP-beta research bridge with synthetic repository', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  await verifyBridge(api, assert);
});

function syntheticRoot() {
  const document = {
    createElement(tag) {
      return {
        tag,
        ownerDocument: document,
        children: [],
        events: {},
        textContent: '',
        append(...nodes) {
          this.children.push(...nodes);
        },
        replaceChildren(...nodes) {
          this.children = nodes;
        },
        setAttribute() {},
        addEventListener(name, callback) {
          this.events[name] = callback;
        },
      };
    },
  };
  return document.createElement('div');
}

async function verifyPanels(api, assert) {
  const { result, context } = makeFixture();
  let active = { ...context };
  let reads = 0;
  let saves = 0;
  const root = syntheticRoot();
  const mount = api.mountWorldExpansion(root, 'EX06', {
    getContext: () => active,
    load: async () => {
      reads++;
      return result;
    },
    saveNote: async () => {
      saves++;
      return { state: 'ready' };
    },
  });
  assert.equal(reads, 0);
  const details = root.children[0];
  assert.equal(details.tag, 'details');
  await details.children[1].events.click();
  assert.equal(reads, 1);
  const output = details.children[2];
  assert.ok(output.children.some((node) => node.textContent.includes('Pearson')));
  const save = output.children.find((node) => node.tag === 'button');
  assert.equal(saves, 0);
  await save.events.click();
  assert.equal(saves, 1);
  assert.equal(output.children.at(-1).textContent, '保存済み');
  active.scope = 'other';
  await save.events.click();
  assert.equal(saves, 1);
  mount.refresh();
  assert.equal(root.children[0].children[2].children.length, 0);
  mount.dispose();
  assert.equal(root.children.length, 0);
  const delayed = syntheticRoot();
  let resolve;
  const waiting = api.mountWorldExpansion(delayed, 'EX02', {
    getContext: () => active,
    load: () => new Promise((done) => (resolve = done)),
  });
  const old = delayed.children[0];
  const pending = old.children[1].events.click();
  active.date = '2026-01-02';
  waiting.refresh();
  resolve({ state: 'ready' });
  await pending;
  assert.equal(delayed.children[0].children[2].children.length, 0);
  waiting.dispose();
}

test('EXP-beta optional DOM panels and explicit save', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  await verifyPanels(api, assert);
});

async function verifyBinding(api, assert, makeRepository, makeStorage) {
  const { result, context, request } = makeFixture();
  for (const field of [
    'metricId',
    'sourceId',
    'location',
    'unit',
    'timeBasis',
    'aggregation',
    'origin',
  ]) {
    const refs = request.references.map((ref, i) => (i ? ref : { ...ref, [field]: 'different' }));
    assert.throws(() =>
      api.researchNoteInput({ ...request, result, scope: context.scope, references: refs }),
    );
  }
  assert.throws(() =>
    api.researchNoteInput({
      ...request,
      result: { ...result, series: undefined },
      scope: context.scope,
    }),
  );
  if (!makeRepository || !makeStorage) return;
  let owner = context.scope;
  let state = { unrelated: { keep: true } };
  let writes = 0;
  const storage = makeStorage({
    field: 'fixtureNotes',
    activeScope: () => owner,
    readState: async () => state,
    compareAndSwapState: async (scope, before, after) => {
      if (scope !== owner || JSON.stringify(before) !== JSON.stringify(state)) return false;
      state = after;
      writes++;
      return true;
    },
  });
  const repo = makeRepository({ scope: owner, activeScope: () => owner, ...storage });
  const input = {
    context,
    result,
    request,
    repository: repo,
    getContext: () => ({ ...context, scope: owner }),
  };
  assert.equal((await api.saveResearchResult(input)).state, 'ready');
  assert.equal((await api.saveResearchResult(input)).state, 'ready');
  assert.equal(writes, 1);
  const restored = makeRepository({ scope: owner, activeScope: () => owner, ...storage });
  const notes = await restored.list();
  assert.equal(notes.length, 1);
  assert.equal(notes[0].revision, 1);
  assert.equal(notes[0].references[0].sourceId, result.series[0].sourceId);
  assert.equal(notes[0].references[1].metricId, result.series[1].metricId);
  assert.equal(state.unrelated.keep, true);
  assert.equal(
    (await api.saveResearchResult({ ...input, request: { ...request, operationId: 'other' } }))
      .state,
    'error',
  );
  assert.equal(writes, 1);
  owner = 'other';
  assert.equal((await api.saveResearchResult(input)).state, 'unavailable');
  assert.equal(writes, 1);
}

test('EXP-beta rejects references that differ from the analyzed series', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  await verifyBinding(api, assert);
});

test('EXP-beta note version must match analyzed input', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  const { result, context, request } = makeFixture();
  assert.equal(
    api.researchNoteInput({ ...request, result, scope: context.scope }).references[0].inputVersion,
    result.series[0].inputVersion,
  );
  for (const inputVersion of [null, '', 'sha256:' + 'f'.repeat(64), 'SHA256:' + '1'.repeat(64)]) {
    assert.throws(() =>
      api.researchNoteInput({
        ...request,
        result,
        scope: context.scope,
        references: [{ ...request.references[0], inputVersion }, request.references[1]],
      }),
    );
  }
});
