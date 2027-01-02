const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const cloud = fs.readFileSync('cloud.js', 'utf8');
const entry = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
const difficulty = entry.match(/^const difficultyColors = .*;$/m)[0];
const merge = vm.runInNewContext(
  [
    difficulty,
    cloud.slice(cloud.indexOf('  const clone'), cloud.indexOf('  function clean(')),
    cloud.slice(cloud.indexOf('  function birdEntry('), cloud.indexOf('  function showConflict(')),
    'merge',
  ].join('\n'),
  { epoch: () => '' },
);
const all = ['基礎', '応用', '難問', '未分類'];
const select = (levels = all, excluded = []) => ({ levels, excluded });

test('first-time review preferences merge with both independent learning edits', () => {
  const base = { records: { existing: { status: 'review' } } };
  const local = {
    records: { ...base.records, local: { status: 'done' } },
    homeReviewFilters: select(all.slice(1)),
  };
  const remote = {
    records: { ...base.records, remote: { status: 'done' } },
    homeReviewFilters: select(all, ['sekoP']),
  };
  const conflicts = [];
  const result = merge(base, local, remote, [], conflicts);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    records: { ...local.records, remote: { status: 'done' } },
    homeReviewFilters: select(all.slice(1), ['sekoP']),
  });
});

test('empty selections survive and real learning conflicts still require a choice', () => {
  const base = { records: { existing: { status: 'review' } }, homeReviewFilters: select() };
  const local = { records: { existing: { status: 'done' } }, homeReviewFilters: select([]) };
  const remote = {
    records: { existing: { status: 'new' } },
    homeReviewFilters: select(all.slice(1), ['sekoP']),
  };
  const conflicts = [];
  const result = merge(base, local, remote, [], conflicts);
  assert.deepEqual(JSON.parse(JSON.stringify(result.homeReviewFilters)), select([], ['sekoP']));
  assert.deepEqual(
    conflicts.map((item) => item.id),
    ['["records","existing","status"]'],
  );
});

test('concurrent review navigation keeps the latest position paired with its seed', () => {
  const first = { seed: 11, position: 4, updated: 101 };
  const last = { seed: 12, position: 8, updated: 102 };
  for (const [local, remote] of [
    [first, last],
    [last, first],
  ]) {
    const items = [];
    const result = merge(undefined, local, remote, ['homeReviewProgress'], items);
    assert.deepEqual(JSON.parse(JSON.stringify(result)), last);
    assert.deepEqual(items, []);
  }
});

test('different review modes keep the winning cursor and both learning edits', () => {
  const base = { homeReviewMode: 'due', records: {} };
  const local = {
    homeReviewMode: 'all',
    homeReviewProgress: { seed: 101, position: 4, updated: 1001 },
    records: { local: { status: 'done' } },
  };
  const remote = {
    homeReviewMode: 'retry',
    homeReviewProgress: { seed: 102, position: 5, updated: 1002 },
    records: { remote: { status: 'done' } },
  };
  const conflicts = [];
  const result = merge(base, local, remote, [], conflicts);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    ...remote,
    records: { ...local.records, ...remote.records },
  });

  // A device navigating the old mode must not contribute its cursor to a newly selected mode.
  const oldModeWithLaterPosition = { ...remote, homeReviewMode: base.homeReviewMode };
  const resultAfterModeChange = merge(base, local, oldModeWithLaterPosition, [], conflicts);
  assert.equal(resultAfterModeChange.homeReviewMode, local.homeReviewMode);
  assert.deepEqual(
    JSON.parse(JSON.stringify(resultAfterModeChange.homeReviewProgress)),
    local.homeReviewProgress,
  );
  assert.deepEqual(conflicts, []);
});

