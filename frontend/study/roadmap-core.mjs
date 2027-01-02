// Independent, account-scoped study ledger. All times are epoch milliseconds.
export const CHECKPOINT_MS = 30_000;
export const STALE_MS = 90_000;
const DAY_MS = 86_400_000;
const JST_OFFSET = 9 * 3_600_000;
const HOUR_MS = 3_600_000;
export const DEFAULT_TARGETS = [
  'met',
  'sekoP',
  'sekoE',
  'design2',
  'arch',
  'pe',
  'fireX',
  'energy',
  'polA',
];

export function jstDate(ms) {
  return new Date(ms + JST_OFFSET).toISOString().slice(0, 10);
}

export function dateMs(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return null;
  const value = Date.parse(date + 'T00:00:00+09:00');
  return Number.isFinite(value) && jstDate(value) === date ? value : null;
}

export function daysUntil(date, now) {
  const deadline = dateMs(date);
  return deadline === null ? null : Math.round((deadline - dateMs(jstDate(now))) / DAY_MS);
}

// First exam day estimates based on the usual exam weekends in 2027.
// Regional and individually scheduled exams require a personal plan.
const ESTIMATED_EXAMS = {
  met: '2027-08-29',
  pe: '2027-11-28',
  den: '2027-08-21',
  den2: '2027-11-14',
  arch: '2027-07-25',
  design2: '2027-09-12',
  sekoE: '2027-07-11',
  sekoP: '2027-09-05',
  sekoT: '2027-09-05',
  energy: '2027-08-01',
  polA: '2027-10-03',
  polW: '2027-10-03',
  bmee: '2027-06-20',
  gasK: '2027-11-14',
  patent: '2027-05-16',
};

export function upcomingExam(id, personal, now) {
  // 第67回 https://www.jmbsc.or.jp/jp/examination/examination-3.html
  // https://www.dekyo.or.jp/shiken/chief/ and https://www.nichimu.or.jp/kshiken/
  // For multi-day exams count down to the first day.
  const official = {
    met: ['2027-01-31'],
    telechief: ['2027-01-31'],
    radio: ['2027-01-19', '2027-07-06'],
  };
  for (const [date, source] of [
    [personal, '登録日程'],
    ...(official[id] ?? []).map((date) => [date, '公式日程']),
    [ESTIMATED_EXAMS[id], '予測'],
  ]) {
    const days = daysUntil(date, now);
    if (days !== null && days >= 0) return { date, source, days };
  }
  return null;
}

function examCelebrationTime(now) {
  return Number.isFinite(now) && new Date(now + JST_OFFSET).getUTCHours() >= 18;
}

export function examCountdownClockKey(now) {
  return jstDate(now) + (examCelebrationTime(now) ? ':evening' : ':day');
}

export function examCountdownPhase(days, now) {
  if (days === 0 && examCelebrationTime(now)) {
    return {
      key: 'celebration',
      label: '試験お疲れ様でした！',
      hint: 'ここまでの努力、本当にお疲れ様でした。今日はゆっくり休みましょう。',
    };
  }
  if (days === 0) return { key: 'today', label: '試験当日', hint: '持ち物・会場の最終確認' };
  if (days === 1) return { key: 'tomorrow', label: '試験前日', hint: '準備を済ませ、休息をとる' };
  if (days <= 7) return { key: 'final', label: '直前期', hint: '要点と間違えた問題を復習' };
  if (days <= 14) return { key: 'soon', label: '2週間以内', hint: '弱点を優先して復習' };
  if (days <= 30) return { key: 'month', label: '1か月以内', hint: '過去問で理解度を確認' };
  return { key: 'planned', label: '今後の予定', hint: '' };
}

export function examCountdownGroups(exams) {
  const dated = [];
  const undated = [];
  for (const exam of exams) {
    (exam.date && Number.isInteger(exam.days) && exam.days >= 0 ? dated : undated).push(exam);
  }
  dated.sort((a, b) => a.days - b.days || Number(b.target) - Number(a.target));
  const near = dated.filter((exam) => exam.days <= 30);
  const visible = near.length ? near : dated.slice(0, 1);
  return {
    nearCount: near.length,
    visible,
    later: dated.slice(visible.length),
    undated,
  };
}

