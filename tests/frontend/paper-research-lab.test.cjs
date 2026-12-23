const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('paper.js', 'utf8');
const start = source.indexOf('const PAPER_RESEARCH_LENSES =');
const end = source.indexOf('function paperRenderDaily() {', start);
assert.ok(start >= 0 && end > start);
const chartStart = source.indexOf('function paperResearchChartContext(', start);
const controls = {
  world500Date: { value: '2026-12-09' },
  world500Period: { value: '30' },
  world500Series: { selectedOptions: [{ textContent: '観測速報' }] },
};
const sandbox = {
  $: (id) => controls[id],
  paperText: (x, n = 500) => (typeof x === 'string' ? x.trim().slice(0, n) : ''),
  paperUrl: (value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
        ? url.href
        : '';
    } catch (_) {
      return '';
    }
  },
  paperValidKey: (id) => id && !['__proto__', 'constructor', 'prototype'].includes(id),
  paperSchema: () => '{"exploration":"探索方式"}',
  PAPER_DAILY_DEPTHS: Array.from({ length: 5 }, () => ['深度', 5, '説明']),
};
vm.createContext(sandbox);
vm.runInContext(source.slice(start, chartStart), sandbox);
vm.runInContext(
  source.slice(chartStart, source.indexOf('let paperResearchEpoch', chartStart)),
  sandbox,
);
const prompt = (lens, level, question = 'なぜ変動する？') =>
  sandbox.paperResearchLabPrompt(question, '出典未確認', lens, level, '2026-12-09');

test('five research lenses and five depths produce evidence-aware prompts', () => {
  for (const lens of ['compare', 'theory', 'engineering', 'observation', 'history']) {
    for (let level = 1; level <= 5; level += 1) {
      const result = prompt(lens, level);
      assert.match(result, /相関を因果と断定しない/);
      assert.match(result, /架空の資料やDOIを出さない/);
      assert.match(result, /実在・原典確認済みの学術論文だけ/);
      assert.ok(result.includes('Lv.' + level));
    }
  }
});
test('empty question or unknown mode or level does not generate', () => {
  assert.equal(prompt('compare', 3, '  '), '');
  assert.equal(prompt('unknown', 3), '');
  assert.equal(prompt('compare', 6), '');
});
const panel = {
  dataset: { chartId: 'WX.test' },
  querySelector: (selector) =>
    selector === 'h4'
      ? { textContent: '気温 ｜ ℃ ｜ 日別' }
      : { textContent: '最高気温 / 最低気温' },
};
test('chart context preserves title and distinguishes settings from actual values', () => {
  const result = sandbox.paperResearchChartContext(panel);
  assert.match(result.question, /^気温の変動/);
  assert.match(result.context, /WX.test/);
  assert.match(result.context, /最高気温/);
  assert.match(result.context, /描画条件との一致未確認/);
  assert.match(result.context, /観測値・地点・原典URLは未転送/);
});
test('missing chart identity is rejected', () => {
  assert.equal(sandbox.paperResearchChartContext({ ...panel, dataset: {} }), null);
});

const sourceEntry = {
  type: '技術報告書',
  title: '架空のテスト資料',
  publisher: '',
  date: '',
  url: 'https://example.org/test',
  scope: '未確認',
  claim: 'テスト用の主張',
  limitations: '原典未確認',
};
const note = {
  version: 1,
  question: '研究上の問い',
  context: '',
  findings: [],
  unknowns: ['未確認事項'],
  nextSteps: ['原典を確認する'],
  sources: [sourceEntry],
};
const parseNote = (value) => sandbox.paperResearchParseNote(JSON.stringify(value));
test('nine source types and five coverage categories stay distinct', () => {
  for (const type of [
    '査読論文',
    'プレプリント',
    '学術レビュー',
    '技術報告書',
    '特許公報',
    '白書・統計資料',
    '法令・技術基準',
    '事故調査報告書',
    'その他',
  ]) {
    for (const scope of ['全文', '抄録', '書誌情報', '部分閲覧', '未確認']) {
      const result = parseNote({ ...note, sources: [{ ...sourceEntry, type, scope }] });
      assert.equal(result.sources[0].type, type);
      assert.equal(result.sources[0].scope, scope);
    }
  }
});
test('research notes reject unsupported versions, unsafe URLs, and invalid evidence', () => {
  assert.throws(() => parseNote({ ...note, version: 2 }));
  assert.throws(() => parseNote({ ...note, question: ' ' }));
  assert.throws(() => parseNote({ ...note, findings: [''] }));
  assert.throws(() => parseNote({ ...note, sources: Array(11).fill(sourceEntry) }));
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,evil',
    'https://user:pass@example.org',
  ]) {
    assert.throws(() => parseNote({ ...note, sources: [{ ...sourceEntry, url }] }));
  }
  assert.throws(() => parseNote({ ...note, sources: [{ ...sourceEntry, scope: 'verified' }] }));
  assert.throws(() => sandbox.paperResearchParseNote('x'.repeat(64001)));
});
test('notes can contain zero sources and preserve uncertainty', () => {
  const result = parseNote({ ...note, sources: [] });
  assert.equal(result.sources.length, 0);
  assert.equal(result.unknowns[0], note.unknowns[0]);
  assert.equal(parseNote(note).sources[0].scope, '未確認');
});
test('research note format is distinct from the legacy paper import code', () => {
  assert.match(prompt('compare', 3), /別のJSONコードブロック/);
  assert.match(prompt('compare', 3), /既存論文登録コードとは混ぜない/);
});

