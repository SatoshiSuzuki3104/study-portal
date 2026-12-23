const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const elements = new Map();
const context = vm.createContext({
  crypto: require('node:crypto').webcrypto,
  TextEncoder,
  $: (id) => {
    if (!elements.has(id)) {
      elements.set(id, { replaceChildren() {}, addEventListener() {} });
    }
    return elements.get(id);
  },
  Option: function Option() {},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../diary418.js'), 'utf8'), context);
const {
  diary418Shift,
  diary418PreviousYear,
  diary418DashboardStats,
  diary418MonthDays,
  diary418TimelineRows,
  diary418MilestoneInput,
  diary418MilestoneRows,
  diary418ReportData,
  diary418SelfSeries,
  diary418Correlation,
  diary418MonthlyStats,
  diary418Ranks,
  diary418Spearman,
  diary418MovingMean,
  diary418LagPairs,
  diary418Sensitivity,
  diary418DifferencePairs,
  diary418EffectiveSize,
  diary418FisherReference,
  diary418WeekdayProfile,
  diary418SplitSummary,
  diary418BlockReference,
  diary418Trend,
  diary418ChangeCandidate,
  diary418WeeklyDecomposition,
  diary418ResearchSnapshot,
  diary418Canonical,
  diary418ResearchEnvelope,
  diary418ReplaySnapshot,
  diary418VerifyResearch,
} = context;

test('calendar arithmetic crosses months and years without local timezone drift', () => {
  assert.equal(diary418Shift('2024-03-01', -1), '2024-02-29');
  assert.equal(diary418Shift('2026-01-01', -1), '2025-12-31');
  assert.equal(diary418PreviousYear('2024-02-29'), '2023-02-28');
  assert.equal(diary418PreviousYear('2026-12-08'), '2025-12-08');
});

test('unrecorded today preserves the streak ending yesterday', () => {
  const map = new Map([
    ['2026-12-07', { date: '2026-12-07' }],
    ['2026-12-06', { date: '2026-12-06' }],
    ['2026-12-04', { date: '2026-12-04' }],
  ]);
  assert.equal(diary418DashboardStats(map, '2026-12-08').streak, 2);
  assert.equal(diary418DashboardStats(map, '2026-12-09').streak, 0);
});

test('mean uses only valid self scores including a genuine zero', () => {
  const map = new Map([
    ['2026-12-08', { date: '2026-12-08', self: { mood: 0 }, questions: ['a'] }],
    ['2026-12-07', { date: '2026-12-07', self: { mood: 8 }, questions: ['b', 'c'] }],
    ['2026-12-06', { date: '2026-12-06', scores: { mood: { value: 10 } } }],
    ['2026-12-05', { date: '2026-12-05', self: { mood: 11 } }],
    ['2026-11-08', { date: '2026-11-08', self: { mood: 10 }, questions: ['old'] }],
  ]);
  const result = diary418DashboardStats(map, '2026-12-08');
  assert.equal(result.avg, '4.0');
  assert.equal(result.scoreDays, 2);
  assert.equal(result.count, 3);
  assert.equal(result.recent.length, 4);
});

test('empty records do not produce a fabricated mean', () => {
  const result = diary418DashboardStats(new Map(), '2026-12-08');
  assert.equal(result.avg, '未記録');
  assert.equal(result.scoreDays, 0);
  assert.equal(result.count, 0);
  assert.equal(result.streak, 0);
});

test('monthly calendar aligns Monday-first and includes leap day', () => {
  const feb = diary418MonthDays('2024-02');
  assert.equal(feb.offset, 3);
  assert.equal(feb.dates.length, 29);
  assert.equal(feb.dates.at(-1), '2024-02-29');
  const dec = diary418MonthDays('2026-12');
  assert.equal(dec.offset, 1);
  assert.equal(dec.dates.length, 31);
  assert.equal(diary418MonthDays('2025-02').dates.length, 28);
});

test('life timeline uses recorded dates only in reverse order for selected year', () => {
  const map = new Map([
    ['2026-01-01', { date: '2026-01-01' }],
    ['2025-12-31', { date: '2025-12-31' }],
    ['2026-12-08', { date: '2026-12-08' }],
  ]);
  const rows = diary418TimelineRows(map, '2026');
  assert.deepEqual(
    Array.from(rows, (r) => r.date),
    ['2026-12-08', '2026-01-01'],
  );
  assert.equal(diary418TimelineRows(map, '2024').length, 0);
});

test('milestones accept only actual dates, known categories and bounded text', () => {
  const result = diary418MilestoneInput('2026-12-07', '資格', ' 合格 ', ' メモ ', '2026-12-08');
  assert.equal(result.title, '合格');
  assert.equal(result.note, 'メモ');
  assert.throws(
    () => diary418MilestoneInput('2026-12-09', '資格', '合格', '', '2026-12-08'),
    /未来/,
  );
  assert.throws(
    () => diary418MilestoneInput('2026-02-30', '資格', '合格', '', '2026-12-08'),
    /日付/,
  );
  assert.throws(
    () => diary418MilestoneInput('2026-12-07', '不明', '合格', '', '2026-12-08'),
    /分類/,
  );
  assert.throws(
    () => diary418MilestoneInput('2026-12-07', '資格', ' ', '', '2026-12-08'),
    /タイトル/,
  );
});

test('milestone list omits deleted entries and sorts by actual date', () => {
  const rows = diary418MilestoneRows({
    a: { date: '2026-01-01' },
    b: { date: '2026-12-08' },
    c: { date: '2026-12-07', deleted: true },
  });
  assert.deepEqual(
    Array.from(rows, ([id]) => id),
    ['b', 'a'],
  );
});

test('reports count elapsed calendar days and exclude future and deleted records', () => {
  const map = new Map([
    ['2024-02-28', { date: '2024-02-28', questions: ['a'] }],
    ['2024-02-29', { date: '2024-02-29', questions: ['b', 'c'] }],
    ['2024-03-01', { date: '2024-03-01', questions: ['future'] }],
    ['2024-02-27', { date: '2024-02-27', deleted: true }],
    ['2024-01-01', { date: '2024-01-01' }],
  ]);
  const monthly = diary418ReportData(map, '2024-02-29', 'month');
  assert.equal(monthly.days, 29);
  assert.equal(monthly.rows.length, 2);
  assert.equal(monthly.questions, 3);
  const yearly = diary418ReportData(map, '2024-02-29', 'year');
  assert.equal(yearly.days, 60);
  assert.equal(yearly.rows.length, 3);
  assert.equal(diary418ReportData(map, '2024-02-29', 'week').days, 7);
});

test('comparison preserves zero and missing dates without substituting AI scores', () => {
  const map = new Map([
    ['2026-12-06', { self: { mood: 0 } }],
    ['2026-12-07', { scores: { mood: { value: 8 } } }],
    ['2026-12-08', { self: { mood: 10 } }],
  ]);
  const rows = diary418SelfSeries(map, '2026-12-08', 3, 'mood');
  assert.deepEqual(
    Array.from(rows, (r) => r.value),
    [0, null, 10],
  );
  assert.deepEqual(
    Array.from(rows, (r) => r.date),
    ['2026-12-06', '2026-12-07', '2026-12-08'],
  );
});

test('correlation pairs only valid same-day self scores with a ten-day minimum', () => {
  const map = new Map();
  for (let i = 1; i <= 10; i++) {
    const date = '2026-12-' + String(i).padStart(2, '0');
    map.set(date, { date, questions: Array(i).fill('q'), self: { mood: i, fatigue: 11 - i } });
  }
  map.set('2026-12-11', { date: '2026-12-11', questions: [], scores: { mood: { value: 5 } } });
  const pos = diary418Correlation(map, '2026-12-11', 30, 'questions', 'mood');
  assert.equal(pos.n, 10);
  assert.ok(Math.abs(pos.r - 1) < 1e-12);
  const neg = diary418Correlation(map, '2026-12-11', 30, 'mood', 'fatigue');
  assert.ok(Math.abs(neg.r + 1) < 1e-12);
  assert.equal(diary418Correlation(map, '2026-12-11', 7, 'questions', 'mood').r, null);
});

test('constant values do not produce a correlation coefficient', () => {
  const map = new Map();
  for (let i = 1; i <= 10; i++) {
    const date = '2026-12-' + String(i).padStart(2, '0');
    map.set(date, { date, self: { mood: 5, fatigue: i } });
  }
  const result = diary418Correlation(map, '2026-12-10', 30, 'mood', 'fatigue');
  assert.equal(result.n, 10);
  assert.equal(result.r, null);
  assert.match(result.reason, /一定/);
});

test('monthly summaries distinguish genuine zero, missing scores and elapsed days', () => {
  const map = new Map([
    ['2024-01-01', { date: '2024-01-01', self: { mood: 0 } }],
    ['2024-01-02', { date: '2024-01-02', scores: { mood: { value: 9 } } }],
    ['2024-02-01', { date: '2024-02-01', self: { mood: 8 } }],
    ['2024-02-02', { date: '2024-02-02', self: { mood: 2 }, deleted: true }],
    ['2024-02-29', { date: '2024-02-29', self: { mood: 9 } }],
  ]);
  const rows = diary418MonthlyStats(map, '2024-02-15', 'mood');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].records, 2);
  assert.equal(rows[0].n, 1);
  assert.equal(rows[0].mean, 0);
  assert.equal(rows[1].days, 15);
  assert.equal(rows[1].records, 1);
  assert.equal(rows[1].mean, 8);
});

