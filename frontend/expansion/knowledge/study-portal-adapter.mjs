import { createAlphaRuntime } from './alpha-runtime.mjs';

// The coordinator supplies existing Study Portal lexical functions.
export function createStudyPortalAlpha(api) {
  const required = [
    'portalDiscoveryContext',
    'todayJST',
    'sp32ReviewRows',
    'sp40SearchRows',
    'sp40Move',
    'learn',
    'activityDateLabel',
    'paperRows',
    'paperKeywords',
    'paperDue',
    'workRows',
    'text417Rows',
    'text417Label',
    'hasDraft',
    'confirm',
    'newId',
    'now',
  ];
  for (const name of required) {
    if (typeof api[name] !== 'function') throw new Error('missing host callback: ' + name);
  }

  function context() {
    return api.portalDiscoveryContext();
  }

  function navigate(mode, id) {
    if (!context()) return false;
    if (api.hasDraft() && !api.confirm('未保存の入力があります。切り替えますか？')) return false;
    if (!context()) return false;
    api.sp40Move({ mode, id });
    return true;
  }

  function qualificationRows() {
    return api.sp40SearchRows().filter((row) => row.mode === 'qual');
  }

  const sources = {
    work: {
      rows: api.workRows,
      navigate: (id) => navigate('practice', id),
    },
    books: {
      rows: api.text417Rows,
      label: api.text417Label,
      navigate: (id) => navigate('text', id),
      review: api.bookReview,
    },
  };
  if (api.catalog) sources.catalog = api.catalog;
  if (api.encyclopedia) sources.encyclopedia = api.encyclopedia;

  const runtime = createAlphaRuntime({
    context,
    today: api.todayJST,
    study: {
      reviewRows: api.sp32ReviewRows,
      searchRows: qualificationRows,
      learn: api.learn,
      label: api.activityDateLabel,
      navigate: (id) => navigate('qual', id),
    },
    paper: {
      rows: api.paperRows,
      keywords: api.paperKeywords,
      due: api.paperDue,
      navigate: (id) => navigate('paper', id),
    },
    sources,
    storage: api.storage,
    newId: api.newId,
    now: api.now,
    confirm: api.confirm,
  });

  // A status event is not an authoritative transition-start hook.
  // The host must also call onAccountChange before replacing private state.
  let scope = context()?.scope ?? null;
  function syncContext() {
    const next = context()?.scope ?? null;
    if (next !== scope) {
      scope = next;
      runtime.onAccountChange();
    }
  }
  const events = api.events;
  events?.addEventListener('nexus-discovery-context', syncContext);

  function dispose() {
    events?.removeEventListener('nexus-discovery-context', syncContext);
    runtime.dispose();
  }
  return { ...runtime, dispose };
}
