import { validDay, validTimestamp } from './foundation.mjs';
import { createExpansionController } from './controller.mjs';
import { attachWorldExpansion, createTimelineReader } from './host-bridge.mjs';
import { readNewsReferences } from './timeline-sources.mjs';

function createPortalAccess({ account, getDate, now = Date.now }) {
  let active = null;
  let generation = 0;
  function scope() {
    try {
      const owner = account.owner();
      return typeof owner === 'string' && owner && !['guest', 'public'].includes(owner)
        ? owner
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
    const state = account.read(c.scope);
    const after = getContext();
    if (!after || after.generation !== c.generation || after.scope !== c.scope) return null;
    return state ?? null;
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
  account,
  getDate,
  now,
  catalog,
  readCurrent,
  readers,
  readNewsArchive,
  analysis,
  openAnalysis,
  openNote,
}) {
  const access = createPortalAccess({ account, getDate, now });
  const readTimeline = createTimelineReader({
    getContext: access.getContext,
    getState: access.getState,
    catalog,
    readers: {
      ...readers,
      ...(typeof readNewsArchive === 'function' && typeof readers?.news !== 'function'
        ? { news: async (query) => readNewsReferences(await readNewsArchive(), query) }
        : {}),
    },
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
    openNote,
  });
  let disposed = false;
  function refresh() {
    if (disposed) return;
    access.refresh();
    host.refresh();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    access.clear();
    host.dispose();
  }
  refresh();
  return { refresh, dispose, getContext: access.getContext, summary: controller.summary };
}

export { createPortalAccess, createCurrentObservationReader, installPortalExpansion };
