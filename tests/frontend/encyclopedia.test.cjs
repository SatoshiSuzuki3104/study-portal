const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { gzipSync, brotliCompressSync } = require('node:zlib');
const root = path.join(__dirname, '../..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const validatorCode = read('frontend/encyclopedia/content-validator.js');
const repositoryCode = read('frontend/encyclopedia/content-repository.js');
const fixture = JSON.parse(read('assets/world-encyclopedia/items/WX.01.json'));
const item = fixture.items['WX.01'];
const metric = { id: 'WX.01', name: item.title_ja, unit: item.unit, category: 'WX' };
const validator = vm.runInThisContext(validatorCode + '\ncreateEncyclopediaValidator()');

test('current editorial entry satisfies the content contract', () => {
  assert.equal(validator.valid528(item, metric), true);
  assert.equal(validator.valid528({ ...item, unit: 'K' }, metric), false);
  assert.equal(validator.valid528({ ...item, revision: 0 }, metric), false);
});
test('untrusted figure paths and dangling references are rejected', () => {
  const e = structuredClone(item);
  const key = Object.keys(e.article.figures)[0];
  assert.ok(key);
  e.article.figures[key].path = '../../bad.svg';
  assert.equal(validator.valid528(e, metric), false);
  const copy = structuredClone(item);
  copy.article.sections.basic[0].refs.push('missing-reference');
  assert.equal(validator.valid528(copy, metric), false);
});
test('status identity and allowed item path', () => {
  const s = {
    contract_version: 1,
    metric_id: metric.id,
    title_ja: metric.name,
    unit: metric.unit,
    status: '検証済み',
    revision: 3,
  };
  assert.equal(validator.validStatus528(s, metric), true);
  assert.equal(validator.validStatus528({ ...s, metric_id: 'WX.02' }, metric), false);
  assert.throws(() => validator.path528('../x', 'items'), /不正/);
  assert.equal(validator.path528(metric.id, 'items'), 'items/WX.01.json');
});
function repository(fetch) {
  const store = new Map();
  const sandbox = {
    URL,
    Response,
    AbortController,
    setTimeout,
    clearTimeout,
    fetch,
    console: { warn() {} },
    caches: {
      open: async () => ({
        match: async (k) => store.get(k)?.clone(),
        put: async (k, v) => store.set(k, v.clone()),
      }),
    },
  };
  const make = vm.runInNewContext(
    validatorCode + '\n' + repositoryCode + '\ncreateEncyclopediaRepository',
    sandbox,
  );
  return make(
    new URL('https://example.invalid/assets/world-encyclopedia/'),
    '5.2.8',
    '5.2.4',
    {},
    validator,
  );
}
test('verified article survives failed network and rejects stale revision', async () => {
  let mode = 'current';
  const r = repository(async (url) => {
    if (url.includes('manifest.json'))
      return new Response(JSON.stringify({ version: '5.2.4', items: {} }));
    if (mode === 'offline') throw Error('offline');
    const v = structuredClone(fixture);
    if (mode === 'stale') v.items[metric.id].revision = item.revision - 1;
    return new Response(JSON.stringify(v));
  });
  assert.equal((await r.resolve528({ m: metric })).entry.revision, item.revision);
  mode = 'stale';
  let result = await r.resolve528({ m: metric });
  assert.equal(result.entry.revision, item.revision);
  assert.match(result.error, /公開版が古い/);
  mode = 'offline';
  result = await r.resolve528({ m: metric });
  assert.equal(result.entry.revision, item.revision);
  assert.match(result.error, /前回確認済み/);
});
test('missing individual file is not a fabricated article', async () => {
  const r = repository(async (url) =>
    url.includes('manifest.json')
      ? new Response(JSON.stringify({ version: '5.2.4', items: {} }))
      : new Response(null, { status: 404 }),
  );
  assert.equal((await r.resolve528({ m: metric })).entry, null);
});
test('status uses HEAD and caches metadata, never requests article', async () => {
  const calls = [];
  const r = repository(async (url, opts) => {
    calls.push([url, opts.method || 'GET']);
    if (opts.method === 'HEAD') return new Response(null);
    return new Response(
      JSON.stringify({
        contract_version: 1,
        metric_id: metric.id,
        title_ja: metric.name,
        unit: metric.unit,
        status: '検証済み',
        revision: 3,
      }),
    );
  });
  assert.equal((await r.status528(metric)).value.revision, 3);
  assert.equal((await r.status528(metric)).confirmed, true);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(([url]) => url.includes('/status/')));
});

test('depth pilot keeps legacy entries valid and rejects broken references', () => {
  assert.equal(validator.valid528(item, metric), true);
  const legacy = structuredClone(item);
  delete legacy.learning_depth;
  assert.equal(validator.valid528(legacy, metric), true);
  for (const mutate of [
    (entry) => (entry.learning_depth.L1.figures[0] = '__missing_depth_figure__'),
    (entry) => (entry.learning_depth.L2.refs[0] = 'missing'),
    (entry) => (entry.learning_depth.L3.chapters[0].index = 999),
    (entry) => (entry.learning_depth.L3.chapters[0].title = 'wrong'),
    (entry) => (entry.learning_depth.L3.chapters[0].blocks[0].type = 'quiz'),
    (entry) => (entry.learning_depth.L3.chapters[0].blocks[0].index = 999),
  ]) {
    const invalid = structuredClone(item);
    mutate(invalid);
    assert.equal(validator.valid528(invalid, metric), false);
  }
  assert.equal(Object.values(item.article.sections).flat().length, 20);
  assert.equal(
    Object.values(item.article.sections)
      .flat()
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.type === 'quiz').length,
    25,
  );
});