export function examWeekday(date) {
  const timestamp = dateMs(date);
  if (timestamp === null) return null;
  const day = new Date(timestamp + JST_OFFSET).getUTCDay();
  return { day, label: '日月火水木金土'[day] };
}

export function examIllustrationUrl(id) {
  const name = /^[a-zA-Z][a-zA-Z0-9]*$/.test(id || '') ? id : 'generic';
  return new URL('../../assets/study/exam-icons/' + name + '.webp', import.meta.url).href;
}

export function emptyLedger() {
  return {
    schema: 1,
    active: null,
    sessions: [],
    plans: {},
    assessments: [],
    examResults: [],
    bookmarks: [],
    targets: DEFAULT_TARGETS.slice(),
    budget: { weekday: 1.5, holiday: 3, weeks: 48 },
  };
}

function validInterval(start, end) {
  return (
    Number.isSafeInteger(start) &&
    Number.isSafeInteger(end) &&
    start > 0 &&
    end > start &&
    end - start <= DAY_MS
  );
}

function overlaps(sessions, start, end, exceptId) {
  return sessions.some(
    (session) => session.id !== exceptId && start < session.end && end > session.start,
  );
}

export function startSession(ledger, { id, qualification, subject = '', mode, now, owner }) {
  if (ledger.active) throw Error('すでに計測中の学習があります');
  if (
    !id ||
    !qualification ||
    !owner ||
    !['nexus', 'external'].includes(mode) ||
    !Number.isSafeInteger(now) ||
    now <= 0
  )
    throw Error('学習開始情報が不正です');
  if (ledger.sessions.some((session) => session.end > now))
    throw Error('過去の学習時間と重複します');
  ledger.active = { id, qualification, subject, mode, start: now, checkedAt: now, owner };
}

export function checkpoint(ledger, id, owner, now) {
  const active = ledger.active;
  if (!active || active.id !== id || active.owner !== owner || now < active.checkedAt) return false;
  if (active.mode === 'nexus' && now - active.checkedAt > STALE_MS) {
    finishSession(ledger, id, active.checkedAt, true);
    return false;
  }
  active.checkedAt = now;
  return true;
}

export function finishSession(ledger, id, end, review = false) {
  const active = ledger.active;
  if (!active || active.id !== id) return false;
  if (end < active.start || !Number.isSafeInteger(end)) throw Error('終了時刻が不正です');
  if (end > active.start) {
    if (!validInterval(active.start, end)) throw Error('24時間以内の学習時間を確認してください');
    if (overlaps(ledger.sessions, active.start, end)) throw Error('学習時間が重複します');
    ledger.sessions.push({
      id: active.id,
      qualification: active.qualification,
      subject: active.subject,
      mode: active.mode,
      start: active.start,
      end,
      review,
    });
  }
  ledger.active = null;
  return true;
}

export function recoverSession(ledger, now) {
  const active = ledger.active;
  // A stale foreground timer only counts the last durable checkpoint. External
  // sessions deliberately remain active until the user confirms their end.
  if (active?.mode === 'nexus' && now - active.checkedAt > STALE_MS)
    return finishSession(ledger, active.id, active.checkedAt, true);
  return false;
}