test('research library skips invalid notes and orders valid notes by date', () => {
  const map = {
    older: { savedAt: '2026-12-08', note },
    newer: { savedAt: '2026-12-09', note: { ...note, question: '別の問い' } },
    invalid: { savedAt: '2026-12-09', note: { version: 99 } },
    constructor: { savedAt: '2026-12-09', note },
  };
  const rows = sandbox.paperResearchLibraryRows(map);
  assert.equal(rows.length, 2);
  assert.equal(rows[0][0], 'newer');
  assert.equal(rows[1][0], 'older');
});
test('library rejects duplicates, count overflow, and total-size overflow', () => {
  const canonical = parseNote(note);
  assert.doesNotThrow(() => sandbox.paperResearchLibraryCheck({}, canonical));
  assert.throws(() =>
    sandbox.paperResearchLibraryCheck({ a: { savedAt: '2026-12-09', note } }, canonical),
  );
  const full = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['id' + i, {}]));
  assert.throws(() => sandbox.paperResearchLibraryCheck(full, canonical));
  assert.throws(() => sandbox.paperResearchLibraryCheck({ a: 'x'.repeat(256000) }, canonical));
});
test('account guard refuses writes before touching the active data', async () => {
  sandbox.window = { portalDiscoveryContext: () => ({ scope: 'new-account' }) };
  let touched = false;
  sandbox.paperData = () => {
    touched = true;
    throw Error('unexpected data access');
  };
  await assert.rejects(sandbox.paperResearchLibraryPersist('old-account', () => {}));
  await assert.rejects(sandbox.paperResearchLibraryPersist(null, () => {}));
  assert.equal(touched, false);
});
test('account-scoped persistence preserves old state on immediate failure', async () => {
  const data = { researchNotes: { original: { savedAt: '2026-12-09', note } } };
  sandbox.window = {
    portalDiscoveryContext: () => ({ scope: 'account' }),
    sp414RegistrationBlock: () => '',
    portalDB: {
      flush: async () => {},
      verify: async (key) => assert.equal(key, 'account'),
      read: () => ({ state: { paperStudy: data } }),
    },
  };
  sandbox.paperData = () => data;
  sandbox.persist = () => {};
  sandbox.storageOK = false;
  await assert.rejects(
    sandbox.paperResearchLibraryPersist('account', (map) => {
      delete map.original;
    }),
  );
  assert.equal(Object.keys(data.researchNotes).join(','), 'original');
  sandbox.storageOK = true;
  await sandbox.paperResearchLibraryPersist('account', (map) => {
    map.second = { savedAt: '2026-12-09', note };
  });
  assert.equal(Object.keys(data.researchNotes).length, 2);
});

test('research writes reuse the existing registration guard and fail closed', async () => {
  const original = { original: { savedAt: '2026-12-09', note } };
  const data = { researchNotes: original };
  let touched = 0;
  let writes = 0;
  let flushes = 0;
  sandbox.paperData = () => {
    touched += 1;
    return data;
  };
  sandbox.persist = () => {
    writes += 1;
  };
  sandbox.storageOK = true;
  for (const guard of [undefined, () => '同期競合中', () => '認証状態変更']) {
    sandbox.window = {
      portalDiscoveryContext: () => ({ scope: 'account' }),
      sp414RegistrationBlock: guard,
      portalDB: {
        flush: async () => {
          flushes += 1;
        },
      },
    };
    await assert.rejects(
      sandbox.paperResearchLibraryPersist('account', (map) => {
        delete map.original;
      }),
    );
    assert.equal(data.researchNotes, original);
  }
  assert.equal(touched, 0);
  assert.equal(writes, 0);
  assert.equal(flushes, 0);
});