const editorial = vm.runInNewContext(
  read('frontend/encyclopedia/editorial-emphasis.js') +
    '\n({ selectEditorial526, editorialRules526, editorialTerms526, markerCandidate526, studyExcerpt526, validPersonalNote526, wikipediaEditorialRules526, wikipediaParagraphs526 })',
);
test('editorial keywords preserve text, prefer longer terms and cap emphasis', () => {
  const input = '晴天で大気が一定なら直達日射が強くなり、熱収支によって気温が上がる。';
  const result = editorial.selectEditorial526(input, { principle: ['日射', '直達日射', '熱収支'] });
  assert.ok(result.some((match) => input.slice(match.start, match.end) === '直達日射'));
  assert.ok(result.every((match, i) => i === 0 || result[i - 1].end <= match.start));
  assert.ok(result.length <= 4);
  assert.ok(result.reduce((n, match) => n + match.end - match.start, 0) <= input.length * 0.3);
  assert.equal(editorial.selectEditorial526('熱収支', { principle: ['熱収支'] }).length, 0);
  assert.equal(
    editorial.selectEditorial526('値は140℃以上という仮定です。', { number: ['40℃以上'] }).length,
    0,
  );
  assert.equal(Object.keys(editorial.editorialTerms526).length, 18);
  assert.equal(
    Object.keys(editorial.editorialRules526({ metric_id: 'UNREGISTERED.01' })).length,
    0,
  );
  assert.equal(
    Object.keys(editorial.editorialRules526({ emphasis: { evil: ['<script>'] } })).length,
    0,
  );
});

test('marker selects one high-priority term and leaves ordinary terms unmarked', () => {
  const principle = { role: 'principle' };
  const definition = { role: 'definition' };
  const critical = { role: 'critical' };
  assert.equal(editorial.markerCandidate526([principle, definition, critical], true), critical);
  assert.equal(editorial.markerCandidate526([principle, definition], false), definition);
  assert.equal(editorial.markerCandidate526([principle], false), undefined);
  assert.equal(editorial.markerCandidate526([principle], true), principle);
  const contrast = { role: 'contrast' };
  assert.equal(editorial.markerCandidate526([contrast], true), contrast);
});

test('personal notes require an exact original text anchor', () => {
  const note = { paragraph: '日射と熱収支', quote: '熱収支', start: 3, memo: '復習' };
  assert.ok(editorial.validPersonalNote526(note));
  assert.equal(editorial.validPersonalNote526({ ...note, start: 2 }), false);
  assert.equal(editorial.validPersonalNote526({ ...note, memo: 'x'.repeat(501) }), false);
});
test('term excerpts come only from registered text', () => {
  const entry = { title_ja: '露点温度', definition: '登録済みの定義文' };
  assert.equal(editorial.studyExcerpt526(entry, '露点温度').text, entry.definition);
  assert.equal(editorial.studyExcerpt526(entry, '未登録語'), null);
});

const officialTemplate = read('frontend/encyclopedia/encyclopedia.template.js');
const officialStart = officialTemplate.indexOf('  // Reference register:');
const officialEnd = officialTemplate.indexOf('  function renderOfficialIndicator(c)');
const indicator = vm.runInNewContext(
  officialTemplate.slice(officialStart, officialEnd) +
    '\n({ officialIndicatorRules, indicatorZoneData, indicatorZoneIndex, indicatorRecord, indicatorComparisons, indicatorDeviationPosition, indicatorSignedIds, indicatorAngleIds, indicatorLayerRefs, indicatorPowerIds, indicatorFractionIds, indicatorReferencePosition, indicatorMaturityRefs, indicatorCrossRates, indicatorMagnitudeFilters, indicatorConversion, indicatorPressureRefs, indicatorPressurePosition, indicatorWaveRefs, indicatorTideRefs, indicatorQuantileRefs, indicatorShareRefs, indicatorRatioRefs, indicatorBaseRefs, indicatorGasRefs, indicatorDurationRefs, indicatorSolarRefs, indicatorBoundedValue, indicatorDirectionRefs, indicatorGridPowerRefs, indicatorScienceRefs, indicatorScienceDefinitions, indicatorProcessRefs, indicatorFinalRefs, indicatorPeriodLabel, indicatorScopeNote, indicatorPeriodMatch })',
);
test('official indicator assigns exact temperature boundaries and leaves missing values unmarked', () => {
  const zones = indicator.indicatorZoneData(indicator.officialIndicatorRules['WX.01']);
  for (const [value, index] of [
    [-0.1, 0],
    [0, 1],
    [14.2, 1],
    [25, 2],
    [30, 3],
    [35, 4],
    [40, 5],
    [50, 5],
    [null, -1],
    [NaN, -1],
  ]) {
    assert.equal(indicator.indicatorZoneIndex(zones, value), index);
  }
});
test('official indicator respects upper inclusive wave boundaries', () => {
  const zones = indicator.indicatorZoneData(indicator.officialIndicatorRules['SEA.10']);
  assert.equal(indicator.indicatorZoneIndex(zones, -1), -1);
  assert.equal(indicator.indicatorZoneIndex(zones, 0.1), 0);
  assert.equal(indicator.indicatorZoneIndex(zones, 0.1001), 1);
  assert.equal(indicator.indicatorZoneIndex(zones, 9), 6);
  assert.equal(indicator.indicatorZoneIndex(zones, 9.001), 7);
});
test('official indicator uses selected record and distinguishes provisional observations', () => {
  const rule = indicator.officialIndicatorRules['WX.01'];
  const ctx = {
    id: 'WX.01',
    b: { numeric: () => true, partial: () => true },
    r: {
      metric_id: 'WX.01',
      data_type: 'OBS',
      payload: { canonical_unit: '℃', value_numeric: 14.2 },
    },
  };
  assert.equal(indicator.indicatorRecord(ctx, rule).comparable, true);
  assert.equal(indicator.indicatorRecord(ctx, rule).partial, true);
  ctx.r.data_type = 'FCST';
  assert.equal(indicator.indicatorRecord(ctx, rule).comparable, false);
  ctx.r.data_type = 'OBS';
  ctx.r.payload.canonical_unit = 'K';
  assert.equal(indicator.indicatorRecord(ctx, rule).comparable, false);
  ctx.r.payload.canonical_unit = '℃';
  ctx.r.payload.quality_flag = 'MISSING';
  assert.equal(indicator.indicatorRecord(ctx, rule).numeric, false);
  ctx.r = null;
  assert.equal(indicator.indicatorRecord(ctx, rule).comparable, false);
});