test('paired coverage and autocorrelation do not bridge missing dates', () => {
  const map = new Map();
  for (let i = 1; i <= 12; i++) {
    const date = '2026-12-' + String(i).padStart(2, '0');
    if (i === 6) continue;
    map.set(date, { date, questions: Array(i).fill('q'), self: { mood: i % 10 } });
  }
  const result = diary418Correlation(map, '2026-12-12', 30, 'questions', 'mood');
  assert.equal(result.n, 11);
  assert.equal(result.coverage, 11 / 30);
  assert.equal(result.adjacentDays, 9);
  assert.equal(result.lag.x, null);
  assert.equal(result.lag.y, null);
  assert.equal(result.pairs[5].date, '2026-12-07');
});

test('adjacent-day autocorrelation is descriptive and same-metric correlation is blocked', () => {
  const map = new Map();
  for (let i = 1; i <= 12; i++) {
    const date = '2026-12-' + String(i).padStart(2, '0');
    map.set(date, { date, questions: Array(i).fill('q'), self: { mood: i % 10 } });
  }
  const result = diary418Correlation(map, '2026-12-12', 30, 'questions', 'mood');
  assert.equal(result.adjacentDays, 11);
  assert.ok(Math.abs(result.lag.x - 1) < 1e-12);
  assert.ok(Number.isFinite(result.lag.y));
  assert.equal(diary418Correlation(map, '2026-12-12', 30, 'mood', 'mood').r, null);
});