test('176 research areas, 1808 distinct themes, stable daily rotation and unseen-first selection', () => {
  const catalog = source.slice(source.indexOf('const PAPER_DAILY_TOPICS ='), start);
  const context = { paperNorm: (value) => value.normalize('NFKC').toLowerCase().trim() };
  const { groups, fields, daily, pool } = vm.runInNewContext(
    catalog +
      '\n({groups:PAPER_DAILY_TOPICS, fields:PAPER_DISCOVERY_FIELDS, daily:paperDailyTopics, pool:paperDiscoveryPool})',
    context,
  );
  assert.equal(fields.flat().length, 176);
  const topics = groups.flatMap((group, index) => pool(group, index, 3, new Set()));
  assert.equal(topics.length, 1808);
  assert.equal(new Set(topics.map((topic) => context.paperNorm(topic[1]))).size, 1808);
  const priority = [
    '逆問題・逆解析',
    'マルチスケール解析',
    '自己組織化臨界現象',
    '反応拡散系',
    '非平衡熱力学',
    '強化学習',
    'デジタルツイン',
    '数理生物学',
    'トライボロジー',
  ];
  const selectableFields = vm.runInNewContext(
    source.slice(0, source.indexOf("('use strict');")) + '\nPAPER_FIELDS',
  );
  for (const name of priority) {
    assert.ok(selectableFields['重点探究（研究領域・手法）'].includes(name));
    assert.ok(fields.flat().some(([field]) => field === name));
    assert.ok(topics.some((topic) => topic[1] === name && topic[3].endsWith('？')));
  }
  assert.ok(fields.flat().every((row) => row.length === 11));
  const today = daily('2026-12-14');
  assert.equal(today.length, 10);
  assert.deepEqual(daily('2026-12-14', 1), daily('2026-12-15'));
  const learned = new Set(today.map((topic) => context.paperNorm(topic[1])));
  assert.ok(
    daily('2026-12-14', 0, 3, learned).every((topic) => !learned.has(context.paperNorm(topic[1]))),
  );
});

test('legacy paper study data, unknown fields and research notes survive JSON round trips', () => {
  const normalize = vm.runInNewContext(
    source.slice(
      source.indexOf('function normalizePaperStudy('),
      source.indexOf('function paperData('),
    ) + '\nnormalizePaperStudy',
    { sp32Map: (value) => value || {} },
  );
  const legacy = {
    items: { a: { title: '旧論文' } },
    reviews: { r: { level: 3 } },
    events: {},
    fields: {},
    aliases: {},
    extra: { flag: true },
  };
  const roundTrip = (value) => JSON.parse(JSON.stringify(normalize(value)));
  assert.deepEqual(roundTrip(legacy), { ...legacy, researchNotes: {} });
  const extended = { ...legacy, researchNotes: { first: { note, savedAt: '2026-12-14' } } };
  assert.deepEqual(roundTrip(extended), extended);
});

test('research note confirmation requires durable readback from the same owner', async () => {
  for (const fault of ['switch', 'stale', 'failure', 'none']) {
    const data = { researchNotes: {} };
    let owner = 'guest';
    sandbox.paperData = () => data;
    sandbox.persist = () => {};
    sandbox.storageOK = true;
    sandbox.window = {
      portalDiscoveryContext: () => ({ scope: owner }),
      sp414RegistrationBlock: () => '',
      portalDB: {
        flush: async () => {},
        verify: async (key) => {
          assert.equal(key, 'techStudyPortal.v1');
          if (fault === 'switch') owner = 'other';
          if (fault === 'failure') throw Error('unavailable');
        },
        read: (key) => {
          assert.equal(key, 'techStudyPortal.v1');
          assert.equal(owner, 'guest');
          return { paperStudy: fault === 'stale' ? { researchNotes: {} } : data };
        },
      },
    };
    const result = sandbox.paperResearchLibraryPersist('guest', (map) => {
      map.one = { note, savedAt: '2026-12-09' };
    });
    if (fault === 'none') await result;
    else await assert.rejects(result, /アカウント状態|保存内容|unavailable/);
  }
});
