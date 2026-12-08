/* Explicit dependency injection; no implicit loading or statistical inference. */
function createScienceAnalysisEngine({ prepare, methods }) {
  if (typeof prepare !== 'function') throw new TypeError('input adapter required');
  const registry = new Map();
  for (const method of methods) {
    if (
      typeof method.id !== 'string' ||
      !method.id ||
      registry.has(method.id) ||
      typeof method.revision !== 'string' ||
      !method.revision ||
      typeof method.run !== 'function' ||
      !Number.isInteger(method.minSeries) ||
      !Number.isInteger(method.maxSeries) ||
      method.minSeries < 1 ||
      method.maxSeries > 12 ||
      method.minSeries > method.maxSeries ||
      !Number.isInteger(method.minDays) ||
      method.minDays < 1 ||
      !Number.isFinite(method.minCoverage) ||
      method.minCoverage < 0 ||
      method.minCoverage > 1
    ) {
      throw new TypeError('invalid method registration');
    }
    registry.set(method.id, Object.freeze({ ...method }));
  }
  async function run({ methodId, series, start, end, parameters = {} }) {
    const method = registry.get(methodId);
    const base = { schema: 'nexus.analysis-result.v1', methodId };
    if (!method) return { ...base, status: 'unavailable', result: null };
    const info = { ...base, revision: method.revision, start, end };
    if (series.length < method.minSeries || series.length > method.maxSeries) {
      return { ...info, status: 'invalid_series_count', result: null };
    }
    const input = prepare(series, start, end);
    const quality = {
      expectedDays: input.expectedDays,
      completeDays: input.completeDays,
      completeCoverage: input.completeCoverage,
      contiguous: input.contiguous,
      metadata: input.metadata,
    };
    const response = { ...info, quality, parameters };
    if (
      input.completeDays < method.minDays ||
      input.completeCoverage < method.minCoverage ||
      (method.requiresContiguous && !input.contiguous)
    ) {
      return { ...response, status: 'insufficient_data', result: null };
    }
    const result = await method.run(input, parameters);
    if (!result || typeof result.status !== 'string') {
      throw new TypeError('method must return explicit status');
    }
    return {
      ...response,
      status: result.status,
      result,
      warnings: ['exploratory_only', 'causality_not_established'],
    };
  }
  return { run, availableMethods: () => [...registry.keys()] };
}