test('a filter edit takes its own cursor over navigation in the previous deck', () => {
  const base = {
    homeReviewMode: 'due',
    homeReviewFilters: select(),
    homeReviewProgress: { seed: 5, position: 1, updated: 100 },
    records: {},
  };
  const filtered = {
    ...base,
    homeReviewFilters: select(all.slice(1)),
    homeReviewProgress: { seed: 6, position: 0, revealed: null, updated: 200 },
    records: { left: { status: 'done' } },
  };
  const moved = {
    ...base,
    homeReviewProgress: { seed: 5, position: 54321, revealed: 'previous-deck', updated: 300 },
    records: { right: { status: 'done' } },
  };
  for (const [local, remote] of [
    [filtered, moved],
    [moved, filtered],
  ]) {
    const conflicts = [];
    const merged = JSON.parse(JSON.stringify(merge(base, local, remote, [], conflicts)));
    assert.deepEqual(conflicts, []);
    assert.deepEqual(merged.homeReviewFilters, filtered.homeReviewFilters);
    assert.deepEqual(merged.homeReviewProgress, filtered.homeReviewProgress);
    assert.deepEqual(merged.records, { ...filtered.records, ...moved.records });
  }
});

test('independently edited review filters keep both changes and start the combined deck fresh', () => {
  const base = { homeReviewMode: 'due', homeReviewFilters: select(), records: {} };
  const local = {
    ...base,
    homeReviewFilters: select(all.slice(1)),
    homeReviewProgress: { seed: 6, position: 25, revealed: 'left', updated: 200 },
    records: { left: { status: 'done' } },
  };
  const remote = {
    ...base,
    homeReviewFilters: select(all, ['sekoP']),
    homeReviewProgress: { seed: 7, position: 49, revealed: 'right', updated: 300 },
    records: { right: { status: 'done' } },
  };
  for (const [first, second] of [
    [local, remote],
    [remote, local],
  ]) {
    const conflicts = [];
    const merged = JSON.parse(JSON.stringify(merge(base, first, second, [], conflicts)));
    assert.deepEqual(conflicts, []);
    assert.deepEqual(merged.homeReviewFilters, select(all.slice(1), ['sekoP']));
    assert.equal(merged.homeReviewProgress, undefined);
    assert.deepEqual(merged.records, { ...local.records, ...remote.records });
  }
});

test('card views converge by device and review events survive repeated sync', () => {
  const snapshot = (viewCounts, cardReviews) => ({
    v15: { sp32: { cards: { sample: { viewCounts } }, cardReviews } },
  });
  const shared = { common: { key: 'sample', correct: true } };
  const pc = { pc: { key: 'sample', correct: false } };
  const phone = { phone: { key: 'sample', correct: true } };
  const base = snapshot({ same: 0 }, shared);
  const left = snapshot({ same: 4, phone: 2 }, { ...shared, ...phone });
  const right = snapshot({ same: 1, pc: 3 }, { ...shared, ...pc });
  const expected = snapshot({ same: 4, phone: 2, pc: 3 }, { ...shared, ...phone, ...pc });
  for (const [a, b] of [
    [left, right],
    [right, left],
    [expected, right],
  ]) {
    const conflicts = [];
    const result = merge(base, a, b, [], conflicts);
    assert.deepEqual(conflicts, []);
    assert.deepEqual(JSON.parse(JSON.stringify(result)), expected);
  }
});

test('invalid counters, deletion conflicts and unrelated fields still require a choice', () => {
  const path = ['v15', 'sp32', 'cards', 'sample', 'viewCounts', 'device'];
  for (const value of [undefined, -1, 1.5, '1', Number.MAX_SAFE_INTEGER + 1]) {
    const conflicts = [];
    merge(2, 4, value, path, conflicts);
    assert.equal(conflicts.length, 1);
  }
  const conflicts = [];
  merge(0, 4, 1, ['v15', 'sp32', 'cards', 'sample', 'answer', 'device'], conflicts);
  assert.equal(conflicts.length, 1);
});

test('first exam sync merges independent attempts and keeps a deletion over an old device copy', () => {
  const exam = { id: 'old', year: 2025, qualification: 'met', passed: false };
  const desktop = { examHistory: { 'exam:old': null, 'exam:a': { ...exam, id: 'a' } } };
  const phone = { examHistory: { 'exam:old': exam, 'exam:b': { ...exam, id: 'b', passed: true } } };
  for (const [local, remote] of [
    [desktop, phone],
    [phone, desktop],
  ]) {
    const conflicts = [];
    const result = merge({}, local, remote, [], conflicts);
    assert.deepEqual(conflicts, []);
    assert.equal(result.examHistory['exam:old'], null);
    assert.equal(result.examHistory['exam:a'].passed, false);
    assert.equal(result.examHistory['exam:b'].passed, true);
  }
});

