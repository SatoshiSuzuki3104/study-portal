import { validDay, validTimestamp } from './foundation.mjs';
import { createExpansionController } from './controller.mjs';
import { attachWorldExpansion, createTimelineReader } from './host-bridge.mjs';

function createPortalAccess({ getDiscoveryContext, getDatabase, getDate, now = Date.now }) {
  let active = null;
  let generation = 0;
  function scope() {
    try {
      const db = getDatabase();
      if (!db?.ready || db.fault || db.stats().pending !== 0) return null;
      const c = getDiscoveryContext();
      return typeof c?.scope === 'string' &&
        c.scope.startsWith('techStudyPortal.v2.account.') &&
        Number.isSafeInteger(c.completed) &&
        c.completed >= 0
        ? c.scope
        : null;
    } catch {
      return null;
    }
  }
  function refresh() {
    generation++;
    active = null;
    const owner = scope();
    const date = getDate();
    if (!owner || !validDay(date)) return;
    const asOf = new Date(now()).toISOString();
    active = { authorized: true, scope: owner, date, generation, asOf };
  }
  function getContext() {
    if (!active) return null;
    if (scope() !== active.scope || getDate() !== active.date) {
      clear();
      return null;
    }
    return { ...active };
  }
  function getState() {
    const c = getContext();
    if (!c) return null;
    const record = getDatabase().read(c.scope, null);
    const after = getContext();
    if (!after || after.generation !== c.generation || after.scope !== c.scope) return null;
    return record?.state ?? null;
  }
  function clear() {
    generation++;
    active = null;
  }
  return { refresh, getContext, getState, clear };
}

function createCurrentObservationReader(readCurrent) {
  return (query) => {
    if (typeof readCurrent !== 'function') return null;
    const snapshot = readCurrent();
    if (
      snapshot?.date !== query.date ||
      snapshot.loaded !== true ||
      !Array.isArray(snapshot.rows) ||
      !validTimestamp(snapshot.loadedAt) ||
      Date.parse(snapshot.loadedAt) > Date.parse(query.asOf)
    ) {
      return null;
    }
    return { date: query.date, coverage: 'representative-cache', rows: snapshot.rows };
  };
}

function installPortalExpansion({
  document,
  events,
  getDiscoveryContext,
  getDatabase,
  getDate,
  now,
  catalog,
  readCurrent,
  readers,
  analysis,
  openAnalysis,
  saveNote,
}) {
  const access = createPortalAccess({ getDiscoveryContext, getDatabase, getDate, now });
  const readTimeline = createTimelineReader({
    getContext: access.getContext,
    getState: access.getState,
    catalog,
    readers,
    readObservationSnapshot: createCurrentObservationReader(readCurrent),
  });
  const controller = createExpansionController({
    ...analysis,
    getContext: access.getContext,
    catalog,
    readTimeline,
  });
  const host = attachWorldExpansion({
    document,
    getContext: access.getContext,
    controller,
    openAnalysis,
    saveNote,
  });
  let disposed = false;
  function refresh() {
    if (disposed) return;
    access.clear();
    host.refresh();
    access.refresh();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    access.clear();
    events?.removeEventListener('nexus-discovery-context', refresh);
    host.dispose();
  }
  events?.addEventListener('nexus-discovery-context', refresh);
  refresh();
  return { refresh, dispose, summary: controller.summary };
}

export { createPortalAccess, createCurrentObservationReader, installPortalExpansion };
