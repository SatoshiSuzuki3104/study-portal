// Read-only, explicit observation-to-research draft handoff. No network or storage.

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function cleanText(value, limit) {
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value)) return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= limit ? trimmed : null;
}

function validSnapshot(value) {
  const text = cleanText(value, 160);
  if (!text) return null;
  // The observation dashboard uses [model_run_at, issued_at, fetched_at].
  let stamps = [text];
  if (text.startsWith('[')) {
    try {
      stamps = JSON.parse(text);
    } catch {
      return null;
    }
    if (!Array.isArray(stamps) || stamps.length !== 3) return null;
  }
  const isStamp = (stamp) =>
    typeof stamp === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(stamp) &&
    validDay(stamp.slice(0, 10)) &&
    Number.isFinite(Date.parse(stamp));
  if (!stamps.some(isStamp) || !stamps.every((stamp) => stamp === '' || isStamp(stamp))) {
    return null;
  }
  return text;
}

// Preserve the dashboard's public observation identity; never infer it from display labels.
function readSeriesIdentity(key, row) {
  if (typeof key !== 'string' || key.length > 1200) return null;
  let parts;
  try {
    parts = JSON.parse(key);
  } catch {
    return null;
  }
  if (
    !Array.isArray(parts) ||
    parts.length !== 32 ||
    JSON.stringify(parts) !== key ||
    [row.id, row.source, row.location, row.kind, row.unit].some(
      (value, index) => parts[index] !== value,
    ) ||
    parts[31] !== (row.snapshot ?? null)
  ) {
    return null;
  }
  const scalar = (value) =>
    value === null ||
    (typeof value === 'string' && value.length <= 160 && !/[\u0000-\u001f\u007f]/.test(value)) ||
    (typeof value === 'number' && Number.isFinite(value));
  if (!parts.slice(0, 30).every(scalar)) return null;
  const window = parts[30];
  if (
    window !== null &&
    (!Array.isArray(window) ||
      window.length !== 2 ||
      !window.every(Number.isFinite) ||
      window[1] <= 0)
  ) {
    return null;
  }
  return parts;
}

export function buildObservationResearchDraft(selection, catalog) {
  if (!selection || !(catalog instanceof Map)) return null;
  const { series, start, end, period, style } = selection;
  if (!validDay(start) || !validDay(end) || start > end) return null;
  if (!['day', 'month', 'year', 'hour'].includes(period)) return null;
  if (!Array.isArray(series) || !series.length || series.length > 4) return null;
  // Transformed, text and event charts need a separate evidence contract.
  if (!['line', 'bar', 'point', 'stack', 'snapshot'].includes(style)) return null;
  const rows = [];
  const keyed = series.some((item) => item && Object.hasOwn(item, 'key'));
  const seen = new Set();
  for (const item of series) {
    if (!item || item.valueType === 'text') return null;
    const metric = catalog.get(item.id);
    const id = cleanText(item.id, 40);
    const name = cleanText(metric?.name, 120);
    const source = cleanText(item.source, 100);
    const unit = cleanText(item.unit, 40);
    const location = cleanText(item.location, 100);
    const kind = item.kind;
    if (!id || !name || !source || !unit || !location || metric?.supported !== true) return null;
    if (!['OBS', 'FCST', 'ANALYSIS', 'DERIVED', 'CALC'].includes(kind)) return null;
    const snapshot = kind === 'FCST' ? validSnapshot(item.snapshot) : null;
    if (kind === 'FCST' && !snapshot) return null;
    const row = { id, name, source, unit, location, kind, ...(snapshot ? { snapshot } : {}) };
    if (keyed) {
      const identity = readSeriesIdentity(item.key, row);
      if (!identity) return null;
      row.identity = identity;
    }
    const key = keyed ? item.key : JSON.stringify([id, source, unit, location, kind, snapshot]);
    if (seen.has(key)) return null;
    seen.add(key);
    rows.push(row);
  }
  const names = [...new Set(rows.map((row) => row.name))];
  const question = `${names.join('・')}の変動を説明する原理、関連研究、検証方法は何か？`;
  const context = JSON.stringify({
    note: 'グラフの表示条件のみ。数値・因果関係・品質・原典の真正性は未照合。',
    identityStatus: keyed ? 'dashboard_identity' : 'display_metadata_only',
    start,
    end,
    period,
    series: rows,
  });
  return question.length <= 500 && context.length <= 2000 ? { question, context } : null;
}