test('rank correlation uses average ranks for ties and rejects constant series', () => {
  assert.deepEqual(Array.from(diary418Ranks([4, 1, 4, 2])), [3.5, 1, 3.5, 2]);
  const pairs = Array.from({ length: 10 }, (_, i) => ({
    x: Math.floor(i / 2),
    y: 10 - Math.floor(i / 2),
  }));
  assert.ok(Math.abs(diary418Spearman(pairs) + 1) < 1e-12);
  assert.equal(diary418Spearman(pairs.slice(0, 9)), null);
  assert.equal(diary418Spearman(pairs.map((p) => ({ ...p, x: 2 }))), null);
});

test('rolling means preserve zero and require a full calendar window with enough values', () => {
  const series = [0, null, 2, 3, 4, null, 6, null].map((value, i) => ({
    date: '2026-12-0' + (i + 1),
    value,
  }));
  const rows = diary418MovingMean(series, 7, 5);
  assert.equal(rows[5].mean, null);
  assert.equal(rows[6].n, 5);
  assert.equal(rows[6].mean, 3);
  assert.equal(rows[7].n, 4);
  assert.equal(rows[7].mean, null);
});

test('lag pairing uses exact calendar days and excludes dates outside the selected interval', () => {
  const map = new Map([
    ['2026-12-01', { questions: ['a'] }],
    ['2026-12-02', { self: { mood: 0 } }],
    ['2026-12-04', { questions: ['b', 'c'], self: { mood: 8 } }],
    ['2026-12-05', { self: { mood: 10 } }],
  ]);
  const pairs = diary418LagPairs(map, '2026-12-04', 4, 'questions', 'mood', 1);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].date, '2026-12-01');
  assert.equal(pairs[0].other, '2026-12-02');
  assert.equal(pairs[0].y, 0);
  const reverse = diary418LagPairs(map, '2026-12-04', 4, 'mood', 'questions', -1);
  assert.equal(reverse.length, 1);
  assert.equal(reverse[0].date, '2026-12-02');
});