export function saveManualSession(
  ledger,
  { id, qualification, subject = '', start, end, now, edit = false },
) {
  if (ledger.active) throw Error('計測中の学習を停止してから登録してください');
  if (!id || !qualification || !validInterval(start, end) || end > now)
    throw Error('開始・終了時刻を確認してください（未来の時間は登録できません）');
  const previous = ledger.sessions.find((session) => session.id === id);
  if (edit !== Boolean(previous)) throw Error('修正対象が変更されました');
  if (overlaps(ledger.sessions, start, end, id)) throw Error('他の学習時間と重複しています');
  const next = {
    id,
    qualification,
    subject,
    mode: previous?.mode || 'manual',
    start,
    end,
    review: false,
  };
  if (previous) {
    next.revisions = [
      ...(previous.revisions || []),
      {
        start: previous.start,
        end: previous.end,
        qualification: previous.qualification,
        subject: previous.subject,
        review: previous.review,
        changedAt: now,
      },
    ];
    ledger.sessions[ledger.sessions.indexOf(previous)] = next;
  } else ledger.sessions.push(next);
}

// Sync only finalized study fields, including the correction lineage.
export function timerRecord(row) {
  function interval(value) {
    const { start, end, qualification, subject, review } = value;
    if (
      !validInterval(start, end) ||
      typeof qualification !== 'string' ||
      !qualification ||
      typeof subject !== 'string' ||
      subject.length > 120 ||
      typeof review !== 'boolean'
    )
      throw Error('学習記録を確認してください');
    return { start, end, qualification, subject, review };
  }
  const { id, mode, revisions } = row;
  if (
    !id ||
    typeof id !== 'string' ||
    id.length > 100 ||
    !['manual', 'nexus', 'external'].includes(mode)
  )
    throw Error('学習記録の形式が不正です');
  const record = { id, mode, ...interval(row) };
  if (revisions)
    record.revisions = revisions.map((item, index) => {
      if (!Number.isSafeInteger(item.changedAt)) throw Error('修正時刻が不正です');
      const revision = { ...interval(item), changedAt: item.changedAt };
      if (item.branchLength !== undefined) {
        if (
          !Number.isSafeInteger(item.branchLength) ||
          item.branchLength < 0 ||
          item.branchLength > index
        )
          throw Error('修正系列が不正です');
        revision.branchLength = item.branchLength;
      }
      return revision;
    });
  return record;
}

// Keep both histories when offline timers overlap, but count each elapsed millisecond once.
function* studyIntervals(sessions, qualification) {
  let through = 0;
  const ordered = sessions
    .filter(
      (row) =>
        (!qualification || row.qualification === qualification) &&
        validInterval(row.start, row.end),
    )
    .sort((a, b) => a.start - b.start);
  for (const { start, end } of ordered) {
    if (end <= through) continue;
    yield [Math.max(through, start), end];
    through = end;
  }
}

export function timeByDay(sessions, qualification = null) {
  const totals = new Map();
  for (const [start, stop] of studyIntervals(sessions, qualification)) {
    let time = start;
    while (time < stop) {
      const day = jstDate(time);
      const end = Math.min(stop, dateMs(day) + DAY_MS);
      totals.set(day, (totals.get(day) || 0) + end - time);
      time = end;
    }
  }
  return totals;
}

export function hoursThrough(sessions, qualification, time = Infinity) {
  let total = 0;
  for (const [start, end] of studyIntervals(sessions, qualification)) {
    if (start >= time) break;
    total += Math.min(end, time) - start;
  }
  return total / HOUR_MS;
}

