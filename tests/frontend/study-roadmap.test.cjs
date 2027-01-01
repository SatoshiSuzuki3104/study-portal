const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../../frontend/study/roadmap-core.mjs');
const base = Date.parse('2026-12-30T23:59:00+09:00');
const hour = 3_600_000;
function active(core, mode = 'nexus') {
  const ledger = core.emptyLedger();
  core.startSession(ledger, { id: 'one', qualification: 'met', mode, now: base, owner: 'tab1' });
  return ledger;
}

test('timer is exclusive; checkpoints and finalization are idempotent', async () => {
  const core = await load();
  const ledger = active(core);
  assert.throws(
    () =>
      core.startSession(ledger, {
        id: 'two',
        qualification: 'arch',
        mode: 'external',
        now: base,
        owner: 'tab2',
      }),
    /計測中/,
  );
  assert.equal(core.checkpoint(ledger, 'one', 'tab2', base + 30_000), false);
  assert.equal(core.checkpoint(ledger, 'one', 'tab1', base + 30_000), true);
  assert.equal(core.finishSession(ledger, 'one', base + 90_000), true);
  assert.equal(core.finishSession(ledger, 'one', base + 90_000), false);
  assert.equal(ledger.sessions.length, 1);
  assert.deepEqual(
    [...core.timeByDay(ledger.sessions)],
    [
      ['2026-12-30', 60_000],
      ['2026-12-31', 30_000],
    ],
  );
});

test('stale foreground recovery never adds the unobserved gap; external keeps running', async () => {
  const core = await load();
  const ledger = active(core);
  core.checkpoint(ledger, 'one', 'tab1', base + 30_000);
  core.recoverSession(ledger, base + hour);
  assert.equal(ledger.active, null);
  assert.equal(ledger.sessions[0].end, base + 30_000);
  assert.equal(ledger.sessions[0].review, true);
  const external = active(core, 'external');
  core.recoverSession(external, base + hour);
  assert.equal(external.active.id, 'one');
  assert.equal(external.sessions.length, 0);
});

test('manual correction preserves revision and rejects overlaps, future intervals and running timer', async () => {
  const core = await load();
  const ledger = active(core);
  const manual = {
    id: 'two',
    qualification: 'arch',
    start: base,
    end: base + hour,
    now: base + 2 * hour,
  };
  assert.throws(() => core.saveManualSession(ledger, manual), /計測中/);
  core.finishSession(ledger, 'one', base + 1000);
  assert.throws(() => core.saveManualSession(ledger, manual), /重複/);
  core.saveManualSession(ledger, { ...manual, start: base + 1000 });
  assert.throws(
    () => core.saveManualSession(ledger, { ...manual, edit: true, end: base + 3 * hour }),
    /未来/,
  );
  core.saveManualSession(ledger, {
    ...manual,
    start: base + 1000,
    end: base + hour + 1000,
    edit: true,
  });
  assert.equal(ledger.sessions[1].revisions.length, 1);
  assert.equal(core.hoursThrough(ledger.sessions, 'arch'), 1);
});

test('forecast refuses insufficient, noncomparable and stagnant data; estimates only target score', async () => {
  const core = await load();
  const stage = '学科一般';
  const rows = [40, 50, 60].map((score, index) => ({
    score,
    stage,
    count: 15,
    hours: index * 10,
    at: base + index * hour,
  }));
  const now = base + 2 * hour;
  assert.equal(core.forecast(rows.slice(0, 2), 75, 20, 10, now, stage).status, 'insufficient');
  assert.equal(core.forecast(rows, 75, 20, 10, now, '実技').status, 'insufficient');
  assert.equal(
    core.forecast(
      rows.map((row) => ({ ...row, score: 50 })),
      75,
      20,
      10,
      now,
      stage,
    ).status,
    'uncertain',
  );
  assert.equal(core.forecast(rows, 75, 31, 10, now, stage).status, 'stale');
  const forecast = core.forecast(rows, 75, 20, 10, now, stage);
  assert.equal(forecast.remaining, 15);
  assert.equal(forecast.low, 15);
  assert.equal(forecast.high, 15);
  assert.equal(core.forecast(rows, 60, 20, 10, now, stage).status, 'target');
});