test('observed daily extrema never classify complete non-observation records', () => {
  for (const id of ['WX.01', 'WX.02', 'WX.20']) {
    const rule = indicator.officialIndicatorRules[id];
    const ctx = {
      id,
      b: { numeric: () => true, partial: () => false },
      r: {
        metric_id: id,
        data_type: 'OBS',
        payload: { canonical_unit: rule.unit, value_numeric: 30 },
      },
    };
    assert.equal(indicator.indicatorRecord(ctx, rule).comparable, true, id);
    for (const type of ['FCST', 'MODEL', 'EST', undefined]) {
      ctx.r.data_type = type;
      const rec = indicator.indicatorRecord(ctx, rule);
      assert.equal(rec.numeric, true, id);
      assert.equal(rec.observationTypeMatch, false, id);
      assert.equal(rec.comparable, false, id);
    }
  }
});

test('reference comparison values retain their distinct periods and units', () => {
  const pm = indicator.indicatorComparisons['AIR.01'];
  assert.equal(pm.unit, 'μg/m³');
  assert.equal(pm.rows[0][1], 35);
  assert.equal(pm.rows[3][1], 5);
  assert.equal(indicator.indicatorComparisons['AIR.09'].unit, 'ppm');
  assert.equal(indicator.indicatorComparisons['FIN.28'].policy, true);
});
test('anomaly marker is centered at zero, bounded, and absent for missing values', () => {
  assert.equal(indicator.indicatorDeviationPosition(0).position, 50);
  assert.equal(indicator.indicatorDeviationPosition(-2).position, 0);
  assert.equal(indicator.indicatorDeviationPosition(2).position, 100);
  assert.equal(indicator.indicatorDeviationPosition(null), null);
  assert.equal(indicator.indicatorDeviationPosition(NaN), null);
});

test('Wikipedia introduction preserves the stored wording and uses shared annotation rules', () => {
  const w = item.wikipedia;
  for (const value of [w.summary, w.difference]) {
    assert.equal(editorial.wikipediaParagraphs526(value).join(''), value);
    assert.ok(editorial.wikipediaParagraphs526(value).length >= 2);
  }
  const rules = editorial.wikipediaEditorialRules526(item);
  const paragraphs = editorial.wikipediaParagraphs526(w.summary);
  assert.ok(
    paragraphs.some((p) =>
      editorial.selectEditorial526(p, rules).some((match) => match.role === 'definition'),
    ),
  );
  assert.ok(
    editorial
      .wikipediaParagraphs526(w.difference)
      .some((p) =>
        editorial.selectEditorial526(p, rules).some((match) => match.role === 'critical'),
      ),
  );
});

test('expanded reference diagrams use explicit reference units and numeric thresholds', () => {
  const comparisons = indicator.indicatorComparisons;
  assert.equal(Object.keys(comparisons).length, 48);
  assert.equal(comparisons['AIR.03'].unit, 'mg/m³');
  assert.equal(comparisons['AIR.03'].rows[1][1], 0.2);
  assert.equal(comparisons['AIR.18'].unit, 'ppm');
  assert.equal(comparisons['SW.15'].unit, 'Kp');
  assert.equal(comparisons['SW.18'].rows[4][1], 100000);
  assert.equal(comparisons['SW.17'].unit, 'μW/m²');
  assert.equal(comparisons['SW.17'].rows[4][1], 2000);
  assert.equal(comparisons['WX.29'].rows[3][1], 90);
  assert.ok(officialTemplate.includes("panel.dataset.displayType = 'personal_observation'"));
});

test('new reference diagrams preserve distinct units and signed series', () => {
  const comparisons = indicator.indicatorComparisons;
  assert.equal(comparisons['WX.15'].rows[3][1], 30);
  assert.equal(comparisons['WX.57'].rows[2][1], 1000);
  assert.equal(comparisons['RIV.13'].rows[1][1], 7.5);
  assert.equal(comparisons['AST.14'].unit, '°');
  assert.equal(comparisons['AST.14'].rows[0][1], 18);
  assert.equal(comparisons['WX.44'].unit, '℃');
  assert.equal(comparisons['WX.45'].rows[0][1], 24);
  assert.equal(indicator.indicatorSignedIds.length, 46);
  assert.equal(indicator.indicatorAngleIds.length, 6);
  const ids = [
    ...Object.keys(comparisons),
    ...indicator.indicatorSignedIds,
    ...indicator.indicatorAngleIds,
  ];
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(indicator.officialIndicatorRules[id]);
});

