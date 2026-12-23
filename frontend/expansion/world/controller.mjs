import {
  validDay,
  seriesGate,
  anomalyFoundation,
  crossScienceFoundation,
  timeMachineFoundation,
  homeSummary,
} from './foundation.mjs';
import { readSavedSeries, seriesInputVersion } from './saved-series.mjs';
import {
  createDiscoveryRange,
  researchThemes,
  themeAvailability,
  homeProjection,
} from './research-adapters.mjs';

function createCachedSeriesReader({ history, getConnection }) {
  return (spec, start, end) => {
    const connection = getConnection();
    if (!connection || typeof history?.find !== 'function') return null;
    return history.find(connection, {
      metric: spec.metricId,
      source: spec.sourceId,
      location: spec.locationId,
      kind: 'OBS',
      start,
      end,
    });
  };
}

function createExpansionController({
  getContext,
  catalog,
  selectAnomaly,
  selectTheme,
  readSeries,
  verifyRecord,
  readTimeline,
  dashboard,
  analyzeExports,
  readNormal,
}) {
  let generation = 0;
  const summaries = new Map();
  const themes = researchThemes(catalog);
  const engines = {
    dailyTrend: dashboard?.dailyTrend,
    pairedDays: dashboard?.pairedDays,
    pairRegression: dashboard?.pairRegression,
    discoveryRange: createDiscoveryRange(analyzeExports, seriesGate),
  };
  function context() {
    try {
      const c = getContext();
      if (
        c?.authorized !== true ||
        typeof c.scope !== 'string' ||
        !c.scope ||
        ['guest', 'public'].includes(c.scope) ||
        !validDay(c.date) ||
        !Number.isSafeInteger(c.generation) ||
        !Number.isFinite(Date.parse(c.asOf)) ||
        c.date > new Date(Date.parse(c.asOf) + 9 * 3600000).toISOString().slice(0, 10)
      ) {
        return null;
      }
      return { scope: c.scope, date: c.date, generation: c.generation, asOf: c.asOf };
    } catch {
      return null;
    }
  }
  function same(a, b) {
    return Boolean(
      a &&
      b &&
      a.scope === b.scope &&
      a.date === b.date &&
      a.generation === b.generation &&
      a.asOf === b.asOf,
    );
  }
  function invalidate() {
    generation++;
    summaries.clear();
  }
  async function load(before, featureId) {
    const c = context();
    if (!c || !before || before.scope !== c.scope || before.date !== c.date) {
      return { state: 'unavailable' };
    }
    if (before.generation !== c.generation || !['EX02', 'EX06', 'EX05'].includes(featureId)) {
      return { state: 'unavailable' };
    }
    const ticket = ++generation;
    summaries.delete(featureId);
    const current = () => ticket === generation && same(c, context());
    const unavailable = (reason) => ({ state: 'unavailable', reason });
    async function series(spec, start, end) {
      if (
        !current() ||
        typeof readSeries !== 'function' ||
        typeof verifyRecord !== 'function' ||
        !catalog.metrics.some((metric) => metric.id === spec?.metricId && metric.supported)
      ) {
        return unavailable('source-adapter-required');
      }
      const rows = await readSeries(spec, start, end);
      if (!current()) return { state: 'stale' };
      if (!Array.isArray(rows)) return unavailable('saved-series-not-loaded');
      return readSavedSeries({
        rows,
        spec,
        start,
        end,
        asOf: c.asOf,
        verifyRecord,
        seriesGate,
      });
    }
    let result;
    try {
      if (featureId === 'EX05') {
        if (typeof readTimeline !== 'function') return unavailable('timeline-adapter-required');
        const snapshot = await readTimeline({ scope: c.scope, date: c.date, asOf: c.asOf });
        if (!current()) return { state: 'stale' };
        if (!snapshot || !Array.isArray(snapshot.records) || snapshot.records.length > 10000) {
          return unavailable('timeline-incomplete');
        }
        result = timeMachineFoundation({
          date: c.date,
          scope: c.scope,
          currentScope: c.scope,
          records: snapshot.records,
          asOf: c.asOf,
        });
        if (snapshot.complete !== true) {
          const kinds = ['diary', 'learning', 'observation', 'news'];
          const states = snapshot.sectionStates;
          if (
            !states ||
            !kinds.some((kind) => states[kind] === 'complete') ||
            !kinds.every((kind) => ['complete', 'unavailable'].includes(states[kind])) ||
            snapshot.records.some((row) => states[row?.kind] !== 'complete')
          ) {
            return unavailable('timeline-incomplete');
          }
          if (!['ready', 'empty'].includes(result.state)) return result;
          result = {
            ...result,
            state: 'ready',
            partial: true,
            observationCoverage:
              snapshot.observationCoverage === 'representative-cache'
                ? 'representative-cache'
                : null,
            newsCoverage: ['retained-archive', 'cached-retained-archive'].includes(
              snapshot.newsCoverage,
            )
              ? snapshot.newsCoverage
              : null,
            learningCoverage:
              snapshot.learningCoverage === 'current-qualification-completions'
                ? 'current-qualification-completions'
                : null,
            sectionStates: Object.fromEntries(kinds.map((kind) => [kind, states[kind]])),
          };
        }
      } else {
        const selection = featureId === 'EX02' ? selectAnomaly?.() : selectTheme?.();
        const start = selection?.start;
        const end = c.date;
        const span = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
        if (!validDay(start) || span < 1 || span > 366) {
          return unavailable('period-required');
        }
        if (featureId === 'EX02') {
          const spec = selection.spec;
          const loaded = await series(spec, start, end);
          if (!current()) return { state: 'stale' };
          if (loaded.state !== 'ready') return loaded;
          const normal = typeof readNormal === 'function' ? await readNormal(spec, end) : null;
          if (!current()) return { state: 'stale' };
          result = anomalyFoundation({
            rows: loaded.rows,
            spec,
            start,
            end,
            asOf: c.asOf,
            engines,
            normal,
          });
        } else {
          const theme = themes.find((item) => item.id === selection.themeId);
          const left = selection.left;
          const right = selection.right;
          if (themeAvailability(theme, left, right).state !== 'ready') {
            return unavailable('research-theme-not-reviewed');
          }
          const x = await series(left, start, end);
          if (!current()) return { state: 'stale' };
          if (x.state !== 'ready') return x;
          const y = await series(right, start, end);
          if (!current()) return { state: 'stale' };
          if (y.state !== 'ready') return y;
          result = crossScienceFoundation({
            left: { spec: left, rows: x.rows },
            right: { spec: right, rows: y.rows },
            start,
            end,
            asOf: c.asOf,
            engines,
            confounders: theme.confounders,
          });
          if (result.state === 'ready') {
            const versions = await Promise.all([
              seriesInputVersion(x, left, start, end),
              seriesInputVersion(y, right, start, end),
            ]);
            if (!current()) return { state: 'stale' };
            result.series = result.series.map((item, index) => ({
              ...item,
              inputVersion: versions[index],
            }));
          }
        }
      }
      if (!current()) return { state: 'stale' };
      const summary = result.partial
        ? homeSummary(featureId, 'unavailable', null, c.asOf)
        : homeProjection(featureId, result, c.asOf, homeSummary);
      if (summary) summaries.set(featureId, { context: c, summary });
      return result;
    } catch {
      return current() ? { state: 'error' } : { state: 'stale' };
    }
  }
  function summary(featureId) {
    const cached = summaries.get(featureId);
    return same(cached?.context, context()) ? { ...cached.summary } : null;
  }
  return { load, invalidate, summary };
}

export { createCachedSeriesReader, createExpansionController };