test('JST dates and mastery differentiate checked and spaced recall', async () => {
  const core = await load();
  assert.equal(core.daysUntil('2026-12-31', base), 1);
  assert.equal(core.dateMs('2026-02-29'), null);
  assert.equal(core.masteryLevel({ checked: true, attempts: [] }), 1);
  const attempts = [
    { date: '2026-11-30', correct: true },
    { date: '2026-12-30', correct: true },
  ];
  assert.equal(core.masteryLevel({ attempts }), 5);
  assert.equal(
    core.masteryLevel({ attempts: [...attempts, { date: '2026-12-31', correct: false }] }),
    0,
  );
});

test('backup restore adds unique records, rejects conflicting IDs and overlapping time', async () => {
  const core = await load();
  const initial = active(core);
  core.finishSession(initial, 'one', base + hour);
  const restored = core.emptyLedger();
  core.mergeBackup(restored, initial, ['met', 'arch'], base + 2 * hour);
  core.mergeBackup(restored, initial, ['met', 'arch'], base + 2 * hour);
  assert.equal(restored.sessions.length, 1);
  const different = structuredClone(initial);
  different.sessions[0].end += 1000;
  assert.throws(
    () => core.mergeBackup(structuredClone(restored), different, ['met', 'arch'], base + 2 * hour),
    /同じ記録ID/,
  );
  different.sessions[0].id = 'other';
  assert.throws(
    () => core.mergeBackup(structuredClone(restored), different, ['met', 'arch'], base + 2 * hour),
    /重複/,
  );
});

test('forecast rejects corrected/reordered hours and never emits inconsistent remaining hours or dates', async () => {
  const core = await load();
  const stage = '総合';
  const now = base + 4 * hour;
  const rows = (pairs) =>
    pairs.map(([hours, score], i) => ({
      hours,
      score,
      stage,
      count: 15,
      at: base + i * hour,
    }));
  for (const pairs of [
    [
      [0, 90],
      [10, 95],
      [5, 30],
      [20, 40],
    ],
    [
      [0, 40],
      [10, 50],
      [5, 20],
      [15, 30],
    ],
    [
      [0, 40],
      [10, 50],
      [10, 55],
      [20, 60],
    ],
  ]) {
    const result = core.forecast(rows(pairs), 75, pairs.at(-1)[0], 10, now, stage);
    assert.equal(result.status, 'uncertain');
    assert.equal(result.remaining, undefined);
    assert.equal(result.date, undefined);
  }
  const consistent = rows([
    [0, 40],
    [10, 50],
    [20, 60],
  ]);
  assert.equal(core.forecast(consistent, 75, 19, 10, now, stage).status, 'stale');
  for (const weekly of [0, null, Infinity, Number.MIN_VALUE]) {
    const result = core.forecast(consistent, 75, 20, weekly, now, stage);
    assert.equal(result.remaining, 15);
    assert.equal(result.date, null);
  }
  const result = core.forecast(consistent, 75, 20, 10, now, stage);
  assert.ok(result.low <= result.remaining && result.remaining <= result.high);
  assert.ok(core.dateMs(result.date) >= core.dateMs(core.jstDate(now)));
});

test('budget restoration is explicit, validates ranges, and preserves zero and existing plans', async () => {
  const core = await load();
  const backup = core.emptyLedger();
  backup.budget = { weekday: 0, holiday: 6, weeks: 40 };
  const plan = {
    exam: '',
    start: '',
    applyStart: '',
    applyEnd: '',
    stage: '総合',
    target: 75,
    weeklyHours: 0,
    year: null,
    status: 'studying',
    memo: '',
  };
  backup.plans.met = plan;
  const restored = core.emptyLedger();
  const original = structuredClone(restored.budget);
  core.mergeBackup(restored, backup, ['met'], base);
  assert.deepEqual(restored.budget, original);
  assert.equal(restored.plans.met.weeklyHours, 0);
  restored.plans.met.weeklyHours = null;
  core.mergeBackup(restored, backup, ['met'], base, { restoreBudget: true });
  assert.deepEqual(restored.budget, backup.budget);
  assert.equal(restored.plans.met.weeklyHours, null);
  assert.throws(
    () =>
      core.mergeBackup(
        restored,
        { ...backup, budget: { ...backup.budget, weeks: 53 } },
        ['met'],
        base,
        { restoreBudget: true },
      ),
    /時間予算/,
  );
  assert.deepEqual(restored.budget, backup.budget);
});