test('leave-one-day sensitivity identifies influence without changing input records', () => {
  const pairs = Array.from({ length: 10 }, (_, i) => ({
    date: 'day-' + i,
    x: i,
    y: i,
  }));
  pairs.push({ date: 'influential', x: 100, y: -100 });
  const result = diary418Sensitivity(pairs);
  assert.equal(result.date, 'influential');
  assert.ok(result.change > 1);
  assert.ok(Math.abs(result.r - 1) < 1e-12);
  assert.equal(pairs.length, 11);
  assert.equal(diary418Sensitivity(pairs.slice(0, 10)), null);
});

test('first differences do not bridge missing calendar dates', () => {
  const pairs = [
    { date: '2026-12-01', x: 1, y: 8 },
    { date: '2026-12-02', x: 3, y: 5 },
    { date: '2026-12-04', x: 7, y: 2 },
    { date: '2026-12-05', x: 7, y: 6 },
  ];
  const differences = diary418DifferencePairs(pairs);
  assert.equal(differences.length, 2);
  assert.deepEqual(
    Array.from(differences, (p) => p.x),
    [2, 0],
  );
  assert.deepEqual(
    Array.from(differences, (p) => p.y),
    [-3, 4],
  );
});

test('effective sample size requires full consecutive coverage and bounded autocorrelations', () => {
  const c = { n: 60, adjacentDays: 59, lag: { x: 0.5, y: 0.5 } };
  assert.equal(diary418EffectiveSize(c, 60), 36);
  assert.equal(diary418EffectiveSize(c, 90), null);
  assert.equal(diary418EffectiveSize({ ...c, adjacentDays: 58 }, 60), null);
  assert.equal(diary418EffectiveSize({ ...c, lag: { x: 1, y: 0.5 } }, 60), null);
  assert.equal(diary418EffectiveSize({ ...c, lag: { x: null, y: 0.5 } }, 60), null);
});

test('Fisher reference intervals reject small or perfect samples and widen under correction', () => {
  assert.equal(diary418FisherReference(0.5, 29), null);
  assert.equal(diary418FisherReference(1, 60), null);
  assert.equal(diary418FisherReference(null, 60), null);
  const standard = diary418FisherReference(0.5, 60);
  assert.ok(Math.abs(standard.lower - 0.2818) < 0.001);
  assert.ok(Math.abs(standard.upper - 0.6688) < 0.001);
  const corrected = diary418FisherReference(0.5, 60, 2.690109527158867);
  assert.ok(corrected.lower < standard.lower);
  assert.ok(corrected.upper > standard.upper);
});

test('weekday adjustment removes a repeated weekly pattern without inventing observations', () => {
  const pairs = Array.from({ length: 28 }, (_, i) => ({
    date: diary418Shift('2026-01-05', i),
    x: (i % 7) + Math.floor(i / 7),
    y: (i % 7) - Math.floor(i / 7),
  }));
  const result = diary418WeekdayProfile(pairs);
  assert.equal(result.adjusted, true);
  assert.ok(result.profile.every((g) => g.n === 4));
  assert.ok(Math.abs(result.r + 1) < 1e-12);
  assert.equal(diary418WeekdayProfile(pairs.slice(1)).adjusted, false);
});

test('split summary compares sample means and standard deviations without claiming stationarity', () => {
  const pairs = Array.from({ length: 30 }, (_, i) => ({
    x: i < 15 ? 1 : 5,
    y: i,
  }));
  const result = diary418SplitSummary(pairs);
  assert.equal(result[0][0].mean, 1);
  assert.equal(result[0][1].mean, 5);
  assert.equal(result[0][1].sd, 0);
  assert.equal(result[1][0].n, 15);
  assert.equal(diary418SplitSummary(pairs.slice(1)), null);
});