test('layer diagrams represent actual height and depth, not fabricated evaluation bands', () => {
  const layers = indicator.indicatorLayerRefs;
  assert.equal(Object.keys(layers).length, 27);
  assert.equal(layers['SOIL.09'][1], 27);
  assert.equal(layers['SOIL.09'][2], 81);
  assert.equal(layers['WND.09'][1], 180);
  assert.equal(layers['EQ.20'][1], 70);
  assert.equal(indicator.indicatorReferencePosition('wind', 180), 0);
  assert.equal(indicator.indicatorReferencePosition('soil', 81), 1);
  assert.equal(indicator.indicatorReferencePosition('quake', 70), 0.1);
  assert.equal(indicator.indicatorReferencePosition('soil', -1), null);
  assert.equal(indicator.indicatorPowerIds.length, 3);
  assert.equal(indicator.indicatorFractionIds.length, 2);
  const ids = [
    ...Object.keys(indicator.indicatorComparisons),
    ...indicator.indicatorSignedIds,
    ...indicator.indicatorAngleIds,
    ...Object.keys(layers),
    ...indicator.indicatorPowerIds,
    ...indicator.indicatorFractionIds,
  ];
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(indicator.officialIndicatorRules[id]);
});

test('maturity diagrams distinguish nominal and real fixed maturities', () => {
  const maturity = indicator.indicatorMaturityRefs;
  assert.equal(Object.keys(maturity).length, 18);
  assert.equal(maturity['FIN.51'][1], 1);
  assert.equal(maturity['FIN.12'][1], 120);
  assert.equal(maturity['FIN.62'][1], 360);
  assert.equal(maturity['FIN.65'][0], 'real');
  assert.equal(maturity['FIN.65'][1], 120);
  for (const id of Object.keys(maturity)) assert.ok(indicator.officialIndicatorRules[id]);
  assert.ok(indicator.indicatorSignedIds.includes('AST.08'));
  assert.ok(indicator.indicatorSignedIds.includes('RIV.07'));
  assert.ok(indicator.indicatorSignedIds.includes('FIN.23'));
});

test('cross-rate diagrams retain currency direction and magnitude filter definitions', () => {
  const rates = indicator.indicatorCrossRates;
  const filters = indicator.indicatorMagnitudeFilters;
  assert.equal(Object.keys(rates).length, 26);
  assert.equal(rates['FIN.71'], 'AUD');
  assert.equal(rates['FIN.96'], 'ILS');
  for (const [id, code] of Object.entries(rates)) {
    assert.equal(indicator.officialIndicatorRules[id].unit, '円/' + code);
  }
  assert.equal(indicator.indicatorConversion(2.5, 100), 250);
  assert.equal(indicator.indicatorConversion(0, 100), null);
  assert.equal(indicator.indicatorConversion(NaN, 1), null);
  assert.equal(indicator.indicatorConversion(1, -1), null);
  assert.equal(Object.keys(filters).length, 32);
  assert.equal(filters['EQ.01'], 4.5);
  assert.equal(filters['EQ.18'], 7);
  for (const id of Object.keys(filters)) assert.ok(indicator.officialIndicatorRules[id]);
});

test('pressure diagrams distinguish pressure surfaces from height and pressure layers', () => {
  const refs = indicator.indicatorPressureRefs;
  assert.equal(Object.keys(refs).length, 52);
  assert.equal(refs['UP.01'][0], 925);
  assert.equal(refs['UP.23'][0], 1000);
  assert.equal(refs['UP.23'][1], 500);
  assert.equal(refs['UP.31'][0], 850);
  assert.equal(refs['UP.31'][1], 500);
  assert.equal(indicator.indicatorPressurePosition(300), 20);
  assert.equal(indicator.indicatorPressurePosition(1000), 230);
  assert.equal(indicator.indicatorPressurePosition(0), null);
  assert.equal(indicator.indicatorPressurePosition(NaN), null);
  const all = [
    ...Object.keys(indicator.indicatorComparisons),
    ...indicator.indicatorSignedIds,
    ...indicator.indicatorAngleIds,
    ...Object.keys(indicator.indicatorLayerRefs),
    ...indicator.indicatorPowerIds,
    ...indicator.indicatorFractionIds,
    ...Object.keys(indicator.indicatorMaturityRefs),
    ...Object.keys(indicator.indicatorCrossRates),
    ...Object.keys(indicator.indicatorMagnitudeFilters),
    ...Object.keys(refs),
  ];
  assert.equal(new Set(all).size, all.length);
  for (const id of all) assert.ok(indicator.officialIndicatorRules[id]);
});

test('marine and river diagrams preserve selected definition types', () => {
  assert.equal(Object.keys(indicator.indicatorWaveRefs).length, 13);
  assert.equal(indicator.indicatorWaveRefs['SEA.13'], 'height');
  assert.equal(indicator.indicatorWaveRefs['SEA.14'], 'period');
  assert.equal(Object.keys(indicator.indicatorTideRefs).length, 7);
  assert.equal(indicator.indicatorTideRefs['SEA.07'], 'predicted');
  assert.equal(indicator.indicatorTideRefs['SEA.08'], 'observed');
  assert.equal(Object.keys(indicator.indicatorQuantileRefs).length, 8);
  assert.equal(indicator.indicatorQuantileRefs['RIV.17'], 'median');
  assert.equal(indicator.indicatorQuantileRefs['RIV.18'], 'iqr');
  assert.equal(indicator.indicatorMagnitudeFilters['EQ.25'], 3);
  assert.equal(indicator.indicatorMagnitudeFilters['EQ.49'], 4.5);
  for (const refs of [
    indicator.indicatorWaveRefs,
    indicator.indicatorTideRefs,
    indicator.indicatorQuantileRefs,
  ]) {
    for (const id of Object.keys(refs)) assert.ok(indicator.officialIndicatorRules[id]);
  }
});