// Comparable, manually recorded timed mock assessments only. A score is not
// a pass probability. Extrapolation is withheld without sufficient evidence.
export function forecast(assessments, target, currentHours, weeklyHours, now, stage) {
  const rows = assessments
    .filter(
      (row) =>
        row.stage === stage &&
        Number.isSafeInteger(row.at) &&
        row.at > 0 &&
        row.at <= now &&
        Number.isFinite(row.score) &&
        row.score >= 0 &&
        row.score <= 100 &&
        Number.isFinite(row.hours) &&
        row.hours >= 0,
    )
    .sort((a, b) => a.at - b.at);
  const latest = rows.at(-1);
  if (!latest || !Number.isFinite(target) || target <= 0 || target > 100)
    return { status: 'insufficient', latest, rows };
  if (
    !Number.isFinite(currentHours) ||
    currentHours + 1e-9 < latest.hours ||
    currentHours - latest.hours > 10 ||
    now - latest.at > 30 * DAY_MS
  )
    return { status: 'stale', latest, rows };
  if (latest.score >= target) return { status: 'target', latest, rows, remaining: 0 };
  if (
    rows.length < 3 ||
    rows.some((row) => row.count < 5 || !Number.isInteger(row.count)) ||
    rows.at(-1).hours - rows[0].hours < 5
  )
    return { status: 'insufficient', latest, rows };
  const slopes = [];
  for (let i = 1; i < rows.length; i++) {
    const hours = rows[i].hours - rows[i - 1].hours;
    // Recorded cumulative hours are snapshots: corrections/imports can make
    // them nonmonotonic. Do not silently skip such intervals or rewrite history.
    if (hours <= 0 || rows[i].at <= rows[i - 1].at) return { status: 'uncertain', latest, rows };
    slopes.push((rows[i].score - rows[i - 1].score) / hours);
  }
  if (slopes.length < 2 || slopes.some((slope) => !Number.isFinite(slope) || slope <= 0))
    return { status: 'uncertain', latest, rows };
  const missing = target - latest.score;
  const remaining = Math.ceil(
    missing / ((latest.score - rows[0].score) / (latest.hours - rows[0].hours)),
  );
  const low = Math.ceil(missing / Math.max(...slopes));
  const high = Math.ceil(missing / Math.min(...slopes));
  // Never pretend later time improved the score if no further measurement.
  if (![remaining, low, high].every((value) => Number.isFinite(value) && value > 0))
    return { status: 'uncertain', latest, rows };
  if (remaining < low || remaining > high) return { status: 'uncertain', latest, rows };
  if (high > 2000) return { status: 'stale', latest, rows };
  const arrival = now + Math.ceil((remaining / weeklyHours) * 7) * DAY_MS;
  const date =
    Number.isFinite(weeklyHours) &&
    weeklyHours > 0 &&
    Number.isFinite(arrival) &&
    arrival >= now &&
    arrival < Date.UTC(9999, 11, 31)
      ? jstDate(arrival)
      : null;
  return { status: 'estimated', latest, rows, remaining, low, high, date };
}

