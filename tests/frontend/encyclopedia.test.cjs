const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '../..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const validatorCode = read('frontend/encyclopedia/content-validator.js');
const repositoryCode = read('frontend/encyclopedia/content-repository.js');
const fixture = JSON.parse(read('assets/world-encyclopedia/items/WX.01.json'));
const item = fixture.items['WX.01'];
const metric = { id: 'WX.01', name: item.title_ja, unit: item.unit, category: 'WX' };
const validator = vm.runInThisContext(validatorCode + '\ncreateEncyclopediaValidator()');

test('current editorial entry satisfies the content contract', () => {
  assert.equal(validator.valid528(item, metric), true);
  assert.equal(validator.valid528({ ...item, unit: 'K' }, metric), false);
  assert.equal(validator.valid528({ ...item, revision: 0 }, metric), false);
});
test('untrusted figure paths and dangling references are rejected', () => {
  const e = structuredClone(item);
  const key = Object.keys(e.article.figures)[0];
  assert.ok(key);
  e.article.figures[key].path = '../../bad.svg';
  assert.equal(validator.valid528(e, metric), false);
  const copy = structuredClone(item);
  copy.article.sections.basic[0].refs.push('missing-reference');
  assert.equal(validator.valid528(copy, metric), false);
});
test('status identity and allowed item path', () => {
  const s = {
    contract_version: 1,
    metric_id: metric.id,
    title_ja: metric.name,
    unit: metric.unit,
    status: '検証済み',
    revision: 3,
  };
  assert.equal(validator.validStatus528(s, metric), true);
  assert.equal(validator.validStatus528({ ...s, metric_id: 'WX.02' }, metric), false);
  assert.throws(() => validator.path528('../x', 'items'), /不正/);
  assert.equal(validator.path528(metric.id, 'items'), 'items/WX.01.json');
});
function repository(fetch) {
  const store = new Map();
  const sandbox = {
    URL,
    Response,
    AbortController,
    setTimeout,
    clearTimeout,
    fetch,
    console: { warn() {} },
    caches: {
      open: async () => ({
        match: async (k) => store.get(k)?.clone(),
        put: async (k, v) => store.set(k, v.clone()),
      }),
    },
  };
  const make = vm.runInNewContext(
    validatorCode + '\n' + repositoryCode + '\ncreateEncyclopediaRepository',
    sandbox,
  );
  return make(
    new URL('https://example.invalid/assets/world-encyclopedia/'),
    '5.2.8',
    '5.2.4',
    {},
    validator,
  );
}
test('verified article survives failed network and rejects stale revision', async () => {
  let mode = 'current';
  const r = repository(async (url) => {
    if (url.includes('manifest.json'))
      return new Response(JSON.stringify({ version: '5.2.4', items: {} }));
    if (mode === 'offline') throw Error('offline');
    const v = structuredClone(fixture);
    if (mode === 'stale') v.items[metric.id].revision = item.revision - 1;
    return new Response(JSON.stringify(v));
  });
  assert.equal((await r.resolve528({ m: metric })).entry.revision, item.revision);
  mode = 'stale';
  let result = await r.resolve528({ m: metric });
  assert.equal(result.entry.revision, item.revision);
  assert.match(result.error, /公開版が古い/);
  mode = 'offline';
  result = await r.resolve528({ m: metric });
  assert.equal(result.entry.revision, item.revision);
  assert.match(result.error, /前回確認済み/);
});
test('missing individual file is not a fabricated article', async () => {
  const r = repository(async (url) =>
    url.includes('manifest.json')
      ? new Response(JSON.stringify({ version: '5.2.4', items: {} }))
      : new Response(null, { status: 404 }),
  );
  assert.equal((await r.resolve528({ m: metric })).entry, null);
});
test('status uses HEAD and caches metadata, never requests article', async () => {
  const calls = [];
  const r = repository(async (url, opts) => {
    calls.push([url, opts.method || 'GET']);
    if (opts.method === 'HEAD') return new Response(null);
    return new Response(
      JSON.stringify({
        contract_version: 1,
        metric_id: metric.id,
        title_ja: metric.name,
        unit: metric.unit,
        status: '検証済み',
        revision: 3,
      }),
    );
  });
  assert.equal((await r.status528(metric)).value.revision, 3);
  assert.equal((await r.status528(metric)).confirmed, true);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(([url]) => url.includes('/status/')));
});

