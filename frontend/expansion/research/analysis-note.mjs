// Build the research workspace's v1 note from an already gated EX06 result.
export function analysisNote(result) {
  if (
    result?.state !== 'ready' ||
    result.interpretation !== 'association-not-causation' ||
    !Number.isFinite(result.r) ||
    Math.abs(result.r) > 1 ||
    !Number.isSafeInteger(result.n) ||
    result.n < 10 ||
    result.series?.length !== 2 ||
    !result.series.every((series) => /^sha256:[a-f0-9]{64}$/.test(series.inputVersion ?? ''))
  ) {
    return null;
  }
  return JSON.stringify({
    version: 1,
    question: '観測系列間にどのような関連があるか',
    context: result.start + ' ～ ' + result.end + ' / n=' + result.n,
    findings: ['Pearson r=' + result.r + '（相関は因果関係を示しません）'],
    unknowns: [result.uncertainty, ...result.confounders],
    nextSteps: ['出典・対象期間・入力識別子を照合し、条件を変えて関連の強さを確認する。'],
    sources: result.series.map((series) => ({
      type: '白書・統計資料',
      title: series.metricId,
      publisher: series.sourceId,
      date: '',
      url: '',
      scope: '部分閲覧',
      claim: [series.location, series.unit, series.timeBasis, series.aggregation].join(' / '),
      limitations: series.origin + ' / ' + series.inputVersion,
    })),
  });
}
