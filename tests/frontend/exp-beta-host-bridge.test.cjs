const test = require('node:test');
const assert = require('node:assert/strict');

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

async function verifyHost(api, assert) {
  const query = { scope: 'owner', date: '2026-01-01', asOf: '2026-02-01T00:00:00Z' };
  const c = { ...query, authorized: true, generation: 1 };
  const row = {
    date: query.date,
    summary: { one: 'private diary' },
    created: '2026-01-02T00:00:00Z',
    updated: '2026-01-03T00:00:00Z',
  };
  const state = { diaryStudy: { items: { [query.date]: row } } };
  const before = JSON.stringify(state);
  const read = api.readDiaryReferences(state, query);
  assert.equal(read.records.length, 1);
  assert.equal(read.records[0].id, query.date);
  assert.equal(read.records[0].revisedAt, row.updated);
  assert.ok(!JSON.stringify(read).includes('private diary'));
  assert.equal(JSON.stringify(state), before);
  assert.equal(api.readDiaryReferences({}, query).state, 'unavailable');
  assert.equal(api.readDiaryReferences(state, { ...query, date: '2026-01-02' }).records.length, 0);
  assert.equal(api.readDiaryReferences(state, { ...query, scope: 'guest' }).state, 'unavailable');
  const loader = api.createTimelineReader({ getContext: () => c, getState: () => state });
  const snapshot = await loader(query);
  assert.equal(snapshot.complete, false);
  assert.equal(snapshot.sectionStates.diary, 'complete');
  assert.equal(snapshot.sectionStates.learning, 'unavailable');
  assert.equal(snapshot.records.length, 1);
  const full = api.createTimelineReader({
    getContext: () => c,
    getState: () => state,
    readers: Object.fromEntries(
      ['learning', 'observation', 'news'].map((kind) => [
        kind,
        async () => ({ state: 'complete', records: [] }),
      ]),
    ),
  });
  assert.equal((await full(query)).complete, true);
  c.scope = 'other';
  assert.equal((await full(query)).records.length, 0);
  c.scope = 'owner';
  const document = syntheticDocument();
  let reads = 0;
  let invalidations = 0;
  const host = api.attachWorldExpansion({
    document,
    getContext: () => c,
    controller: {
      load: async () => {
        reads++;
        return { state: 'unavailable' };
      },
      invalidate: () => invalidations++,
    },
  });
  const log = document.getElementById('world500LogContent');
  const stats = document.getElementById('world500StatsContent');
  const diary = document.getElementById('world500DiaryContent');
  assert.equal(log.children[0].id, 'exp-beta-EX02');
  assert.equal(stats.children.at(-1).id, 'exp-beta-EX06');
  assert.equal(diary.children[0].id, 'exp-beta-EX05');
  assert.equal(reads, 0);
  await log.children[0].children[0].children[1].events.click();
  assert.equal(reads, 1);
  host.refresh();
  assert.equal(invalidations, 1);
  host.dispose();
  assert.equal(invalidations, 2);
  assert.equal(log.children.length, 1);
  assert.equal(stats.children.length, 1);
  assert.equal(diary.children.length, 1);
}

test('EXP-beta host mount lifecycle and read-only diary references', async () => {
  const api = await import('../../frontend/expansion/world/host-bridge.mjs');
  await verifyHost(api, assert);
});

async function verifySingleSnapshot(createTimelineReader, assert) {
  const c = {
    scope: 'owner',
    authorized: true,
    date: '2026-01-02',
    asOf: '2026-01-03T00:00:00Z',
    generation: 1,
  };
  const state = {
    diaryStudy: {
      items: {
        [c.date]: {
          date: c.date,
          summary: { one: 'synthetic' },
          created: c.asOf,
          updated: c.asOf,
        },
      },
    },
    v15: { learning: { q: { completed: true, completedDate: c.date } } },
  };
  let reads = 0;
  const reader = createTimelineReader({
    getContext: () => c,
    getState: () => {
      reads++;
      return reads === 1 ? state : {};
    },
  });
  assert.equal(reads, 0);
  const first = await reader(c);
  assert.equal(reads, 1);
  assert.equal(first.sectionStates.diary, 'complete');
  assert.equal(first.sectionStates.learning, 'complete');
  assert.equal(first.records.length, 2);
  assert.equal(first.complete, false);
  const second = await reader(c);
  assert.equal(reads, 2);
  assert.equal(second.sectionStates.diary, 'unavailable');
  assert.equal(second.sectionStates.learning, 'unavailable');
  assert.equal(second.records.length, 0);
  const failing = createTimelineReader({
    getContext: () => c,
    getState: () => {
      throw Error('storage unavailable');
    },
  });
  const failed = await failing(c);
  assert.equal(failed.sectionStates.diary, 'unavailable');
  assert.equal(failed.sectionStates.learning, 'unavailable');
  const switched = createTimelineReader({
    getContext: () => c,
    getState: () => {
      c.generation++;
      return state;
    },
  });
  const stale = await switched(c);
  assert.equal(stale.complete, false);
  assert.equal(stale.records.length, 0);
  c.authorized = false;
  await reader(c);
  assert.equal(reads, 2);
}

test('EXP-beta reads one consistent personal snapshot per explicit timeline request', async () => {
  const { createTimelineReader } = await import('../../frontend/expansion/world/host-bridge.mjs');
  await verifySingleSnapshot(createTimelineReader, assert);
});