test('exam results preserve repeat attempts, reject conflicts and restore older backups', async () => {
  const core = await load();
  const ledger = core.emptyLedger();
  delete ledger.examResults;
  const backup = structuredClone(ledger);
  const restore = () => core.mergeBackup(ledger, backup, ['met'], base);
  restore();
  backup.examResults = [false, true].map((passed, index) => ({
    id: String(index),
    year: 2025,
    qualification: 'met',
    passed,
  }));
  restore();
  restore();
  assert.deepEqual(ledger.examResults, backup.examResults);
  backup.examResults[0].passed = true;
  assert.throws(restore, /競合/);
  backup.examResults[0].year = 2027;
  assert.throws(restore, /不正/);
});

test('two devices retain overlapping sessions but count elapsed time once across JST midnight', async () => {
  const core = await load();
  const rows = [
    { qualification: 'met', start: base + hour, end: base + 3 * hour },
    { qualification: 'met', start: base, end: base + 2 * hour },
    { qualification: 'arch', start: base, end: base + hour },
  ];
  assert.deepEqual(
    [...core.timeByDay(rows)],
    [
      ['2026-12-30', 60000],
      ['2026-12-31', 3 * hour - 60000],
    ],
  );
  assert.equal(core.hoursThrough(rows, 'met'), 3);
  assert.equal(core.hoursThrough(rows, 'met', base + 2 * hour), 2);
  assert.equal(core.hoursThrough(rows, 'arch'), 1);
  assert.equal(rows.length, 3);
});

test('restore a synchronized snapshot with overlapping IDs, including partial and repeated restore', async () => {
  const core = await load();
  const source = active(core);
  core.finishSession(source, 'one', base + 2 * hour);
  source.sessions.push({
    ...source.sessions[0],
    id: 'two',
    start: base + hour,
    end: base + 3 * hour,
  });
  const ledger = core.emptyLedger();
  const restore = () => core.mergeBackup(ledger, structuredClone(source), ['met'], base + 4 * hour);
  ledger.sessions.push(structuredClone(source.sessions[0]));
  restore();
  restore();
  assert.equal(ledger.sessions.length, 2);
  assert.equal(core.hoursThrough(ledger.sessions, 'met'), 3);
  source.sessions[1].end++;
  assert.throws(restore, /同じ記録ID/);
  assert.equal(ledger.sessions[1].end, base + 3 * hour);
});

test('conflict backup validates both candidates and retains both branches after either choice', async () => {
  const c = await load();
  const original = active(c);
  c.finishSession(original, 'one', base + hour);
  function branch(subject) {
    const d = structuredClone(original);
    c.saveManualSession(d, { ...d.sessions[0], subject, edit: true, now: base + 2 * hour });
    return d.sessions[0];
  }
  const pair = { local: branch('A'), shared: branch('B') };
  const backup = { ...c.emptyLedger(), sessions: [pair.shared], timerConflicts: [pair] };
  const restore = (d, choice, src = backup) =>
    c.mergeBackup(d, src, ['met'], base + 4 * hour, { timerChoice: choice });
  for (const choice of ['local', 'shared']) {
    const ledger = c.emptyLedger();
    restore(ledger, choice);
    restore(ledger, choice);
    assert.equal(ledger.sessions.length, 1);
    assert.equal(ledger.sessions[0].subject, pair[choice].subject);
    assert.deepEqual(
      ledger.sessions[0].revisions.map((row) => row.subject),
      ['', 'B', '', 'A'],
    );
    assert.throws(() => restore(ledger, choice === 'local' ? 'shared' : 'local'), /同じ記録ID/);
    assert.equal(ledger.sessions[0].subject, pair[choice].subject);
    const bad = structuredClone(backup);
    bad.timerConflicts[0][choice === 'local' ? 'shared' : 'local'].qualification = 'unknown';
    assert.throws(() => restore(c.emptyLedger(), choice, bad), /競合候補/);
  }
  assert.throws(() => restore(c.emptyLedger(), undefined), /競合候補/);
});