test('block resampling is reproducible and rejects missing dates and unsupported lengths', () => {
  const pairs = Array.from({ length: 84 }, (_, i) => ({
    date: diary418Shift('2026-01-01', i),
    x: i % 11,
    y: (i * 3) % 13,
  }));
  const a = diary418BlockReference(pairs, 84, 7);
  const b = diary418BlockReference(pairs, 84, 7);
  assert.deepEqual(a, b);
  assert.equal(a.trials, 500);
  assert.equal(a.valid, 500);
  assert.ok(a.lower >= -1 && a.upper <= 1 && a.lower <= a.upper);
  assert.ok(diary418BlockReference(pairs, 84, 14));
  assert.equal(diary418BlockReference(pairs.slice(1), 84, 7), null);
  assert.equal(diary418BlockReference(pairs, 84, 3), null);
  const gap = pairs.map((p, i) => (i > 20 ? { ...p, date: diary418Shift(p.date, 1) } : p));
  assert.equal(diary418BlockReference(gap, 84, 7), null);
});

test('trend uses calendar positions rather than compressing missing dates', () => {
  const series = Array.from({ length: 40 }, (_, i) => ({
    date: diary418Shift('2026-01-01', i),
    value: i === 5 ? null : 2 + i * 0.1,
  }));
  const result = diary418Trend(series);
  assert.equal(result.n, 39);
  assert.ok(Math.abs(result.per30Days - 3) < 1e-10);
  assert.equal(diary418Trend(series.slice(0, 20)), null);
  assert.equal(diary418Trend(series.map((p, i) => (i % 2 ? { ...p, value: null } : p))), null);
});

test('change candidate recovers a synthetic level shift and rejects gaps or constants', () => {
  const series = Array.from({ length: 60 }, (_, i) => ({
    date: diary418Shift('2026-01-01', i),
    value: i < 30 ? 2 : 8,
  }));
  const result = diary418ChangeCandidate(series);
  assert.equal(result.date, '2026-01-31');
  assert.equal(result.before, 2);
  assert.equal(result.after, 8);
  assert.equal(result.improvement, 1);
  assert.equal(diary418ChangeCandidate(series.map((p) => ({ ...p, value: 2 }))), null);
  assert.equal(
    diary418ChangeCandidate(series.map((p, i) => (i === 5 ? { ...p, value: null } : p))),
    null,
  );
});

test('weekly decomposition recovers a repeated cycle with unestimated edge trend', () => {
  const series = Array.from({ length: 56 }, (_, i) => ({
    date: diary418Shift('2026-01-05', i),
    value: 5 + ((i % 7) - 3),
  }));
  const result = diary418WeeklyDecomposition(series);
  assert.deepEqual(Array.from(result.seasonal), [-3, -2, -1, 0, 1, 2, 3]);
  assert.equal(result.rows[0].trend, null);
  assert.equal(result.rows[3].trend, 5);
  assert.equal(result.rows[3].residual, 0);
  assert.equal(result.rows.at(-1).residual, null);
  assert.equal(diary418WeeklyDecomposition(series.slice(0, 55)), null);
});

test('research snapshot retains exact selected inputs, settings and missing dates without diary text', () => {
  const map = new Map([
    [
      '2026-01-01',
      {
        date: '2026-01-01',
        self: { mood: 0 },
        questions: ['private question'],
        summary: { one: 'private diary' },
      },
    ],
    ['2026-01-03', { date: '2026-01-03', self: { mood: 7 }, questions: [] }],
  ]);
  const result = diary418ResearchSnapshot(map, '2026-01-03', 3, 'questions', 'mood');
  assert.equal(result.conditions.start, '2026-01-01');
  assert.equal(result.input[0].x, 1);
  assert.equal(result.input[0].y, 0);
  assert.equal(result.input[1].x, null);
  assert.equal(result.input[1].y, null);
  assert.equal(result.input[2].x, 0);
  assert.equal(result.results.pairs, 2);
  assert.ok(!JSON.stringify(result).includes('private'));
  assert.deepEqual(result, diary418ResearchSnapshot(map, '2026-01-03', 3, 'questions', 'mood'));
});

