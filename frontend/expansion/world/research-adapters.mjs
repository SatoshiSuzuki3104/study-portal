function createDiscoveryRange(analyzeExports, seriesGate) {
  return (rows, spec, start, end, asOf) => {
    if (typeof analyzeExports !== 'function' || typeof seriesGate !== 'function') return null;
    const gate = seriesGate(rows, spec, start, end, asOf);
    if (gate.state !== 'ready' || gate.n < 8 || gate.n > 31) return null;
    const fields = [
      'metric_id',
      'local_date',
      'location_id',
      'source_id',
      'data_type',
      'value_numeric',
      'canonical_unit',
      'valid_from',
      'valid_to',
      'status',
      'quality_flag',
      'source_url',
    ];
    const csvCell = (value) => '"' + String(value).replaceAll('"', '""') + '"';
    const selected = rows.filter((row) => row.date >= start && row.date <= end);
    const csv = [
      fields.map(csvCell).join(','),
      ...selected.map((row) =>
        [
          row.metricId,
          row.date,
          row.locationId,
          row.sourceId,
          row.type,
          row.value,
          row.unit,
          row.validFrom,
          row.validTo,
          'OBSERVED',
          'verified',
          row.origin,
        ]
          .map(csvCell)
          .join(','),
      ),
    ].join('\n');
    try {
      const result = analyzeExports([csv], end);
      if (
        result?.today !== end ||
        result.accepted !== gate.n ||
        result.excluded !== 0 ||
        !Array.isArray(result.changes) ||
        result.total !== result.changes.length ||
        result.total > 1
      ) {
        return null;
      }
      if (!result.total) return { candidate: false };
      const change = result.changes[0];
      if (
        change.metric !== spec.metricId ||
        change.source !== spec.sourceId ||
        change.location !== spec.locationId ||
        change.unit !== spec.unit ||
        change.count !== gate.n - 1 ||
        change.start !== start ||
        change.value !== gate.values.get(end) ||
        !Number.isFinite(change.min) ||
        !Number.isFinite(change.max) ||
        change.min > change.max ||
        (change.value >= change.min && change.value <= change.max)
      ) {
        return null;
      }
      return { candidate: true, min: change.min, max: change.max, count: change.count };
    } catch {
      return null;
    }
  };
}

function researchThemes(catalog) {
  const themes = [
    ['temperature-demand', '気温と電力需要', 'WX.01', 'PWR.02', ['曜日', '季節', '供給区域']],
    ['sun-solar', '日射と太陽光出力', 'WX.25', 'PWR.08', ['設備容量', '出力制御', '雲量']],
    ['wind-power', '風速と風力出力', 'WX.15', 'PWR.09', ['風車地点', '設備容量', '出力制御']],
    ['rain-river', '降水と河川流量', 'WX.19', 'RIV.03', ['流域', '時間遅れ', 'ダム操作']],
    ['wind-particles', '風速とPM2.5', 'WX.15', 'AIR.01', ['風向', '発生源', '観測種別']],
    ['pressure-wave', '気圧と有義波高', 'WX.13', 'SEA.21', ['風速', '海域', 'うねり']],
  ];
  if (!Array.isArray(catalog?.metrics)) return [];
  const byId = new Map(catalog.metrics.map((metric) => [metric.id, metric]));
  return themes.flatMap(([id, title, left, right, confounders]) => {
    const a = byId.get(left);
    const b = byId.get(right);
    if (!a || !b || a.category === b.category) return [];
    return [
      {
        id,
        title,
        metrics: [left, right],
        labels: [a.name, b.name],
        units: [a.unit, b.unit],
        confounders,
        state: 'unreviewed',
      },
    ];
  });
}

function themeAvailability(theme, left, right) {
  if (
    !theme ||
    !left ||
    !right ||
    left.metricId !== theme.metrics[0] ||
    right.metricId !== theme.metrics[1] ||
    left.reviewed !== true ||
    right.reviewed !== true ||
    left.type !== 'OBS' ||
    right.type !== 'OBS' ||
    left.frequency !== 'daily' ||
    right.frequency !== 'daily' ||
    left.unit !== theme.units[0] ||
    right.unit !== theme.units[1] ||
    !left.locationId ||
    left.locationId !== right.locationId ||
    !left.dayBoundary ||
    left.dayBoundary !== right.dayBoundary
  ) {
    return { state: 'unavailable', reason: 'reviewed-comparable-series-required' };
  }
  return { state: 'ready', themeId: theme.id, confounders: [...theme.confounders] };
}

function homeProjection(featureId, result, asOf, homeSummary) {
  if (typeof homeSummary !== 'function') return null;
  const state = result?.state;
  let count = null;
  if (state === 'ready') {
    if (featureId === 'EX02') {
      if (result.short?.state !== 'ready') return homeSummary(featureId, 'unavailable', null, asOf);
      count = result.short.candidate === true ? 1 : 0;
    } else if (featureId === 'EX05') {
      if (!result.sections) return homeSummary(featureId, 'unavailable', null, asOf);
      const sections = ['diary', 'learning', 'observation', 'news'];
      if (!sections.every((key) => Array.isArray(result.sections[key]))) return null;
      count = sections.reduce((total, key) => total + result.sections[key].length, 0);
    } else if (featureId === 'EX06') {
      count = 1;
    }
  }
  return homeSummary(featureId, state, count, asOf);
}

export { createDiscoveryRange, researchThemes, themeAvailability, homeProjection };