test('a third offline edit can be resolved after choosing a later end on another device', async () => {
  const c = await load();
  const original = active(c);
  c.finishSession(original, 'one', base + hour);
  function edit(subject, end, at) {
    const d = structuredClone(original);
    c.saveManualSession(d, {
      ...d.sessions[0],
      subject,
      end: base + end * hour,
      edit: true,
      now: base + at * hour,
    });
    return d.sessions[0];
  }
  const now = base + 8 * hour;
  const shared = c.resolveTimerConflict(
    { local: edit('A', 1, 2), shared: edit('B', 5, 6) },
    'shared',
    ['met'],
    now,
  );
  const pair = { shared, local: edit('C', 1, 3) };
  const backup = { ...c.emptyLedger(), sessions: [shared], timerConflicts: [pair] };
  for (const timerChoice of ['local', 'shared']) {
    const expected = c.resolveTimerConflict(pair, timerChoice, ['met'], now);
    assert.deepEqual(
      expected.revisions.map((r) => r.subject),
      ['', 'B', '', 'A', 'B', '', 'C'],
    );
    assert.equal(expected.revisions[4].changedAt, base + 6 * hour);
    const d = c.emptyLedger();
    for (const time of [now, now + hour]) {
      c.mergeBackup(d, JSON.parse(JSON.stringify(backup)), ['met'], time, { timerChoice });
      assert.deepEqual(d.sessions, [expected]);
    }
  }
});

test('restored overlapping device histories do not duplicate commemorative grove trees', async () => {
  const core = await load();
  const { syncTrees, TREE_MS } = await import('../../frontend/study/grove-log.mjs');
  const now = base + 4 * hour;
  const source = core.emptyLedger();
  const minute = 60_000;
  const intervals = [
    [0, 60],
    [0, 60],
    [30, 90],
    [100, 125],
  ];
  source.sessions = intervals.map(([start, end], index) => ({
    id: 'device-' + index,
    qualification: 'met',
    subject: '',
    mode: 'external',
    review: false,
    start: base + start * minute,
    end: base + end * minute,
  }));
  const ledger = core.emptyLedger();
  core.mergeBackup(ledger, source, ['met'], now);
  syncTrees(ledger, 'account', now);
  const expected = Math.floor((115 * minute) / TREE_MS);
  assert.equal(ledger.groveLog.plants.length, expected);
  assert.equal(ledger.groveLog.plants[2].sourceId, 'device-2');
  assert.equal(ledger.groveLog.plants[3].sourceId, 'device-3');
  const first = structuredClone(ledger.groveLog.plants);
  core.mergeBackup(ledger, source, ['met'], now);
  syncTrees(ledger, 'account', now);
  assert.deepEqual(ledger.groveLog.plants, first);
  assert.equal(ledger.grove, undefined);
  assert.equal(ledger.groveStudyQueue, undefined);
});

test('HOME exam dates respect JST, personal plans and estimate labels', async () => {
  const { upcomingExam } = await load();
  const today = Date.parse('2027-01-30T15:00Z');
  assert.deepEqual(upcomingExam('met', '', today), {
    date: '2027-01-31',
    source: '公式日程',
    days: 0,
  });
  assert.equal(upcomingExam('met', '', today - 1).days, 1);
  assert.equal(upcomingExam('met', '2027-02-01', today).source, '登録日程');
  assert.equal(upcomingExam('met', '', today + 86400000).source, '予測');
  assert.equal(upcomingExam('fireX', '', today), null);
  assert.equal(upcomingExam('met', '', Date.parse('2028-01-01')), null);
});

test('official exam dates include telecommunications and both radio sessions', async () => {
  const { upcomingExam } = await load();
  const now = Date.parse('2027-01-01');
  assert.equal(upcomingExam('telechief', '', now).days, 30);
  assert.equal(upcomingExam('radio', '', now).date, '2027-01-19');
  assert.equal(upcomingExam('radio', '', Date.parse('2027-01-21')).date, '2027-07-06');
});

