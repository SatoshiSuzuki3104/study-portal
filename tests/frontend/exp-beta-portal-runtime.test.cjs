const test = require('node:test');
const assert = require('node:assert/strict');

function verifyAccess(api, assert) {
  const owner = 'techStudyPortal.v2.account.synthetic.owner';
  let date = '2026-01-01';
  let pending = 0;
  let fault = null;
  let reads = 0;
  let currentScope = owner;
  const state = { diaryStudy: { items: {} }, v15: { learning: {} } };
  const db = {
    ready: true,
    get fault() {
      return fault;
    },
    stats: () => ({ pending }),
    read: (key) => {
      reads++;
      return key === currentScope ? { state } : null;
    },
  };
  const access = api.createPortalAccess({
    account: {
      owner: () => (!fault && !pending ? currentScope : null),
      read: (scope) => db.read(scope)?.state,
    },
    getDate: () => date,
    now: () => Date.parse('2026-01-03T00:00:00Z'),
  });
  assert.equal(access.getContext(), null);
  assert.equal(reads, 0);
  access.refresh();
  const first = access.getContext();
  assert.equal(first.scope, owner);
  assert.equal(first.date, date);
  assert.equal(access.getState(), state);
  pending = 1;
  assert.equal(access.getContext(), null);
  assert.equal(access.getState(), null);
  pending = 0;
  currentScope = 'techStudyPortal.v2.account.synthetic.other';
  assert.equal(access.getState(), null);
  access.refresh();
  assert.equal(access.getContext().scope, currentScope);
  assert.ok(access.getContext().generation > first.generation);
  date = '2026-01-02';
  assert.equal(access.getContext(), null);
  access.refresh();
  assert.equal(access.getContext().date, date);
  fault = Error('storage');
  assert.equal(access.getState(), null);
  fault = null;
  currentScope = 'guest';
  access.refresh();
  assert.equal(access.getContext(), null);
  currentScope = owner;
  access.refresh();
  access.clear();
  assert.equal(access.getState(), null);
  let snapshot = {
    date,
    loaded: true,
    loadedAt: '2026-01-02T00:00:00Z',
    rows: [],
  };
  const read = api.createCurrentObservationReader(() => snapshot);
  const q = { date, asOf: '2026-01-03T00:00:00Z' };
  assert.equal(read(q).coverage, 'representative-cache');
  assert.equal(read({ ...q, date: '2026-01-01' }), null);
  snapshot = { ...snapshot, loaded: false };
  assert.equal(read(q), null);
  snapshot = { ...snapshot, loaded: true, loadedAt: '2026-01-04T00:00:00Z' };
  assert.equal(read(q), null);
}

test('EXP-beta portal access and current observation coverage', async () => {
  const api = await import('../../frontend/expansion/world/portal-runtime.mjs');
  verifyAccess(api, assert);
});

function syntheticDocument() {
  const nodes = new Map();
  const document = {
    getElementById: (id) => nodes.get(id) ?? null,
    createElement(tag) {
      return {
        tag,
        ownerDocument: document,
        children: [],
        textContent: '',
        events: {},
        append(...children) {
          for (const child of children) child.parent = this;
          this.children.push(...children);
        },
        prepend(child) {
          child.parent = this;
          this.children.unshift(child);
        },
        replaceChildren(...children) {
          this.children = [];
          this.append(...children);
        },
        remove() {
          if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this);
        },
        setAttribute() {},
        addEventListener(name, callback) {
          this.events[name] = callback;
        },
      };
    },
  };
  for (const id of ['world500LogContent', 'world500StatsContent', 'world500DiaryContent']) {
    const node = document.createElement('div');
    node.append(document.createElement('existing'));
    nodes.set(id, node);
  }
  return document;
}

async function verifyRuntime(installPortalExpansion, assert) {
  const document = syntheticDocument();
  let owner = 'techStudyPortal.v2.account.synthetic.owner';
  let day = '2026-01-01';
  let pending = 0;
  let snapshotReads = 0;
  let listeners = new Map();
  const state = {
    diaryStudy: {
      items: {
        '2026-01-01': {
          date: '2026-01-01',
          summary: { one: 'private fixture' },
          created: '2026-01-01T12:00:00Z',
          updated: '2026-01-01T12:00:00Z',
        },
      },
    },
    v15: { learning: {} },
  };
  const db = {
    ready: true,
    stats: () => ({ pending }),
    read: (scope) => ({ state: scope === owner ? state : null }),
  };
  const runtime = installPortalExpansion({
    document,
    account: { owner: () => (pending ? null : owner), read: (scope) => db.read(scope)?.state },
    getDate: () => day,
    now: () => Date.parse('2026-01-03T00:00:00Z'),
    catalog: { metrics: [] },
    readCurrent: () => {
      snapshotReads++;
      return null;
    },
  });
  const pane = document.getElementById('world500DiaryContent');
  const root = pane.children[0];
  const details = () => root.children[0];
  const output = () => details().children[2];
  assert.equal(snapshotReads, 0);
  assert.equal(runtime.summary('EX05'), null);
  await details().children[1].events.click();
  assert.equal(snapshotReads, 1);
  assert.ok(output().children.some((node) => node.textContent === '1件'));
  assert.ok(
    !JSON.stringify(output().children.map((node) => node.textContent)).includes('private fixture'),
  );
  assert.equal(runtime.summary('EX05').state, 'unavailable');
  owner = 'techStudyPortal.v2.account.synthetic.other';
  runtime.refresh();
  assert.equal(output().children.length, 0);
  assert.equal(runtime.summary('EX05'), null);
  day = '2026-01-02';
  runtime.refresh();
  assert.equal(output().children.length, 0);
  pending = 1;
  await details().children[1].events.click();
  assert.equal(snapshotReads, 1);
  assert.equal(output().children[0].textContent, '未接続・利用不可');
  pending = 0;
  await details().children[1].events.click();
  assert.equal(snapshotReads, 1);
  runtime.refresh();
  await details().children[1].events.click();
  assert.equal(snapshotReads, 2);
  runtime.dispose();
  assert.equal(pane.children.length, 1);
  runtime.refresh();
  assert.equal(pane.children.length, 1);
}

test('EXP-beta portal runtime mounts, invalidates and disposes without automatic observation IO', async () => {
  const { installPortalExpansion } =
    await import('../../frontend/expansion/world/portal-runtime.mjs');
  await verifyRuntime(installPortalExpansion, assert);
});