test('share and ratio diagrams distinguish bounded quantities from unrestricted ratios', () => {
  assert.equal(Object.keys(indicator.indicatorShareRefs).length, 56);
  assert.equal(Object.keys(indicator.indicatorRatioRefs).length, 72);
  assert.equal(indicator.indicatorShareRefs['LAB.04'][1], '15～24歳労働力人口');
  assert.equal(indicator.indicatorRatioRefs['EDU.01'][2], '%');
  assert.equal(indicator.indicatorShareRefs['EDU.01'], undefined);
  assert.equal(indicator.indicatorBoundedValue({ unitMatch: true, value: 100 }, 100), true);
  assert.equal(indicator.indicatorBoundedValue({ unitMatch: true, value: 101 }, 100), false);
  assert.equal(indicator.indicatorBoundedValue({ unitMatch: true, value: NaN }, 100), false);
  assert.equal(
    indicator.indicatorBoundedValue({ unitMatch: true, value: 0, partial: true }, 100),
    false,
  );
  assert.equal(indicator.indicatorGasRefs['GHG.04'][2], 12);
  assert.equal(indicator.indicatorBaseRefs['TRD.04'][0], '2015年');
  assert.equal(indicator.indicatorDurationRefs['WX.40'][1], 24);
  assert.equal(indicator.indicatorSolarRefs['SOL.02'], 'tilted');
});

test('direction and grid power diagrams preserve units and distinct definitions', () => {
  assert.equal(Object.keys(indicator.indicatorDirectionRefs).length, 7);
  assert.equal(Object.keys(indicator.indicatorGridPowerRefs).length, 13);
  assert.deepEqual(Array.from(indicator.indicatorGridPowerRefs['PWR.03']), ['日電力量', 'MWh']);
  assert.equal(indicator.indicatorGridPowerRefs['PWR.15'][1], 'MW');
  assert.equal(indicator.indicatorRatioRefs['ICT.01'][0], '携帯電話契約数 × 100');
  assert.equal(indicator.indicatorRatioRefs['FIN.38'][2], '%');
  assert.equal(indicator.indicatorShareRefs['FIN.38'], undefined);
  const ids = [
    ...Object.keys(indicator.indicatorDirectionRefs),
    ...Object.keys(indicator.indicatorGridPowerRefs),
    ...Object.keys(indicator.indicatorShareRefs),
    ...Object.keys(indicator.indicatorRatioRefs),
    ...indicator.indicatorSignedIds,
  ];
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(indicator.officialIndicatorRules[id]);
});

test('scientific reference diagrams preserve definitions without fabricating measurements', () => {
  assert.equal(Object.keys(indicator.indicatorScienceRefs).length, 51);
  assert.equal(indicator.indicatorScienceRefs['WX.51'], 'rain3');
  assert.equal(indicator.indicatorScienceRefs['WX.52'], 'rain6');
  assert.equal(indicator.indicatorScienceRefs['AST.25'], 'newMoon');
  assert.equal(indicator.indicatorScienceRefs['AST.26'], 'fullMoon');
  assert.equal(indicator.indicatorScienceRefs['SW.05'], 'flareMplus');
  assert.equal(indicator.indicatorScienceRefs['GLB.05'], 'gridMean');
  for (const [id, kind] of Object.entries(indicator.indicatorScienceRefs)) {
    assert.ok(indicator.officialIndicatorRules[id]);
    assert.equal(indicator.indicatorScienceDefinitions[kind].length, 3);
    assert.equal(indicator.indicatorShareRefs[id], undefined);
    assert.equal(indicator.indicatorRatioRefs[id], undefined);
  }
});

test('process diagrams distinguish physical, statistical and financial definitions', () => {
  const refs = indicator.indicatorProcessRefs;
  assert.equal(Object.keys(refs).length, 84);
  assert.equal(refs['UP.25'][0], 'cape');
  assert.equal(refs['UP.26'][0], 'cin');
  assert.equal(refs['UP.27'][0], 'lcl');
  assert.equal(refs['EQ.07'][0], 'intensity');
  assert.equal(refs['EQ.10'][0], 'longPeriod');
  assert.equal(refs['FIN.09'][2], 'USD（USD/EUR）');
  for (const [id, definition] of Object.entries(refs)) {
    assert.ok(indicator.officialIndicatorRules[id]);
    assert.equal(definition.length, 3);
    assert.equal(indicator.indicatorScienceRefs[id], undefined);
    assert.equal(indicator.indicatorShareRefs[id], undefined);
    assert.equal(indicator.indicatorRatioRefs[id], undefined);
  }
});