test('bird sightings add by immutable ID across devices, even when an older snapshot omits them', () => {
  const event = (id, species, foundAt) => ({ id, species, foundAt });
  const shared = event('shared', 'woodcock', 10);
  const base = { records: {}, birdSightings: { 'bird:shared': shared } };
  const left = {
    records: { left: { note: 'local' } },
    birdSightings: {
      'bird:shared': event('shared', 'woodcock', 20),
      'bird:left': event('left', 'kingfisher', 30),
    },
  };
  const right = {
    records: { right: { note: 'remote' } },
    birdSightings: {
      'bird:right': event('right', 'shoebill', 40),
    },
  };
  const expected = {
    records: { ...left.records, ...right.records },
    birdSightings: {
      'bird:shared': shared,
      'bird:left': left.birdSightings['bird:left'],
      'bird:right': right.birdSightings['bird:right'],
    },
  };
  for (const [a, b] of [
    [left, right],
    [right, left],
    [expected, right],
  ]) {
    const conflicts = [];
    const result = JSON.parse(JSON.stringify(merge(base, a, b, [], conflicts)));
    assert.deepEqual(result, expected);
    assert.deepEqual(conflicts, []);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(merge(base, base, { records: {} }, [], []))), base);
});

test('a colliding bird ID with different species remains an explicit conflict', () => {
  const a = { birdSightings: { 'bird:same': { id: 'same', species: 'tit', foundAt: 10 } } };
  const b = { birdSightings: { 'bird:same': { id: 'same', species: 'kingfisher', foundAt: 20 } } };
  const conflicts = [];
  merge({}, a, b, [], conflicts);
  assert.equal(conflicts.length, 1);
  const result = merge({}, a, b, [], [], { [conflicts[0].id]: 'remote' });
  assert.equal(result.birdSightings['bird:same'].species, 'kingfisher');
});

test('timer edits on both devices require a whole-record choice', () => {
  const payload = (start, end) => ({ timerHistory: { 'session:id': { start, end } } });
  const conflicts = [];
  merge(payload(1, 4), payload(3, 4), payload(1, 2), [], conflicts);
  assert.deepEqual(
    conflicts.map((row) => row.id),
    ['["timerHistory","session:id"]'],
  );
});

test('offline timer forks survive reconnect while older copies cannot undo a correction', async () => {
  const state = {};
  const publish = vm.runInNewContext(
    [
      cloud.slice(cloud.indexOf('  const clone'), cloud.indexOf('  function clean(')),
      cloud.slice(
        cloud.indexOf('  function canSyncStudy('),
        cloud.indexOf('  // Publish only immutable exam results.'),
      ),
      'window.portalTimerHistory',
    ].join('\n'),
    {
      window: {},
      state,
      accountKey: 'A',
      expOwner: () => true,
      restoreInFlight: false,
      rendering: false,
      busy: true,
      store() {},
    },
  );
  const original = {
    id: 'x',
    mode: 'manual',
    subject: 'original',
    start: 1,
    end: 100,
    review: false,
    qualification: 'met',
  };
  const revision = ({ id, mode, revisions, ...data }) => ({ ...data, changedAt: 101 });
  const phone = { ...original, subject: 'phone', revisions: [revision(original)] };
  const desktop = { ...phone, subject: 'desktop' };
  const later = {
    ...desktop,
    subject: 'later',
    revisions: [...desktop.revisions, revision(desktop)],
  };
  assert.equal(publish('B', [phone]), null);
  publish('A', [phone]);
  assert.equal(publish('A', [original])[0].subject, 'phone');
  for (const local of [desktop, later]) {
    const pairs = [];
    const rows = publish('A', [local], (left, right) => pairs.push([left.subject, right.subject]));
    assert.deepEqual(pairs, [[local.subject, 'phone']]);
    assert.equal(rows[0].subject, 'phone');
    assert.throws(() => publish('A', [local]), /競合/);
  }
  const core = await import('../../frontend/study/roadmap-core.mjs');
  for (const choice of ['local', 'shared']) {
    state.timerHistory = {};
    publish('A', [phone]);
    const resolved = core.resolveTimerConflict(
      { local: desktop, shared: phone },
      choice,
      ['met'],
      200,
    );
    publish('A', [resolved]);
    const other = { ...desktop, revisions: [{ ...revision(original), changedAt: 102 }] };
    for (const copy of [
      resolved,
      core.resolveTimerConflict({ local: other, shared: resolved }, choice, ['met'], 201),
    ]) {
      const ledger = core.emptyLedger();
      core.mergeBackup(
        ledger,
        JSON.parse(JSON.stringify({ ...core.emptyLedger(), sessions: [copy] })),
        ['met'],
        202,
      );
      publish('A', ledger.sessions);
      for (let i = 0; i < 4; i++) {
        state.timerHistory = JSON.parse(JSON.stringify(state.timerHistory));
        assert.deepEqual(core.timerRecord(publish('A', [desktop, phone])[0]), copy);
      }
      assert.throws(() => publish('A', [later]), /競合/);
      if (copy === resolved) assert.throws(() => publish('A', [other]), /競合/);
      else assert.deepEqual(core.timerRecord(publish('A', [other])[0]), copy);
      assert.equal(publish('B', [copy]), null);
    }
  }
});