test('depth pilot keeps legacy entries valid and rejects broken references', () => {
  assert.equal(validator.valid528(item, metric), true);
  const legacy = structuredClone(item);
  delete legacy.learning_depth;
  assert.equal(validator.valid528(legacy, metric), true);
  for (const mutate of [
    (entry) => (entry.learning_depth.L1.figures[0] = '__missing_depth_figure__'),
    (entry) => (entry.learning_depth.L2.refs[0] = 'missing'),
    (entry) => (entry.learning_depth.L3.chapters[0].index = 999),
    (entry) => (entry.learning_depth.L3.chapters[0].title = 'wrong'),
    (entry) => (entry.learning_depth.L3.chapters[0].blocks[0].type = 'quiz'),
    (entry) => (entry.learning_depth.L3.chapters[0].blocks[0].index = 999),
  ]) {
    const invalid = structuredClone(item);
    mutate(invalid);
    assert.equal(validator.valid528(invalid, metric), false);
  }
  assert.equal(Object.values(item.article.sections).flat().length, 20);
  assert.equal(
    Object.values(item.article.sections)
      .flat()
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.type === 'quiz').length,
    25,
  );
});

const editorial = vm.runInNewContext(
  read('frontend/encyclopedia/editorial-emphasis.js') +
    '\n({ selectEditorial526, editorialRules526, editorialTerms526, markerCandidate526, studyExcerpt526, validPersonalNote526 })',
);
test('editorial keywords preserve text, prefer longer terms and cap emphasis', () => {
  const input = '晴天で大気が一定なら直達日射が強くなり、熱収支によって気温が上がる。';
  const result = editorial.selectEditorial526(input, { principle: ['日射', '直達日射', '熱収支'] });
  assert.ok(result.some((match) => input.slice(match.start, match.end) === '直達日射'));
  assert.ok(result.every((match, i) => i === 0 || result[i - 1].end <= match.start));
  assert.ok(result.length <= 4);
  assert.ok(result.reduce((n, match) => n + match.end - match.start, 0) <= input.length * 0.3);
  assert.equal(editorial.selectEditorial526('熱収支', { principle: ['熱収支'] }).length, 0);
  assert.equal(
    editorial.selectEditorial526('値は140℃以上という仮定です。', { number: ['40℃以上'] }).length,
    0,
  );
  assert.equal(Object.keys(editorial.editorialTerms526).length, 18);
  assert.equal(
    Object.keys(editorial.editorialRules526({ metric_id: 'UNREGISTERED.01' })).length,
    0,
  );
  assert.equal(
    Object.keys(editorial.editorialRules526({ emphasis: { evil: ['<script>'] } })).length,
    0,
  );
});

test('marker selects one high-priority term and leaves ordinary terms unmarked', () => {
  const principle = { role: 'principle' };
  const definition = { role: 'definition' };
  const critical = { role: 'critical' };
  assert.equal(editorial.markerCandidate526([principle, definition, critical], true), critical);
  assert.equal(editorial.markerCandidate526([principle, definition], false), definition);
  assert.equal(editorial.markerCandidate526([principle], false), undefined);
  assert.equal(editorial.markerCandidate526([principle], true), principle);
  const contrast = { role: 'contrast' };
  assert.equal(editorial.markerCandidate526([contrast], true), contrast);
});

test('personal notes require an exact original text anchor', () => {
  const note = { paragraph: '日射と熱収支', quote: '熱収支', start: 3, memo: '復習' };
  assert.ok(editorial.validPersonalNote526(note));
  assert.equal(editorial.validPersonalNote526({ ...note, start: 2 }), false);
  assert.equal(editorial.validPersonalNote526({ ...note, memo: 'x'.repeat(501) }), false);
});
test('term excerpts come only from registered text', () => {
  const entry = { title_ja: '露点温度', definition: '登録済みの定義文' };
  assert.equal(editorial.studyExcerpt526(entry, '露点温度').text, entry.definition);
  assert.equal(editorial.studyExcerpt526(entry, '未登録語'), null);
});
