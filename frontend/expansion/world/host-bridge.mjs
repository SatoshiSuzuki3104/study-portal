import { validDay } from './foundation.mjs';
import { mountWorldExpansion } from './world-ui.mjs';
import { readObservationReferences } from './timeline-sources.mjs';

function readDiaryReferences(state, { scope, date, asOf }) {
  const items = state?.diaryStudy?.items;
  const unavailable = { state: 'unavailable', records: [] };
  if (
    !items ||
    typeof items !== 'object' ||
    Array.isArray(items) ||
    typeof scope !== 'string' ||
    !scope ||
    ['guest', 'public'].includes(scope) ||
    !validDay(date) ||
    !Number.isFinite(Date.parse(asOf))
  ) {
    return unavailable;
  }
  if (!Object.hasOwn(items, date)) return { state: 'complete', records: [] };
  const row = items[date];
  if (!row || row.date !== date) return unavailable;
  if (row.deleted === true) return { state: 'complete', records: [] };
  if (
    (row.deleted !== undefined && row.deleted !== false) ||
    typeof row.summary?.one !== 'string' ||
    !row.summary.one.trim() ||
    typeof row.created !== 'string' ||
    typeof row.updated !== 'string' ||
    !Number.isFinite(Date.parse(row.created)) ||
    !Number.isFinite(Date.parse(row.updated)) ||
    Date.parse(row.created) > Date.parse(row.updated) ||
    Date.parse(row.updated) > Date.parse(asOf)
  ) {
    return unavailable;
  }
  return {
    state: 'complete',
    records: [
      {
        id: date,
        scope,
        date,
        kind: 'diary',
        saved: true,
        acquiredAt: row.created,
        revisedAt: row.updated === row.created ? null : row.updated,
      },
    ],
  };
}

function readLearningReferences(state, { scope, date, asOf }) {
  const unavailable = { state: 'unavailable', records: [] };
  const learning = state?.v15?.learning;
  if (
    !learning ||
    typeof learning !== 'object' ||
    Array.isArray(learning) ||
    typeof scope !== 'string' ||
    !scope ||
    ['guest', 'public'].includes(scope) ||
    !validDay(date) ||
    !Number.isFinite(Date.parse(asOf))
  ) {
    return unavailable;
  }
  const today = new Date(Date.parse(asOf) + 9 * 3600000).toISOString().slice(0, 10);
  if (date > today) return unavailable;
  const records = [];
  for (const [id, row] of Object.entries(learning)) {
    if (!row || row.completed !== true) continue;
    // An undated completion cannot be assigned to any historical day.
    if (!validDay(row.completedDate)) return unavailable;
    if (row.completedDate !== date) continue;
    if (!id || records.length >= 2500) return unavailable;
    records.push({
      id,
      scope,
      date,
      kind: 'learning',
      saved: true,
      confirmed: true,
      timePrecision: 'date',
      acquiredAt: null,
    });
  }
  return { state: 'complete', records };
}

function createTimelineReader({
  getContext,
  getState,
  readers = {},
  readObservationSnapshot,
  catalog,
}) {
  const kinds = ['diary', 'learning', 'observation', 'news'];
  return async (query) => {
    const before = getContext();
    const scope = before?.scope;
    const date = before?.date;
    const generation = before?.generation;
    const active = () => {
      const c = getContext();
      return (
        c?.authorized === true &&
        scope === query.scope &&
        date === query.date &&
        c.scope === scope &&
        c.date === date &&
        c.generation === generation
      );
    };
    const stale = { complete: false, records: [] };
    if (before?.authorized !== true || !active()) return stale;
    const qualificationOnly = typeof readers.learning !== 'function';
    // One synchronous saved-state snapshot for both personal record categories.
    let savedState = null;
    try {
      savedState = getState();
    } catch {
      // A storage error is not an empty diary or learning record.
    }
    if (!active()) return stale;
    const sectionStates = {};
    let observationCoverage = null;
    let newsCoverage = null;
    const records = [];
    for (const kind of kinds) {
      if (!active()) return stale;
      try {
        const part =
          kind === 'diary'
            ? readDiaryReferences(savedState, query)
            : kind === 'learning' && typeof readers.learning !== 'function'
              ? readLearningReferences(savedState, query)
              : kind === 'observation' &&
                  typeof readers.observation !== 'function' &&
                  typeof readObservationSnapshot === 'function'
                ? readObservationReferences(await readObservationSnapshot(query), query, catalog)
                : await readers[kind]?.(query);
        if (!active()) return stale;
        const valid =
          part?.state === 'complete' &&
          Array.isArray(part.records) &&
          part.records.length <= 2500 &&
          part.records.every(
            (row) => row?.kind === kind && row.scope === scope && row.date === date,
          );
        sectionStates[kind] = valid ? 'complete' : 'unavailable';
        if (valid) {
          records.push(...part.records);
          if (kind === 'observation') observationCoverage = part.coverage ?? null;
          if (kind === 'news') newsCoverage = part.coverage ?? null;
        }
      } catch {
        sectionStates[kind] = 'unavailable';
      }
    }
    if (!active()) return stale;
    return {
      complete:
        !qualificationOnly &&
        observationCoverage !== 'representative-cache' &&
        !['retained-archive', 'cached-retained-archive'].includes(newsCoverage) &&
        kinds.every((kind) => sectionStates[kind] === 'complete'),
      observationCoverage,
      newsCoverage,
      learningCoverage: qualificationOnly ? 'current-qualification-completions' : 'host-reader',
      sectionStates,
      records,
    };
  };
}

function attachWorldExpansion({ document, getContext, controller, openAnalysis, openNote }) {
  const slots = [
    ['EX02', 'world500LogContent', true],
    ['EX06', 'world500StatsContent', false],
    ['EX05', 'world500DiaryContent', true],
  ];
  const mounts = [];
  const roots = [];
  if (!document || typeof controller?.load !== 'function') throw Error('host required');
  for (const [feature, anchor] of slots) {
    if (!document.getElementById(anchor) || document.getElementById('exp-beta-' + feature)) {
      throw Error('missing or duplicate host anchor');
    }
  }
  try {
    for (const [feature, anchor, first] of slots) {
      const parent = document.getElementById(anchor);
      const root = document.createElement('section');
      root.id = 'exp-beta-' + feature;
      root.className = 'card';
      roots.push(root);
      if (first) parent.prepend(root);
      else parent.append(root);
      mounts.push(
        mountWorldExpansion(root, feature, {
          getContext,
          load: controller.load,
          openAnalysis,
          openNote,
        }),
      );
    }
  } catch (error) {
    for (const mount of mounts) mount.dispose();
    for (const root of roots) root.remove();
    throw error;
  }
  let disposed = false;
  return {
    refresh() {
      if (disposed) return;
      controller.invalidate();
      for (const mount of mounts) mount.refresh();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      controller.invalidate();
      for (const mount of mounts) mount.dispose();
      for (const root of roots) root.remove();
    },
  };
}

export { readDiaryReferences, readLearningReferences, createTimelineReader, attachWorldExpansion };
