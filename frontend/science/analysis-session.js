/* Compose the existing science modules; no network, DOM or persistence. */
function createScienceAnalysisSession({ cryptoProvider, sourceRevision }) {
  if (typeof sourceRevision !== 'string' || !sourceRevision.trim()) {
    throw new TypeError('source revision required');
  }
  const replay = createScienceReproducibility(cryptoProvider);
  const engine = createScienceAnalysisEngine({
    prepare: prepareScienceDailyInput,
    methods: createScienceMethodRegistry({
      partial: sciencePartialCorrelation,
      autocorrelation: scienceAutocorrelationProfile,
      ...createSciencePeriodicAnalysis(),
      regression: scienceMultipleRegression,
      ...createScienceStructureAnalysis(),
    }),
  });
  const snapshot = (value) => JSON.parse(replay.canonical(value));
  async function run({ methodId, series, start, end, parameters = {} }) {
    // The caller supplies only selected public observation records and their provenance.
    const request = snapshot({ methodId, series, start, end, parameters });
    const analysis = await engine.run(request);
    if (
      !analysis.result ||
      !['descriptive_only', 'partial_result', 'candidate_only'].includes(analysis.status)
    ) {
      return { analysis, createRecord: null, recordUnavailableReason: 'analysis_not_recordable' };
    }
    let result;
    try {
      result = snapshot(analysis);
    } catch (error) {
      if (error?.name !== 'TypeError' && error?.name !== 'RangeError') throw error;
      return { analysis, createRecord: null, recordUnavailableReason: 'noncanonical_result' };
    }
    // Hash only when explicitly requested. The record is not a storage operation.
    const createRecord = () =>
      replay.manifest({
        method: result.methodId,
        revision: result.revision,
        sourceRevision,
        parameters: request.parameters,
        input: { series: request.series, start: request.start, end: request.end },
        result,
      });
    return { analysis, createRecord, recordUnavailableReason: null };
  }
  return { run, availableMethods: engine.availableMethods, verifyRecord: replay.verify };
}
