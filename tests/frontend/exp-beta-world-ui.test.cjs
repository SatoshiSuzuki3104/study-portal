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
    openNote: async () => {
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
  assert.equal(output.children.at(-1).textContent, '下書きを開きました');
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

test('EXP-beta optional DOM panels and explicit note handoff', async () => {
  const api = await import('../../frontend/expansion/world/world-ui.mjs');
  await verifyPanels(api, assert);
});
