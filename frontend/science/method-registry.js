/* Explicit adapters for the independently developed research methods. */
function createScienceMethodRegistry(dependencies) {
  const methods = [];
  const add = (id, minSeries, maxSeries, minDays, requiresContiguous, run) => {
    methods.push({
      id,
      revision: '1',
      minSeries,
      maxSeries,
      minDays,
      minCoverage: 0.8,
      requiresContiguous,
      run,
    });
  };
  const single = (input) => new Map(input.dailySeries[0]);
  if (typeof dependencies.partial === 'function') {
    add('partial-correlation', 3, 3, 10, false, (input) => {
      const rows = input.rows.map(([x, y, z]) => ({ x, y, z }));
      const result = dependencies.partial(rows);
      return { ...result, status: result.reason || 'descriptive_only' };
    });
  }
  if (typeof dependencies.autocorrelation === 'function') {
    add('autocorrelation', 1, 1, 10, false, (input, parameters) => {
      const values = single(input);
      const { start, end } = input;
      const result = dependencies.autocorrelation(values, start, end, parameters.maxLag);
      const available = result.profile.filter((point) => Number.isFinite(point.r)).length;
      let status = 'partial_result';
      if (available === 0) status = 'insufficient_data';
      else if (available === result.profile.length) status = 'descriptive_only';
      return { ...result, status };
    });
  }
  if (typeof dependencies.spectrum === 'function') {
    add('fft', 1, 1, 16, true, (input) => dependencies.spectrum(single(input)));
  }
  if (typeof dependencies.seasonal === 'function') {
    add('seasonal-decomposition', 1, 1, 6, true, (input, parameters) => {
      return dependencies.seasonal(single(input), parameters.period);
    });
  }
  if (typeof dependencies.regression === 'function') {
    add('multiple-regression', 2, 12, 10, false, (input) => {
      const count = input.metadata.length - 1;
      const rows = input.rows.map(([y, ...x]) => ({ y, x }));
      return dependencies.regression(rows, count, Math.max(10, count + 2));
    });
  }
  if (typeof dependencies.pca === 'function') {
    add('pca', 2, 12, 10, false, (input) => dependencies.pca(input.rows, input.metadata.length));
  }
  if (typeof dependencies.meanShift === 'function') {
    add('mean-shift', 1, 1, 20, true, (input, parameters) => {
      const values = input.rows.map(([value]) => value);
      return dependencies.meanShift(values, parameters.minSegment);
    });
  }
  return methods;
}