test('ordinary account merge cannot resurrect or roll back an older forest', () => {
  const stale = { groveReplica: { revision: 1 }, other: 2 };
  const fresh = { groveReplica: { revision: 3 } };
  assert.equal(merge(fresh, stale, fresh).groveReplica.revision, 3);
  assert.equal(merge({}, stale, {}).groveReplica, undefined);
  assert.equal(merge(fresh, stale, fresh).other, 2);
});

test('forest transport preserves unrelated state and binds CAS to the authenticated read', async () => {
  const calls = [];
  const context = {
    window: {},
    TextEncoder,
    session: { user: { id: 'alice' } },
    canSyncStudy: () => true,
    account: () => 'A',
    token: async () => 'fixture',
    clone: structuredClone,
    plain: (v) => v && typeof v === 'object',
    confirmedRemote: {},
    schedule() {},
    request: async (path, options) => {
      calls.push({ path, options });
      return options.method
        ? { ok: true, revision: 10 }
        : [{ revision: 9, payload: { other: 42 } }];
    },
  };
  vm.runInNewContext(
    cloud.slice(
      cloud.indexOf('  let groveCache ='),
      cloud.indexOf('  window.portalTimerHistory ='),
    ),
    context,
  );
  const store = context.window.portalGroveStore('A');
  const write = { expectedRevision: 0, backup: { scope: 'A' } };
  assert.equal(await store.read('A'), null);
  assert.equal((await store.cas('A', write)).ok, true);
  assert.equal(calls[1].options.body.p_expected, 9);
  assert.equal(calls[1].options.body.p_payload.other, 42);
  assert.equal(calls[1].options.body.p_payload.groveReplica.revision, 1);
  assert.equal((await store.cas('A', write)).ok, false);
  await store.read('A');
  context.token = async () => {
    context.session.user.id = 'bob';
  };
  await assert.rejects(store.cas('A', write), /保存対象/);
  assert.equal(calls.length, 3);
});

test('counter weeks merge independently and competing edits require a choice', () => {
  const state = (weeks) => ({ lifeCounters: { example: { weeks } } });
  const first = { '2020-01-06': { age: 30, times: 0 } };
  const second = { '2020-01-13': { age: 30, times: 2 } };
  const conflicts = [];
  const result = merge(state({}), state(first), state(second), [], conflicts);
  assert.deepEqual(JSON.parse(JSON.stringify(result.lifeCounters.example.weeks)), {
    ...first,
    ...second,
  });
  assert.equal(conflicts.length, 0);
  merge(
    state(first),
    state({ '2020-01-06': { age: 31, times: 0 } }),
    state({ '2020-01-06': { age: 30, times: 1 } }),
    [],
    conflicts,
  );
  assert.equal(conflicts.length, 1);
});
