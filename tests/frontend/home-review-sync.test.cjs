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
    cloud.slice(
      cloud.indexOf('  function reviewNavigationWinner('),
      cloud.indexOf('  function showConflict('),
    ),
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