export function masteryLevel({ checked, completed, attempts, supported = false }) {
  const ordered = attempts
    .filter((attempt) => typeof attempt.correct === 'boolean' && dateMs(attempt.date) !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  let level = checked || completed ? 1 : 0;
  if (supported) level = Math.max(level, 2);
  if (!ordered.length || !ordered.at(-1).correct) return level;
  const first = ordered.find((attempt) => attempt.correct);
  const last = ordered.at(-1);
  const interval = (dateMs(last.date) - dateMs(first.date)) / DAY_MS;
  return interval >= 30 ? 5 : interval >= 7 ? 4 : 3;
}

// Import is additive and atomic. Conflicting IDs/intervals are not overwritten.
// Preserve both branches even when only one interval contributes to totals.
// The shared branch must remain a prefix so a later sync can recognize its descendant.
export function resolveTimerConflict(pair, choice, qualificationIds, now) {
  const local = timerRecord(pair.local);
  const shared = timerRecord(pair.shared);
  if (!['local', 'shared'].includes(choice) || local.id !== shared.id || local.mode !== shared.mode)
    throw Error('学習履歴の競合候補を確認してください');
  const revisions = [];
  for (const row of [shared, local]) {
    const { start, end, qualification, subject, review } = row;
    const prior = row.revisions || [];
    // Use the recorded edit time, not the import time, for repeatable restores.
    const changedAt = prior.reduce((latest, item) => Math.max(latest, item.changedAt), end);
    for (const item of [
      ...prior,
      { start, end, qualification, subject, review, changedAt, branchLength: prior.length },
    ]) {
      if (
        !qualificationIds.includes(item.qualification) ||
        item.end > now ||
        item.changedAt < item.end ||
        item.changedAt > now
      )
        throw Error('学習履歴の競合候補を確認してください');
      revisions.push(item);
    }
  }
  return { ...(choice === 'local' ? local : shared), revisions };
}

export function mergeBackup(
  ledger,
  backup,
  qualificationIds,
  now,
  { restoreBudget = false, timerChoice } = {},
) {
  if (ledger.active) throw Error('計測を停止してから復元してください');
  if (backup?.schema !== 1 || !Array.isArray(backup.sessions) || !Array.isArray(backup.assessments))
    throw Error('学習記録のバックアップ形式が不正です');
  if (backup.active)
    throw Error('計測中のバックアップです。計測を停止したファイルを使用してください');
  if (restoreBudget) {
    const budget = backup.budget;
    const validDaily = (value) =>
      Number.isFinite(value) && value >= 0 && value <= 24 && Number.isInteger(value * 2);
    if (
      !budget ||
      !validDaily(budget.weekday) ||
      !validDaily(budget.holiday) ||
      !Number.isInteger(budget.weeks) ||
      budget.weeks < 1 ||
      budget.weeks > 52
    )
      throw Error('復元する時間予算が不正です');
  }
  const validQual = (id) => qualificationIds.includes(id);
  const validText = (value, limit) => typeof value === 'string' && value.length <= limit;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let incoming = backup.sessions;
  if (backup.timerConflicts !== undefined) {
    if (!Array.isArray(backup.timerConflicts)) throw Error('競合履歴の形式が不正です');
    const pairs = new Map();
    for (const pair of backup.timerConflicts) {
      const resolved = resolveTimerConflict(pair, timerChoice, qualificationIds, now);
      if (pairs.has(resolved.id)) throw Error('競合する記録IDが重複しています');
      pairs.set(resolved.id, { resolved, shared: timerRecord(pair.shared) });
    }
    incoming = incoming.map((row) => {
      const pair = pairs.get(row?.id);
      if (!pair) return row;
      if (!same(timerRecord(row), pair.shared)) throw Error('競合候補と学習記録が一致しません');
      pairs.delete(row.id);
      return pair.resolved;
    });
    if (pairs.size) throw Error('競合候補に対応する学習記録がありません');
  }
  if (backup.examResults !== undefined) {
    if (!Array.isArray(backup.examResults)) throw Error('受験履歴の形式が不正です');
    const current = (ledger.examResults ??= []);
    const known = new Map(current.map((row) => [row.id, row]));
    for (const row of backup.examResults) {
      if (
        !row?.id ||
        !validText(row.id, 100) ||
        !validQual(row.qualification) ||
        !Number.isInteger(row.year) ||
        row.year < 1900 ||
        row.year > Number(jstDate(now).slice(0, 4)) ||
        typeof row.passed !== 'boolean'
      )
        throw Error('受験履歴の内容が不正です');
      const old = known.get(row.id);
      if (old && !same(old, row)) throw Error('受験履歴の内容が競合しています');
      if (!old) {
        current.push(structuredClone(row));
        known.set(row.id, row);
      }
    }
  }
  // An exported snapshot may already contain overlapping timers from different devices.
  // Protect unrelated local intervals and validate every shared ID before appending.
  const incomingIds = new Set(incoming.map((row) => row?.id));
  const unrelated = ledger.sessions.filter((row) => !incomingIds.has(row.id));
  const knownSessions = new Map(ledger.sessions.map((row) => [row.id, row]));
  const additions = [];
  for (const row of incoming) {
    if (
      !row ||
      !validText(row.id, 100) ||
      !row.id ||
      !validQual(row.qualification) ||
      !validText(row.subject, 120) ||
      !['nexus', 'external', 'manual'].includes(row.mode) ||
      !validInterval(row.start, row.end) ||
      row.end > now ||
      typeof row.review !== 'boolean'
    )
      throw Error('不正な学習時間が含まれています');
    const old = knownSessions.get(row.id);
    if (old) {
      if (!same(timerRecord(old), timerRecord(row)))
        throw Error('同じ記録IDの内容が異なります。既存記録を保持します');
    } else {
      if (overlaps(unrelated, row.start, row.end)) throw Error('既存の学習時間と重複しています');
      const record = timerRecord(row);
      knownSessions.set(row.id, record);
      additions.push(record);
    }
  }
  for (const row of additions) ledger.sessions.push(row);
  for (const row of backup.assessments) {
    if (
      !row ||
      !validText(row.id, 100) ||
      !row.id ||
      !validQual(row.qualification) ||
      !validText(row.stage, 60) ||
      !row.stage ||
      !Number.isSafeInteger(row.at) ||
      row.at <= 0 ||
      row.at > now ||
      !Number.isFinite(row.score) ||
      row.score < 0 ||
      row.score > 100 ||
      !Number.isInteger(row.count) ||
      row.count < 1 ||
      row.count > 1000 ||
      !Number.isFinite(row.hours) ||
      row.hours < 0
    )
      throw Error('不正な実力測定記録が含まれています');
    const old = ledger.assessments.find((item) => item.id === row.id);
    if (old && !same(old, row)) throw Error('実力測定の内容が競合しています');
    if (!old) ledger.assessments.push(structuredClone(row));
  }
  for (const id of backup.targets || [])
    if (validQual(id) && !ledger.targets.includes(id)) ledger.targets.push(id);
  for (const [id, plan] of Object.entries(backup.plans || {})) {
    if (!validQual(id) || ledger.plans[id]) continue;
    if (
      !plan ||
      !validText(plan.stage, 60) ||
      !plan.stage ||
      !validText(plan.memo, 500) ||
      !['studying', 'planned', 'acquired'].includes(plan.status) ||
      ![plan.exam, plan.start, plan.applyStart, plan.applyEnd].every(
        (date) => date === '' || dateMs(date) !== null,
      ) ||
      !(
        plan.target === null ||
        (Number.isFinite(plan.target) && plan.target > 0 && plan.target <= 100)
      ) ||
      !(
        plan.weeklyHours === null ||
        (Number.isFinite(plan.weeklyHours) && plan.weeklyHours >= 0 && plan.weeklyHours <= 168)
      ) ||
      !(
        plan.year === null ||
        (Number.isInteger(plan.year) && plan.year >= 2000 && plan.year <= 2100)
      )
    )
      throw Error('不正な学習計画が含まれています');
    ledger.plans[id] = structuredClone(plan);
  }
  for (const key of backup.bookmarks || []) {
    if (!validText(key, 300) || !validQual(key.split('|')[0]) || key.split('|').length !== 4)
      continue;
    const bookmarks = (ledger.bookmarks ??= []);
    if (!bookmarks.includes(key)) bookmarks.push(key);
  }
  if (restoreBudget) {
    const { weekday, holiday, weeks } = backup.budget;
    ledger.budget = { weekday, holiday, weeks };
  }
}

// A single IDB readwrite transaction serializes same-origin tabs. It never
// touches the existing portal database or cloud account envelope.
export function createLedgerRepository(indexedDB) {
  let opening;
  function open() {
    if (!opening)
      opening = new Promise((resolve, reject) => {
        const request = indexedDB.open('NEXUS.study-roadmap', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('ledgers');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('学習記録DBを開けません'));
      });
    return opening;
  }
  async function access(scope, update) {
    if (typeof scope !== 'string' || !scope) throw Error('保存対象を確認できません');
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('ledgers', update ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('ledgers');
      let result;
      let failure;
      const request = store.get(scope);
      request.onsuccess = () => {
        try {
          result = request.result ?? emptyLedger();
          if (
            result.schema !== 1 ||
            !Array.isArray(result.sessions) ||
            !Array.isArray(result.assessments)
          )
            throw Error('学習記録の形式が不明です。上書きしません');
          if (update) {
            update(result);
            store.put(result, scope);
          }
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () =>
        reject(failure || transaction.error || Error('学習記録を保存できません'));
      transaction.onerror = () => {};
    });
  }
  return { read: (scope) => access(scope), update: (scope, update) => access(scope, update) };
}