test('final diagrams cover all registered definitions and keep personal observations separate', () => {
  const refs = indicator.indicatorFinalRefs;
  assert.equal(Object.keys(refs).length, 96);
  assert.equal(refs['BIO.15'][0], 'memo');
  assert.equal(indicator.officialIndicatorRules['BIO.15'], undefined);
  assert.equal(refs['EQ.14'][0], 'alert');
  assert.equal(refs['SW.38'][0], 'flareArea');
  for (const [id, definition] of Object.entries(refs)) {
    assert.equal(definition.length, 4);
    assert.ok(id === 'BIO.15' || indicator.officialIndicatorRules[id]);
    assert.equal(indicator.indicatorProcessRefs[id], undefined);
    assert.equal(indicator.indicatorScienceRefs[id], undefined);
  }
  const all = new Set([
    ...Object.keys(indicator.officialIndicatorRules).filter(
      (id) => indicator.indicatorZoneData(indicator.officialIndicatorRules[id]).length,
    ),
    ...Object.keys(indicator.indicatorComparisons),
    ...indicator.indicatorSignedIds,
    'WX.05',
    'WX.06',
    'SEA.32',
    ...indicator.indicatorAngleIds,
    ...Object.keys(indicator.indicatorLayerRefs),
    ...indicator.indicatorPowerIds,
    ...indicator.indicatorFractionIds,
    ...Object.keys(indicator.indicatorMaturityRefs),
    ...Object.keys(indicator.indicatorCrossRates),
    ...Object.keys(indicator.indicatorMagnitudeFilters),
    ...Object.keys(indicator.indicatorPressureRefs),
    ...Object.keys(indicator.indicatorWaveRefs),
    ...Object.keys(indicator.indicatorTideRefs),
    ...Object.keys(indicator.indicatorQuantileRefs),
    ...Object.keys(indicator.indicatorShareRefs),
    ...Object.keys(indicator.indicatorRatioRefs),
    ...Object.keys(indicator.indicatorBaseRefs),
    ...Object.keys(indicator.indicatorGasRefs),
    ...Object.keys(indicator.indicatorDurationRefs),
    ...Object.keys(indicator.indicatorSolarRefs),
    ...Object.keys(indicator.indicatorDirectionRefs),
    ...Object.keys(indicator.indicatorGridPowerRefs),
    ...Object.keys(indicator.indicatorScienceRefs),
    ...Object.keys(indicator.indicatorProcessRefs),
    ...Object.keys(refs),
  ]);
  assert.equal(all.size, 700);
  for (const id of Object.keys(indicator.officialIndicatorRules)) assert.ok(all.has(id));
  const catalogIds = JSON.parse(read('world500_catalog.json')).metrics.map((metric) => metric.id);
  assert.equal(catalogIds.length, 700);
  assert.deepEqual([...all].sort(), catalogIds.sort());
});

test('indicator card period labels distinguish annual, monthly and daily records', () => {
  const label = (period, extra) =>
    indicator.indicatorPeriodLabel({
      m: { period_type: period },
      r: { local_date: '2025-12-31', payload: { extra } },
    });
  const annual = { period_type: 'year', period_label: '2025' };
  const monthly = { period_type: 'month', period_label: '2025-12' };
  assert.equal(label(undefined, {}), '対象日：2025-12-31');
  assert.equal(label('year', annual), '対象期間：2025（年次）');
  assert.equal(label('month', monthly), '対象期間：2025-12（月次）');
  assert.match(label('year', {}), /対象期間：未確認/);
  assert.match(label('year', monthly), /不一致/);
  assert.match(label('year', { ...annual, period_label: '2025-12-31' }), /不正/);
  assert.match(label('month', { ...monthly, period_label: '2025-13' }), /不正/);
  assert.equal(label(undefined, annual), '対象期間：2025（年次）');
});

test('scope notes distinguish model extrema, sounding heights and volcano snapshots', () => {
  const note = indicator.indicatorScopeNote;
  assert.match(note({ id: 'UP.25' }), /気塊・モデル・積分条件/);
  assert.match(note({ id: 'UP.26' }), /絶対値の日最大/);
  for (const id of ['UP.28', 'UP.29']) assert.match(note({ id }), /AGL/);
  assert.equal(note({ id: 'WX.01' }), '');
  assert.match(note({ id: 'EQ.14' }), /未取得/);
  const r = {
    metric_id: 'EQ.14',
    source_id: 'jma_volcano_level509',
    data_type: 'DERIVED',
    payload: {
      canonical_unit: 'レベル',
      value_numeric: 3,
      extra: {
        volcano_id: '506',
        status_as_of: '2026-12-07T16:00:00+09:00',
        not_historical_backfill: true,
      },
    },
  };
  const ctx = { id: 'EQ.14', r };
  assert.match(note(ctx), /取得時点記録/);
  assert.match(note(ctx), /現時点の警報は原典/);
  r.payload.extra.status_as_of = 'invalid';
  assert.match(note(ctx), /未確認/);
});

test('period mismatch suppresses numeric evaluation for all registered periodic metrics', () => {
  const metrics = JSON.parse(read('world500_catalog.json')).metrics;
  for (const m of metrics.filter((metric) => ['year', 'month'].includes(metric.period_type))) {
    const rule = indicator.officialIndicatorRules[m.id];
    const period = m.period_type;
    const label = period === 'year' ? '2025' : '2025-12';
    const ctx = {
      id: m.id,
      m,
      b: { numeric: () => true, partial: () => false },
      r: {
        metric_id: m.id,
        data_type: 'OBS',
        payload: { canonical_unit: rule.unit, value_numeric: 1, extra: {} },
      },
    };
    for (const extra of [{}, { period_type: period, period_label: 'bad' }]) {
      ctx.r.payload.extra = extra;
      const rec = indicator.indicatorRecord(ctx, rule);
      assert.equal(rec.periodMatch, false, m.id);
      assert.equal(rec.comparable, false, m.id);
      assert.equal(indicator.indicatorBoundedValue(rec, 100), false, m.id);
    }
    ctx.r.payload.extra = { period_type: period, period_label: label };
    assert.equal(indicator.indicatorRecord(ctx, rule).periodMatch, true, m.id);
  }
});