export function createObservationResearchHandoff({
  catalog,
  getSession,
  openResearch,
  document,
  confirmReplace,
}) {
  if (
    typeof getSession !== 'function' ||
    typeof openResearch !== 'function' ||
    !document ||
    typeof confirmReplace !== 'function'
  ) {
    throw new Error('research handoff host required');
  }
  return function handoff(selection) {
    const initial = getSession();
    const scope = initial?.scope;
    const epoch = initial?.epoch;
    if (
      initial?.authorized !== true ||
      typeof scope !== 'string' ||
      !scope.trim() ||
      ['guest', 'public'].includes(scope) ||
      !Number.isSafeInteger(epoch) ||
      epoch < 0
    ) {
      return 'unavailable';
    }
    const active = () => {
      const current = getSession();
      return current?.authorized === true && current.scope === scope && current.epoch === epoch;
    };
    const draft = buildObservationResearchDraft(selection, catalog);
    if (!draft) return 'unsupported';
    return applyResearchDraft(draft, { active, openResearch, document, confirmReplace });
  };
}

// Shared by verified selections and the title-only local chart shortcut.
export function applyResearchDraft(draft, { active, openResearch, document, confirmReplace }) {
  if (!active() || openResearch() !== true || !active()) return 'unavailable';
  const question = document.getElementById('paperResearchQuestion');
  const context = document.getElementById('paperResearchContext');
  const EventClass = document.defaultView?.Event;
  if (!question || !context || typeof EventClass !== 'function') return 'unavailable';
  if (
    (question.value.trim() || context.value.trim()) &&
    (question.value !== draft.question || context.value !== draft.context) &&
    !confirmReplace()
  ) {
    return 'cancelled';
  }
  if (!active()) return 'unavailable';
  if (
    document.getElementById('paperResearchQuestion') !== question ||
    document.getElementById('paperResearchContext') !== context
  ) {
    return 'unavailable';
  }
  question.value = draft.question;
  context.value = draft.context;
  question.dispatchEvent(new EventClass('input', { bubbles: true }));
  question.focus();
  return 'ready';
}

const mountedActions = new WeakSet();

export function mountObservationResearchAction(root, { readSelection, handoff }) {
  if (
    !root?.ownerDocument ||
    typeof readSelection !== 'function' ||
    typeof handoff !== 'function'
  ) {
    throw new Error('research action host required');
  }
  if (mountedActions.has(root)) throw new Error('duplicate research action');
  const doc = root.ownerDocument;
  const button = doc.createElement('button');
  const status = doc.createElement('span');
  button.type = 'button';
  button.textContent = 'このグラフから文献探究';
  status.setAttribute('role', 'status');
  const messages = {
    ready: '探究の下書きを入力しました。内容を確認してから生成してください。',
    unsupported: 'この表示条件は引き継げません。数値系列を1〜4件選んでください。',
    cancelled: '入力済みの探究内容を保持しました。',
    unavailable: '探究画面または認証状態を確認してください。',
  };
  let disposed = false;
  const click = () => {
    if (disposed || !root.isConnected) return;
    try {
      status.textContent = messages[handoff(readSelection())] ?? messages.unavailable;
    } catch {
      status.textContent = messages.unavailable;
    }
  };
  button.addEventListener('click', click);
  root.append(button, status);
  mountedActions.add(root);
  return () => {
    if (disposed) return;
    disposed = true;
    mountedActions.delete(root);
    button.removeEventListener('click', click);
    button.remove();
    status.remove();
  };
}
