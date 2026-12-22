// EX10: render existing authorized summaries; never initialize provider modules.
const FEATURES = [
  ['EX02', '今日の世界の変化'],
  ['EX08', '今日の復習候補'],
  ['EX06', '今日の研究テーマ'],
  ['EX04', '今日の実務学習'],
  ['EX05', '過去の今日'],
];

function projectHome(context) {
  const unavailable = (featureId, title) => ({ featureId, title, state: 'unavailable' });
  return FEATURES.map(([featureId, title]) => {
    const fallback = unavailable(featureId, title);
    if (
      context?.authorized !== true ||
      typeof context.scope !== 'string' ||
      !context.scope ||
      !Array.isArray(context.summaries)
    ) {
      return fallback;
    }
    const rows = context.summaries.filter((row) => row?.featureId === featureId);
    if (rows.length !== 1) return fallback;
    const row = rows[0];
    if (row.scope !== context.scope || row.date !== context.date || row.integrated !== true) {
      return fallback;
    }
    if (!['ready', 'empty', 'stale', 'unavailable', 'error'].includes(row.state)) {
      return fallback;
    }
    if (!['ready', 'empty', 'stale'].includes(row.state)) {
      return { ...fallback, state: row.state };
    }
    if (
      !Number.isSafeInteger(row.count) ||
      row.count < 0 ||
      (row.state === 'empty' && row.count !== 0) ||
      (row.state === 'ready' && row.count === 0) ||
      typeof row.asOf !== 'string' ||
      !/(?:Z|[+-]\d{2}:\d{2})$/.test(row.asOf) ||
      !Number.isFinite(Date.parse(row.asOf)) ||
      !Number.isFinite(context.now) ||
      Date.parse(row.asOf) > context.now
    ) {
      return fallback;
    }
    return { featureId, title, state: row.state, count: row.count, asOf: row.asOf };
  });
}

function startupDestination(value) {
  return value === 'home' ? 'home' : 'academy';
}

function mountNexusToday(root, getContext, navigate) {
  let disposed = false;
  let generation = 0;
  function render() {
    if (disposed) return;
    const token = ++generation;
    root.replaceChildren();
    let context;
    try {
      context = getContext();
    } catch {
      context = null;
    }
    const node = (tag, value) => {
      const item = root.ownerDocument.createElement(tag);
      item.textContent = value;
      return item;
    };
    root.append(node('h3', 'NEXUS TODAY'));
    if (context?.authorized !== true || typeof context.scope !== 'string' || !context.scope) {
      root.append(node('p', '利用不可：本人確認が必要です。'));
      return;
    }
    const scope = context.scope;
    const date = context.date;
    const labels = {
      ready: '件',
      empty: '対象なし',
      stale: '古い要約',
      unavailable: '利用不可',
      error: '取得失敗',
    };
    function appendRoute(featureId, label) {
      const button = node('button', label);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (disposed || token !== generation) return;
        let live;
        try {
          live = getContext();
        } catch {
          live = null;
        }
        if (live?.authorized !== true || live.scope !== scope || live.date !== date) {
          render();
          return;
        }
        const allowed =
          featureId === 'EX01'
            ? live.searchAvailable === true
            : projectHome(live).some(
                (card) => card.featureId === featureId && card.state === 'ready',
              );
        if (allowed && typeof navigate === 'function') navigate(featureId);
      });
      root.append(button);
    }
    if (context.searchAvailable === true) appendRoute('EX01', '共通横断検索');
    for (const card of projectHome(context)) {
      root.append(node('h4', card.title));
      const value = card.state === 'ready' ? card.count + labels.ready : labels[card.state];
      root.append(node('p', value + (card.asOf ? ' ｜ ' + card.asOf : '')));
      if (card.state === 'ready') appendRoute(card.featureId, '詳細を開く：' + card.title);
    }
  }
  render();
  return {
    refresh: render,
    dispose: () => {
      disposed = true;
      generation++;
      root.replaceChildren();
    },
  };
}

export { projectHome, startupDestination, mountNexusToday };