test('research replay matches all six major results with zero and missing values', () => {
  const map = new Map();
  for (let i = 0; i < 90; i++) {
    const date = diary418Shift('2026-01-01', i);
    map.set(date, { date, self: { mood: i % 11 }, questions: Array(i % 17).fill('q') });
  }
  const snapshot = diary418ResearchSnapshot(map, '2026-03-31', 90, 'questions', 'mood');
  const result = diary418ReplaySnapshot(JSON.parse(JSON.stringify(snapshot)));
  assert.equal(result.matched, true);
  assert.equal(result.total, 6);
  snapshot.results.pearson = -0.99;
  assert.equal(diary418ReplaySnapshot(snapshot).matched, false);
  snapshot.conditions.trendMin = 1;
  assert.throws(() => diary418ReplaySnapshot(snapshot), /設定/);
});

test('replay rejects unsupported versions, duplicate dates and scores outside bounds', () => {
  const snapshot = diary418ResearchSnapshot(new Map(), '2026-01-03', 3, 'questions', 'mood');
  const clone = () => JSON.parse(JSON.stringify(snapshot));
  const version = clone();
  version.algorithm = 'unknown';
  assert.throws(() => diary418ReplaySnapshot(version), /未対応/);
  const duplicate = clone();
  duplicate.input[1].date = duplicate.input[0].date;
  assert.throws(() => diary418ReplaySnapshot(duplicate), /日付/);
  const invalid = clone();
  invalid.input[0].y = 11;
  assert.throws(() => diary418ReplaySnapshot(invalid), /数値/);
});

test('canonical JSON ignores property order but preserves array order and null', () => {
  assert.equal(diary418Canonical({ b: 2, a: [null, 0] }), '{"a":[null,0],"b":2}');
  assert.ok(diary418Canonical([null, 0]) !== diary418Canonical([0, null]));
});

test('SHA-256 envelope detects changed input and legacy reports are explicitly unsigned', async () => {
  const snapshot = diary418ResearchSnapshot(new Map(), '2026-01-03', 3, 'questions', 'mood');
  const envelope = await diary418ResearchEnvelope(snapshot);
  assert.match(envelope.sha256, /^[0-9a-f]{64}$/);
  const verified = await diary418VerifyResearch(JSON.stringify(envelope));
  assert.equal(verified.matched, true);
  assert.equal(verified.integrity, '一致');
  const legacy = await diary418VerifyResearch(JSON.stringify(snapshot));
  assert.match(legacy.integrity, /ハッシュなし/);
  envelope.snapshot.input[0].y = 7;
  await assert.rejects(() => diary418VerifyResearch(JSON.stringify(envelope)), /SHA-256不一致/);
});

test('question coverage distinguishes unknown days from recorded zero', () => {
  const summary = context.diary418QuestionSummary;
  assert.equal(summary([{}]).label, '未記録');
  assert.equal(summary([{}, { questions: [] }]).label, '0件（1日分）');
});

test('milestones distinguish rejected writes, pending flush and a changed account', async () => {
  const old = { a: { title: 'original' } };
  const state = { diaryStudy: { milestones: old } };
  let finish;
  const env = vm.createContext({
    state,
    text417Map: (value) => value ?? {},
    persist() {},
    storageOK: false,
    window: {
      portalDB: {
        flush: () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      },
    },
    $: context.$,
    Option: context.Option,
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../../diary418.js'), 'utf8'), env);
  const write = env.diary418WriteMilestone;
  await assert.rejects(write('a', { deleted: true }), /保存要求/);
  assert.equal(state.diaryStudy.milestones, old);
  env.storageOK = true;
  const saving = write('b', { title: 'next' });
  finish();
  await saving;
  assert.equal(state.diaryStudy.milestones.b.title, 'next');
  const deleting = write('a', { deleted: true });
  state.diaryStudy = { milestones: {} };
  finish();
  await assert.rejects(deleting, /保存先/);
  assert.deepEqual(state.diaryStudy.milestones, {});
});
