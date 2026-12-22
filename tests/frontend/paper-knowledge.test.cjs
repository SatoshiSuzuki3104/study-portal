const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('paper.js', 'utf8');
const extract = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
const makeContext = () => {
  let sequence = 0;
  const data = { items: {} };
  const sandbox = {
    URL,
    paperVerify: '原典確認',
    state: { paperStudy: data },
    sp32Map: (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
    sp32Id: () => 'fixture-' + ++sequence,
    $: () => ({ value: 'all' }),
    chatAnswerUrl: (value) => (/^https:\/\/chatgpt\.com\/c\/[\w-]+$/.test(value) ? value : ''),
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extract('function normalizePaperStudy(', 'function paperFields(') +
      'let paperSelected = ""; function paperFieldId(value){return value;} function paperValidKey(x){return !!x;}' +
      extract('function paperKnowledgeKey(', 'function paperOpenKnowledgePrompt(') +
      extract('function paperParse(', 'function paperPreviewText('),
    sandbox,
  );
  return { sandbox, data: () => sandbox.state.paperStudy.items };
};

const row = {
  title: 'SYNTHETIC fixture paper',
  titleJa: '合成論文',
  authors: ['Fixture author'],
  year: 2025,
  url: 'https://example.org/paper',
  keywords: ['既存用語'],
  knowledgeTopics: [
    { term: '合成技術A', interest: '目に見えない変化を測定できる。' },
    { term: '合成技術B', interest: '異なる振動を分離して検出できる。' },
  ],
};
const packet = (mode, rows, knowledgeTerm) =>
  'STUDY_PORTAL_PAPER_META ' +
  JSON.stringify({
    version: 1,
    mode,
    field: 'all',
    rows,
    ...(knowledgeTerm ? { knowledgeTerm } : {}),
  });

test('discovery extends existing papers without fake paper records or dropping old terms', () => {
  const { sandbox, data } = makeContext();
  const first = sandbox.paperParse(packet('discover', [row]), '');
  assert.equal(first.created, 1);
  const { id, next } = first.changes[0];
  data()[id] = next;
  assert.equal(next.level, 0);
  assert.equal(Object.keys(next.knowledgeTopics).length, 2);
  assert.ok(next.keywords.includes('合成技術A'));
  const again = sandbox.paperParse(packet('discover', [row]), '');
  assert.equal(again.duplicates, 1);
  assert.equal(again.changes.length, 0);
  const update = sandbox.paperParse(
    packet('discover', [
      {
        ...row,
        knowledgeTopics: [
          { term: '合成技術C', interest: '既存の観測より細かい構造を区別できる。' },
        ],
      },
    ]),
    '',
  );
  assert.equal(Object.keys(update.changes[0].next.knowledgeTopics).length, 3);
  assert.equal(next.knowledgeTopics['term:合成技術a'].interest, '目に見えない変化を測定できる。');
});

test('term-specific Q&A is additive, idempotent and bound to a registered source', () => {
  const { sandbox, data } = makeContext();
  const { id, next } = sandbox.paperParse(packet('discover', [row]), '').changes[0];
  next.cards.old = { q: '既存問題', a: '既存答え', hint: '' };
  data()[id] = next;
  const { knowledgeTopics, ...identity } = row;
  const explain = { ...identity, id, cards: [{ q: '試験問題', a: '試験答え', hint: '' }] };
  const url = 'https://chatgpt.com/c/fixture';
  const first = sandbox.paperParse(packet('explain', [explain], '合成技術A'), url);
  assert.equal(first.rejected.length, 0);
  const updated = first.changes[0].next;
  assert.equal(updated.level, 0);
  assert.equal(Object.keys(updated.cards).length, 2);
  assert.equal(updated.cards.old.a, '既存答え');
  assert.equal(
    Object.values(updated.cards).find((card) => card.knowledgeTerm).knowledgeTerm,
    'term:合成技術a',
  );
  assert.equal(Object.keys(updated.knowledgeTopics['term:合成技術a'].explanations).length, 1);
  assert.equal(Object.keys(updated.explanations).length, 0);
  data()[id] = updated;
  assert.equal(sandbox.paperParse(packet('explain', [explain], '合成技術A'), url).duplicates, 1);
  for (const [term, change] of [
    ['未知語', {}],
    ['合成技術A', { title: 'Mismatch' }],
    ['合成技術A', { cards: [] }],
    ['合成技術A', { cards: [{ q: '質問', a: '短い答え' }] }],
  ])
    assert.equal(
      sandbox.paperParse(packet('explain', [{ ...explain, ...change }], term), url).rejected.length,
      1,
    );
});

test('invalid topics are rejected rather than silently registered', () => {
  const { sandbox } = makeContext();
  for (const knowledgeTopics of [
    [{ term: '語', interest: '' }],
    [{ term: '語', interest: '行1\n行2' }],
    [
      { term: 'Ａ', interest: '発見' },
      { term: 'a', interest: '発見' },
    ],
    [{ term: '具体的な専門用語', interest: '例' }],
  ])
    assert.equal(
      sandbox.paperParse(packet('discover', [{ ...row, knowledgeTopics }]), '').rejected.length,
      1,
    );
});

test('term lesson requests advanced formulas with explanations, photos and Q&A code', () => {
  const { sandbox, data } = makeContext();
  const { id, next } = sandbox.paperParse(packet('discover', [row]), '').changes[0];
  data()[id] = next;
  const [topic] = sandbox.paperKnowledgeRows();
  const prompt = sandbox.paperKnowledgePrompt(topic, topic.sources[0], '2026-12-22');
  assert.match(prompt, /主要な数式を2～3個/);
  assert.match(prompt, /大学専門課程・大学院/);
  assert.match(prompt, /高校レベルの式だけで済ませない/);
  assert.match(prompt, /変数・単位・成立条件・物理的意味/);
  assert.match(prompt, /根拠のない数式を作らず/);
  assert.match(prompt, /原則15枚以上/);
  assert.match(prompt, /一問一答12～20問/);
});