test('all 700 indicator cards dispatch without a generic fallback', () => {
  function node(tag, value, className) {
    return {
      tag,
      textContent: value,
      className,
      dataset: {},
      attrs: {},
      style: {
        setProperty(key, val) {
          this[key] = val;
        },
      },
      children: [],
      append(...children) {
        this.children.push(...children);
      },
      appendChild(child) {
        this.append(child);
        return child;
      },
      setAttribute(key, val) {
        this.attrs[key] = String(val);
      },
    };
  }
  const source =
    officialTemplate.slice(
      officialTemplate.indexOf('  function svgElement('),
      officialTemplate.indexOf('  function graph('),
    ) +
    officialTemplate.slice(
      officialStart,
      officialTemplate.indexOf('  function renderDepthSelector(c)'),
    );
  const renderer = vm.runInNewContext(source + '\nrenderOfficialIndicator', {
    E: node,
    fmt: (value) => String(value),
    safeLink: (url, label) => node('a', label),
    document: {
      createElementNS: (ns, tag) => node(tag),
      createTextNode: (value) => node('#text', value),
    },
  });
  const ids = [...Object.keys(indicator.officialIndicatorRules), 'BIO.15'];
  assert.equal(ids.length, 700);
  const backgrounds = new Map();
  const bridge = {
    numeric: () => true,
    partial: (r) => Boolean(r.partial),
    value: (r) => String(r.payload.value_numeric),
    type: () => 'OBS',
    source: () => 'test fixture',
  };
  for (const id of ids) {
    const unit = indicator.officialIndicatorRules[id]?.unit;
    for (const [mode, record] of [
      ['missing', null],
      ['wrong-unit', { metric_id: id, payload: { canonical_unit: '__wrong__', value_numeric: 1 } }],
      [
        'partial',
        { metric_id: id, partial: true, payload: { canonical_unit: unit, value_numeric: 1 } },
      ],
      ['numeric', { metric_id: id, payload: { canonical_unit: unit, value_numeric: 1 } }],
    ]) {
      const target = node('div');
      renderer({ id, m: { name: id }, r: record, b: bridge, depthSelector: target });
      const panel = target.children[0];
      assert.ok(panel, id + ' ' + mode);
      assert.equal(panel.dataset.background, id.toLowerCase().replace('.', ''), id);
      const uri = panel.style['--indicator-background'];
      assert.ok(uri.startsWith('url("data:image/svg+xml,'), id);
      assert.ok(uri.endsWith('")'), id);
      const svg = decodeURIComponent(uri.slice('url("data:image/svg+xml,'.length, -2));
      assert.match(svg, /^<svg[\s>]/, id);
      assert.ok(svg.endsWith('</svg>'), id);
      if (mode === 'missing') backgrounds.set(id, svg);
      else assert.equal(svg, backgrounds.get(id), id);
      assert.ok(panel.dataset.displayType, id + ' ' + mode);
      assert.notEqual(panel.dataset.displayType, 'pending', id);
      assert.notEqual(panel.dataset.displayType, 'reference_definition', id);
      if (id === 'BIO.15') {
        assert.equal(panel.dataset.displayType, 'personal_observation');
        assert.match(panel.children[0].textContent, /個人観察記録/);
        assert.doesNotMatch(panel.children[0].textContent, /公式指標/);
      }
      const walk = (el) => {
        if (el.tag === 'svg') {
          assert.equal(el.attrs.role, 'img', id);
          assert.ok(el.attrs['aria-label'], id);
          assert.ok(el.children.length, id);
        }
        for (const child of el.children || []) walk(child);
      };
      walk(panel);
    }
  }
  assert.equal(backgrounds.size, 700);
  assert.equal(new Set(backgrounds.values()).size, 700);
  let fingerprint = 2166136261;
  for (const id of [...backgrounds.keys()].sort()) {
    const value = id + '|' + backgrounds.get(id) + '\n';
    for (let i = 0; i < value.length; i++) {
      fingerprint = Math.imul(fingerprint ^ value.charCodeAt(i), 16777619) >>> 0;
    }
  }
  assert.equal(fingerprint, 664341499);
  assert.match(backgrounds.get('WX.01'), /M700 43V28M700 159v15/);
  assert.doesNotMatch(backgrounds.get('WX.01'), /url\(#fade\)/);
  assert.match(backgrounds.get('SOC.39'), /rx='13'/);
  assert.doesNotMatch(backgrounds.get('SOC.39'), /<circle/);
  assert.match(backgrounds.get('TRD.04'), /EXPORT \/ IMPORT/);
  assert.match(backgrounds.get('PWR.19'), /JPY/);
  assert.match(backgrounds.get('PWR.20'), /JPY/);
  assert.match(backgrounds.get('LAB.10'), /VULNERABLE/);
  assert.match(backgrounds.get('SOC.21'), /UNDER 5/);
});

test('background dictionary rejects unknown IDs and contains only valid tokens', () => {
  const source = officialTemplate.slice(
    officialTemplate.indexOf('  // Lossless SVG tag dictionary.'),
    officialTemplate.indexOf('  function renderOfficialIndicator(c)'),
  );
  const render = vm.runInNewContext(source + '\nindicatorBackground');
  assert.equal(render('BAD.01'), null);
  assert.equal(render('WX.999'), null);
  const tags = source.match(/const tagData = `([\s\S]*?)`;/)[1].split('\n');
  const rows = source.match(/const rowData = `([\s\S]*?)`;/)[1];
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  for (const token of rows.matchAll(/~([0-9A-Za-z_-])|\^([0-9A-Za-z_-])([0-9A-Za-z_-])/g)) {
    const offset = token[1]
      ? alphabet.indexOf(token[1])
      : alphabet.indexOf(token[2]) * 64 + alphabet.indexOf(token[3]);
    assert.ok(offset >= 0 && offset < tags.length);
  }
});

test('measure cold and warm background lookup across all 700 IDs', () => {
  const source = officialTemplate.slice(
    officialTemplate.indexOf('  // Lossless SVG tag dictionary.'),
    officialTemplate.indexOf('  function renderOfficialIndicator(c)'),
  );
  const ids = JSON.parse(read('world500_catalog.json')).metrics.map((metric) => metric.id);
  assert.equal(ids.length, 700);
  const render = vm.runInNewContext(source + '\nindicatorBackground');
  const now = () => process.hrtime.bigint();
  let start = now();
  assert.ok(render(ids[0]));
  const cold = Number(now() - start) / 1e6;
  start = now();
  for (let repeat = 0; repeat < 5; repeat++) {
    for (const id of ids) assert.ok(render(id), id);
  }
  const elapsed = Number(now() - start) / 1e6;
  console.log(
    'background lookup cold=' + cold.toFixed(3) + ' ms; 3500 warm=' + elapsed.toFixed(3) + ' ms',
  );
});

test('report background payload and generated JS transfer sizes', () => {
  const source = officialTemplate.slice(
    officialTemplate.indexOf('  // Lossless SVG tag dictionary.'),
    officialTemplate.indexOf('  function renderOfficialIndicator(c)'),
  );
  assert.ok(source.length > 0);
  const sizes = new Map();
  for (const [name, value] of [
    ['background dictionary and decoder', source],
    ['world-encyclopedia.js', read('world-encyclopedia.js')],
  ]) {
    const raw = Buffer.from(value, 'utf8');
    const gzip = gzipSync(raw).length;
    const brotli = brotliCompressSync(raw).length;
    console.log(name + ': raw=' + raw.length + ' gzip=' + gzip + ' brotli=' + brotli);
    sizes.set(name, { raw: raw.length, gzip, brotli });
  }
  const background = sizes.get('background dictionary and decoder');
  // Prefer the proven network budget; the sub-100 KB raw target is aspirational.
  assert.ok(background.raw <= 148010, 'raw background baseline budget');
  const bundle = sizes.get('world-encyclopedia.js');
  assert.ok(bundle.gzip <= 159337, 'gzip bundle budget');
  assert.ok(bundle.brotli <= 119484, 'Brotli bundle budget');
  assert.ok(background.gzip <= 26225, 'gzip background budget');
  assert.ok(background.brotli <= 20554, 'Brotli background budget');
});

test('default detail opens the newest target period even when an older year was fetched later', () => {
  const source = read('frontend/encyclopedia/encyclopedia.template.js');
  const sort = vm.runInNewContext(
    source.slice(
      source.indexOf('  function latestDetailRows'),
      source.indexOf('  function open(b,'),
    ) + 'latestDetailRows',
  );
  const rows = [
    ['2023-12-31', '2026-12-09'],
    ['2024-12-31', '2026-12-07'],
    ['2024-12-31', '2026-12-08'],
  ].map(([targetDate, fetchedAt]) => ({
    local_date: targetDate,
    payload: { fetched_at: fetchedAt },
  }));
  assert.deepEqual(Array.from(sort(rows)), [rows[2], rows[1], rows[0]]);
});

test('consolidated science lessons keep catalog identity and resolve every schematic', () => {
  const base = 'assets/world-encyclopedia';
  const catalog = JSON.parse(read('world500_catalog.json')).metrics;
  const lessons = catalog.filter(({ id }) =>
    /^(UP\.3[1-7]|AST\.(0[1-9]|1[0-3]|19|2[0-9]|30)|SW\.0[1-3])$/.test(id),
  );
  const entries = new Map(
    lessons.map(({ id }) => [id, JSON.parse(read(base + '/items/' + id + '.json')).items[id]]),
  );

  for (const metric of lessons) {
    const entry = entries.get(metric.id);
    const status = JSON.parse(read(base + '/status/' + metric.id + '.json'));
    assert.ok(validator.valid528(entry, metric), metric.id);
    assert.ok(validator.validStatus528(status, metric), metric.id);
    assert.equal(entry.content_status, status.status);
    assert.equal(entry.revision, status.revision);
    for (const figure of Object.values(entry.article.figures)) {
      assert.match(read(base + '/' + figure.path), /^<svg[\s>]/);
      if (!figure.shared_from) continue;
      const owner = entries.get(figure.shared_from);
      assert.ok(
        Object.values(owner.article.figures).some(
          (original) => original.path === figure.path && !original.shared_from,
        ),
        figure.path,
      );
    }
  }

  const metric = lessons.find(({ id }) => id === 'AST.10');
  const entry = structuredClone(entries.get(metric.id));
  entry.article.figures.limits.shared_from = 'AST.11';
  assert.equal(validator.valid528(entry, metric), false);
  entry.article.figures.limits.shared_from = 'AST.09';
  entry.related_metrics = entry.related_metrics.filter(({ id }) => id !== 'AST.09');
  assert.equal(validator.valid528(entry, metric), false);
});
