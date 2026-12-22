// EXP-α EX08: read-only selection from existing review metadata; no IO.
export function selectRecall(rows, { today, scope, kind = null, mode = 'due', limit = 30 } = {}) {
  const validateDate = (value) =>
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  const dates = new Map();
  function validDate(value) {
    if (!dates.has(value)) dates.set(value, validateDate(value));
    return dates.get(value);
  }
  if (!validDate(today) || typeof scope !== 'string' || !scope)
    throw new Error('date and scope required');
  if (!['due', 'weak', 'all'].includes(mode)) throw new Error('invalid mode');
  const kinds = new Set(['qualification', 'book', 'paper', 'encyclopedia']);
  const result = new Map();
  const identity = (item) => JSON.stringify([item.kind, item.id]);
  for (const row of rows) {
    if (
      !row ||
      !kinds.has(row.kind) ||
      (kind && kind !== row.kind) ||
      !['public', scope].includes(row.scope) ||
      typeof row.id !== 'string' ||
      !row.id ||
      typeof row.title !== 'string' ||
      !row.title.trim() ||
      row.available !== true ||
      row.deleted === true
    )
      continue;
    const due = validDate(row.due) ? row.due : null;
    const incorrect = row.lastCorrect === false;
    const weak = row.weak === true || incorrect;
    const overdue = due !== null && due <= today;
    if ((mode === 'due' && !overdue && !weak) || (mode === 'weak' && !weak)) continue;
    let reason = 'no-record';
    if (due) reason = 'scheduled';
    if (overdue) reason = 'due';
    if (weak) reason = 'weak';
    if (incorrect) reason = 'last-incorrect';
    const item = {
      kind: row.kind,
      id: row.id,
      title: row.title,
      due,
      weak,
      incorrect,
      completed: typeof row.completed === 'boolean' ? row.completed : null,
      reason,
    };
    const score = Number(incorrect) * 4 + Number(weak) * 2 + Number(overdue);
    const key = identity(item);
    const previous = result.get(key);
    if (
      !previous ||
      score > previous.score ||
      (score === previous.score && (due ?? '9999') < (previous.item.due ?? '9999'))
    )
      result.set(key, { item, score, key });
  }
  const sorted = [...result.values()].sort(
    (a, b) =>
      b.score - a.score ||
      (a.item.due ?? '9999').localeCompare(b.item.due ?? '9999') ||
      a.key.localeCompare(b.key),
  );
  const size = Number.isSafeInteger(limit) ? Math.max(1, Math.min(100, limit)) : 30;
  return { total: sorted.length, items: sorted.slice(0, size).map((x) => x.item) };
}
