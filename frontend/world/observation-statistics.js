/* Pure observation comparison and formatting. No DOM, storage or network. */
function createObservationStatistics(metricMap, periodicIds) {
  const today = () =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  const shift = (s, d) => {
    let t = new Date(s + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() + d);
    return t.toISOString().slice(0, 10);
  };
  const fmt = (t) =>
    t
      ? new Date(t).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', hour12: false })
      : '原典未提供';
  const validDate = (date) => Number.isFinite(utcDayNumber(date));
  function referenceDateLabel(date, selectedDate, periodLabel = '') {
    if (!periodLabel && selectedDate === today() && date === shift(selectedDate, -1))
      return date + '（昨日のデータ）';
    const suffix = periodLabel || date !== selectedDate ? '（選択日とは別）' : '';
    return (periodLabel || date) + suffix;
  }
  function displayValue(r) {
    let p = r.payload,
      v = p.value_numeric ?? p.value_text;
    if (p.status === 'NOT_APPLICABLE') return '該当なし';
    if (typeof v === 'number') {
      if (p.metric_id === 'AST.07' || p.metric_id === 'WX.24') {
        let mins = Math.round(v / 60);
        return Math.floor(mins / 60) + '時間 ' + (mins % 60) + '分';
      }
      v =
        (p.metric_id === 'SW.03' || p.metric_id === 'UP.22' || Math.abs(v) < 0.001) && v !== 0
          ? v.toExponential(3)
          : Number(
              v.toFixed(p.canonical_unit?.startsWith('円/') && Math.abs(v) < 1 ? 6 : 3),
            ).toLocaleString('ja-JP', { maximumFractionDigits: 6 });
    }
    return `${v} ${p.canonical_unit || ''}`.trim();
  }
  function weatherSeriesRank(r) {
    if (r.data_type === 'OBS') return 0;
    if (r.data_type === 'FCST') return 2;
    return 1;
  }
  function observationFirst(rs) {
    return [...rs].sort((a, b) => weatherSeriesRank(a) - weatherSeriesRank(b));
  }
  function soundingSlot(r) {
    const stamp = r.payload.extra?.nominal_time;
    if (!r.metric_id.startsWith('UP.') || !stamp || !Number.isFinite(Date.parse(stamp))) return '';
    return new Date(stamp).toISOString().slice(11, 16);
  }
  function latestSeries(rs) {
    let map = new Map();
    for (let r of rs) {
      let k = [r.source_id, r.data_type, r.location_id, soundingSlot(r)].join('|'),
        old = map.get(k);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at)) map.set(k, r);
    }
    const list = [...map.values()].sort(
      (a, b) =>
        (a.payload.location?.name || a.location_id).localeCompare(
          b.payload.location?.name || b.location_id,
          'ja',
        ) ||
        a.data_type.localeCompare(b.data_type) ||
        a.source_id.localeCompare(b.source_id),
    );
    return list.every((r) => r.metric_id.startsWith('WX.')) ? observationFirst(list) : list;
  }
  const comparisonOffsets = [1, 7, 30];
  const numeric = (r) =>
    r &&
    r.payload.status !== 'NOT_APPLICABLE' &&
    typeof r.payload.value_numeric === 'number' &&
    Number.isFinite(r.payload.value_numeric);
  function comparisonKey(r) {
    let p = r.payload,
      e = p.extra || {};
    return JSON.stringify([
      r.metric_id,
      r.source_id,
      r.location_id,
      r.data_type,
      p.canonical_unit || '',
      e.model || '',
      e.source_variable || '',
      e.formula || '',
      e.date_basis || '',
      e.aggregation_timezone || '',
      soundingSlot(r),
    ]);
  }
  function latestByKey(rs) {
    let m = new Map();
    for (let r of rs) {
      let k = comparisonKey(r),
        old = m.get(k);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at)) m.set(k, r);
    }
    return m;
  }
  function latestPastValue(rows, id, selectedDate, acceptText) {
    if (!validDate(selectedDate || '')) return [];
    const candidates = rows.filter(
      (r) =>
        r?.payload &&
        r.metric_id === id &&
        validDate(r.local_date) &&
        r.local_date < selectedDate &&
        r.payload.status !== 'NOT_APPLICABLE' &&
        !partialRecord(r) &&
        !/欠測|INVALID|MISSING|REJECTED/i.test(String(r.payload.quality_flag || '')) &&
        (numeric(r) ||
          (acceptText &&
            typeof r.payload.value_text === 'string' &&
            r.payload.value_text.trim() !== '' &&
            !/^(欠測|該当なし|未取得|MISSING|INVALID|NOT_APPLICABLE)$/i.test(
              r.payload.value_text.trim(),
            ))),
    );
    const date = candidates.reduce((day, r) => (r.local_date > day ? r.local_date : day), '');
    const result = [...latestByKey(candidates.filter((r) => r.local_date === date)).values()];
    return observationFirst(result);
  }
  function latestPastNumeric(rows, id, selectedDate) {
    return latestPastValue(rows, id, selectedDate, false);
  }
  function latestPastReference(rows, id, selectedDate) {
    return latestPastValue(rows, id, selectedDate, true);
  }
  function priorPeriod(r, months) {
    let start = r.payload.extra?.period_start;
    if (!validDate(start || '')) return null;
    let d = new Date(start + 'T00:00:00Z');
    if (d.getUTCDate() !== 1) return null;
    d.setUTCMonth(d.getUTCMonth() - months + (r.payload.extra.period_type === 'year' ? 12 : 1));
    d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }
  function compareDates(r) {
    if (periodicIds.has(r.metric_id)) {
      let p = r.payload.extra?.period_type;
      return p === 'month'
        ? [
            ['前月', priorPeriod(r, 1)],
            ['前年同月', priorPeriod(r, 12)],
          ]
        : p === 'year'
          ? [['前年', priorPeriod(r, 12)]]
          : [];
    }
    return comparisonOffsets.map((n) => [n === 1 ? '前日' : n + '日前', shift(r.local_date, -n)]);
  }
  function validWeatherProvenance(r) {
    if (!r?.metric_id?.startsWith('WX.')) return true;
    if (/^(om_|era5_)/.test(r.source_id) && r.data_type === 'OBS') return false;
    if (r.source_id !== 'jma_osaka_temp_live') return true;
    const p = r.payload;
    return (
      ['WX.01', 'WX.02'].includes(r.metric_id) &&
      r.data_type === 'OBS' &&
      r.location_id === 'jma-osaka-47772' &&
      p?.canonical_unit === '℃' &&
      typeof p.value_numeric === 'number' &&
      Number.isFinite(p.value_numeric) &&
      p.value_numeric >= -90 &&
      p.value_numeric <= 65 &&
      p.extra?.station_number === '47772' &&
      [4, 5, 8].includes(p.extra?.jma_quality) &&
      typeof p.extra?.day_complete === 'boolean' &&
      typeof p.source_url === 'string' &&
      p.source_url.startsWith('https://www.data.jma.go.jp/stats/')
    );
  }
  function partialRecord(r) {
    let c = r?.payload.coverage;
    return (
      r?.payload.extra?.day_complete === false ||
      (r?.source_id === 'jma_osaka_temp_live' && r?.payload.extra?.jma_quality !== 8) ||
      r?.payload.extra?.not_complete_daily_total === true ||
      c?.complete_time_window === false ||
      (Number.isFinite(c?.valid_hours) &&
        Number.isFinite(c?.expected) &&
        c.valid_hours < c.expected) ||
      (Number.isFinite(c?.expected_samples) &&
        Number.isFinite(c?.valid_samples) &&
        c.valid_samples < c.expected_samples)
    );
  }
  function deltaText(n) {
    if (n === 0) return '0';
    let a = Math.abs(n),
      s =
        a >= 0.001
          ? Number(a.toFixed(4)).toLocaleString('ja-JP', { maximumFractionDigits: 4 })
          : a.toExponential(3);
    return (n > 0 ? '+' : '−') + s;
  }
  function changeResult(r, b) {
    if (!numeric(r) || !numeric(b))
      return { text: '-', note: '数値比較不可（欠測・文字・該当なし）' };
    if (comparisonKey(r) !== comparisonKey(b)) return { text: '-', note: '系列不一致' };
    if (partialRecord(r) || partialRecord(b))
      return { text: '-', note: '暫定・不完全な集計は比較しません' };
    let p = r.payload,
      u = p.canonical_unit || '',
      name = metricMap.get(r.metric_id)?.name || '',
      v = p.value_numeric,
      base = b.payload.value_numeric,
      d = v - base;
    if (
      ['JST', 'WMO', 'class', 'G', 'S', 'R', '震度', '節気', '地名'].includes(u) ||
      (!u && /コード|等級|区分/.test(name))
    )
      return { text: '-', note: '分類・時刻は増減判定対象外' };
    if (u === '°' && /風向|波向|方位|黄経|方向/.test(name)) {
      d = ((((d + 180) % 360) + 360) % 360) - 180;
      return { text: deltaText(d) + '°', note: '最短角度差（増減・急変色なし）' };
    }
    let percent =
      base > 0 &&
      v >= 0 &&
      !['℃', 'K', '%', 'pt', '°', 'hPa', 'Kp'].includes(u) &&
      !/平年差|偏差|収支|較差|渦度|増加量/.test(name)
        ? (d / base) * 100
        : null;
    const largePercent = percent !== null && Math.abs(percent) >= 1000;
    let relative = base !== 0 ? Math.abs(d / base) * 100 : null;
    let threshold = { '℃': 3, K: 3, '%': 10, hPa: 5, '°': 15, Kp: 2 }[u];
    if ((u === '%' && /利回り|金利/.test(name)) || u === 'pt') threshold = 0.25;
    let sharp =
      threshold !== undefined ? Math.abs(d) >= threshold : relative !== null && relative >= 10;
    let arrow = d > 0 ? '↑' : d < 0 ? '↓' : '→';
    let text =
      arrow +
      ' ' +
      deltaText(d) +
      (u === '%' ? ' pt' : u ? ' ' + u : '') +
      (percent !== null && !largePercent ? ' (' + deltaText(percent) + '%)' : '');
    return {
      text,
      relativeLabel: largePercent
        ? '増減率 ' +
          (percent > 0 ? '+' : '') +
          percent.toLocaleString('ja-JP', { maximumFractionDigits: 1 }) +
          '%（約' +
          (v / base).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) +
          '倍・基準が現在値に比べ小さい）'
        : '',
      sharp: sharp && d !== 0,
      direction: d > 0 ? 'up' : d < 0 ? 'down' : 'flat',
      severity:
        sharp && d !== 0 ? (threshold !== undefined ? Math.abs(d) / threshold : relative / 10) : 0,
      note:
        (r.metric_id === 'AIR.07' && r.data_type === 'FCST'
          ? '予報値同士の変動（実測ではない）。'
          : '') +
        (threshold !== undefined
          ? '急変目安：絶対差 ' + threshold + (u === '%' ? 'ポイント' : u)
          : '急変目安：基準値の絶対値に対して10%以上（基準0は判定外・参考ルール）'),
    };
  }
  function savedCoverage(metrics, selectedIds, recentIds, checkedIds) {
    let selected = 0,
      available = 0,
      unchecked = 0;
    for (const metric of metrics) {
      if (selectedIds.has(metric.id)) {
        selected++;
        available++;
      } else if (recentIds.has(metric.id)) {
        available++;
      } else if (metric.supported && !checkedIds.has(metric.id)) {
        unchecked++;
      }
    }
    return { selected, available, unchecked, total: metrics.length };
  }
  return {
    savedCoverage,
    today,
    shift,
    fmt,
    validDate,
    displayValue,
    referenceDateLabel,
    latestSeries,
    observationFirst,
    comparisonOffsets,
    numeric,
    comparisonKey,
    latestByKey,
    latestPastNumeric,
    latestPastReference,
    priorPeriod,
    compareDates,
    partialRecord,
    validWeatherProvenance,
    deltaText,
    changeResult,
  };
}
