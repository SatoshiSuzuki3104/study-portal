const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '../../frontend/study');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const createParser = vm.runInThisContext(read('packet-parser.js') + '\ncreateStudyPacketParser');
const parser = createParser((raw) => {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' &&
      u.hostname === 'chatgpt.com' &&
      /^\/c\/[^/]+\/?$/.test(u.pathname)
      ? u.href
      : null;
  } catch (_) {
    return null;
  }
});
const url = 'https://chatgpt.com/c/test-123';
const qualification = { scope: 'met|学科専門|60', rows: [{ q: 1 }] };
const practical = {
  type: 'municipalPractice',
  version: 1,
  mode: 'explain',
  rows: [{ id: 'sample', sources: ['https://example.org/reference'] }],
};
test('qualification JSON accepts balanced braces inside strings', () => {
  const m = { ...qualification, rows: [{ q: 1, note: '{test} "quoted"' }] };
  assert.deepEqual(parser.sp40Packet('STUDY_PORTAL_META ' + JSON.stringify(m)).meta, m);
});
test('legacy envelope and normalised conversation URL', () => {
  const r = parser.sp40Packet(
    'SP40:' + JSON.stringify({ meta: qualification, url: url + '/?x=1#abc' }),
  );
  assert.equal(r.kind, 'qual');
  assert.equal(r.url, url);
});
test('practical packet excludes official reference URLs inside rows', () => {
  const r = parser.sp40Packet('STUDY_PORTAL_PRACTICE_META ' + JSON.stringify(practical), url);
  assert.equal(r.kind, 'practice');
  assert.equal(r.url, url);
});
test('multiple packets and conflicting chat URLs rejected', () => {
  const packet = 'STUDY_PORTAL_META ' + JSON.stringify(qualification);
  assert.throws(() => parser.sp40Packet(packet + '\n' + packet), /複数の登録コード/);
  assert.throws(
    () => parser.sp40Packet(url + '\n' + packet, 'https://chatgpt.com/c/other'),
    /会話URLが複数/,
  );
});
test('invalid or empty rows rejected', () => {
  assert.throws(
    () => parser.sp40Packet('STUDY_PORTAL_META ' + JSON.stringify({ ...qualification, rows: [] })),
    /教材件数/,
  );
  assert.throws(
    () =>
      parser.sp40Packet('STUDY_PORTAL_META ' + JSON.stringify({ ...qualification, rows: [null] })),
    /rowsの形式/,
  );
});
test('practical explanation requires conversation URL and correct marker', () => {
  assert.throws(
    () => parser.sp40Packet('STUDY_PORTAL_PRACTICE_META ' + JSON.stringify(practical)),
    /会話URLがありません/,
  );
  assert.throws(
    () => parser.sp40Packet('STUDY_PORTAL_META ' + JSON.stringify(practical), url),
    /種別が一致/,
  );
});
const createPatch = vm.runInThisContext(read('record-patch.js') + '\ncreateStudyRecordPatch');
const patch = createPatch(
  (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x))),
  (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}),
  (a, b) => JSON.stringify(a) === JSON.stringify(b),
);
test('record patch captures, applies, and reverses only affected records', () => {
  const state = { records: { a: { score: 1 } }, answers: { old: { url: 'old' } } };
  const before = patch.sp40Capture(state);
  state.records.a.score = 2;
  state.answers.new = { url: 'new' };
  const diff = patch.sp40Diff(before, patch.sp40Capture(state));
  assert.equal(diff.length, 2);
  state.records.unrelated = { score: 9 };
  patch.sp40Apply(state, diff, true);
  assert.equal(state.records.a.score, 1);
  assert.equal(state.records.unrelated.score, 9);
  assert.equal(state.answers.new, undefined);
  patch.sp40Apply(state, diff, false);
  assert.equal(state.records.a.score, 2);
  assert.equal(state.answers.new.url, 'new');
});
test('nested state capture does not alias original records', () => {
  const state = { v15: { sp32: { meta: { q: { value: 1 } } } } };
  const before = patch.sp40Capture(state);
  state.v15.sp32.meta.q.value = 2;
  const diff = patch.sp40Diff(before, patch.sp40Capture(state));
  assert.equal(diff.length, 1);
  assert.equal(diff[0].old.value, 1);
  assert.equal(diff[0].next.value, 2);
});