test('HOME countdown sorts dates and separates unknown exams', async () => {
  const { upcomingExam, examCountdownGroups } = await load();
  const now = Date.parse('2027-01-02T08:00:00+09:00');
  const exams = ['arch', 'met', 'telechief', 'radio', 'fireX'].map((id) => ({
    id,
    target: ['arch', 'met'].includes(id),
    ...upcomingExam(id, '', now),
  }));
  const groups = examCountdownGroups(exams);
  assert.equal(groups.nearCount, 3);
  const visibleIds = groups.visible.map((exam) => exam.id);
  const laterIds = groups.later.map((exam) => exam.id);
  const undatedIds = groups.undated.map((exam) => exam.id);
  assert.deepEqual(visibleIds, ['radio', 'met', 'telechief']);
  assert.deepEqual(laterIds, ['arch']);
  assert.deepEqual(undatedIds, ['fireX']);
  assert.deepEqual(examCountdownGroups([exams[0]]).visible, [exams[0]]);
  assert.deepEqual(examCountdownGroups([exams[4]]).visible, []);
});

test('HOME countdown phases and Japanese weekdays use the JST calendar date', async () => {
  const { examCountdownPhase, examWeekday, upcomingExam } = await load();
  const boundaries = [
    [31, 'planned'],
    [30, 'month'],
    [15, 'month'],
    [14, 'soon'],
    [8, 'soon'],
    [7, 'final'],
    [2, 'final'],
    [1, 'tomorrow'],
    [0, 'today'],
  ];
  for (const [days, key] of boundaries) assert.equal(examCountdownPhase(days).key, key);
  assert.deepEqual(examWeekday('2027-01-02'), { day: 6, label: '土' });
  assert.deepEqual(examWeekday('2027-01-31'), { day: 0, label: '日' });
  assert.deepEqual(examWeekday('2027-01-19'), { day: 2, label: '火' });
  assert.equal(examWeekday('2027-02-30'), null);
  const before = Date.parse('2027-01-18T23:59:59+09:00');
  assert.equal(upcomingExam('radio', '', before).days, 1);
  assert.equal(upcomingExam('radio', '', before + 1000).days, 0);
  assert.equal(upcomingExam('radio', '', before + 86401000).date, '2027-07-06');
});

test('HOME exam celebration starts exactly at 18:00 JST and resets at midnight', async () => {
  const { examCountdownPhase, examCountdownClockKey, upcomingExam } = await load();
  const evening = Date.parse('2027-01-31T18:00:00+09:00');
  assert.equal(examCountdownPhase(0, evening - 1).key, 'today');
  assert.equal(examCountdownPhase(0, evening).key, 'celebration');
  assert.equal(examCountdownPhase(0, evening).label, '試験お疲れ様でした！');
  assert.equal(examCountdownPhase(1, evening).key, 'tomorrow');
  assert.notEqual(examCountdownClockKey(evening - 1), examCountdownClockKey(evening));
  const midnight = Date.parse('2027-02-01T00:00:00+09:00');
  assert.notEqual(examCountdownClockKey(midnight - 1), examCountdownClockKey(midnight));
  assert.equal(examCountdownPhase(0, midnight).key, 'today');
  assert.equal(upcomingExam('met', '', midnight).date, '2027-08-29');
});

test('HOME art covers every displayed qualification', async () => {
  const { examIllustrationUrl } = await load();
  const { readFileSync } = require('node:fs');
  const { resolve } = require('node:path');
  const html = readFileSync(resolve(__dirname, '../../技術資格 Study Portal Ver.2.6.html'), 'utf8');
  const entries = [...html.matchAll(/\bQ\(['"]([^'"]+)['"],['"][^'"]+['"]/g)];
  const ids = entries.map((match) => match[1]).filter((id) => id !== 'gasC');
  ids.push('design2', 'generic');
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(ids.includes('met') && ids.includes('radio') && ids.includes('pe2'));
  for (const id of ids) {
    const file = readFileSync(new URL(examIllustrationUrl(id)));
    assert.equal(file.toString('ascii', 0, 4), 'RIFF');
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
    assert.ok(file.length < 20_000, id + ' artwork exceeds size budget');
  }
  assert.ok(examIllustrationUrl('../invalid').endsWith('/generic.webp'));
});
