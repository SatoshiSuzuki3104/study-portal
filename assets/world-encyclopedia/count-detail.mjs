function displayCountDetailValue(value) {
  if (value == null) return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return '[表示できない値]';
  }
}
function countDetail(c, { body, E, section, safeLink, table }) {
  const r = c.r;
  const p = r?.payload || {};
  const extra = p.extra && typeof p.extra === 'object' && !Array.isArray(p.extra) ? p.extra : {};
  body.append(
    E('h3', '件数の集計条件・保存内訳'),
    E(
      'p',
      '集計値と、保存されている根拠情報を確認します。個別明細が原典から取得・保存されていない場合、件数を個別事象へ分解して表示することはありません。',
    ),
  );
  if (!r) {
    body.append(
      E(
        'p',
        '選択日に有効な保存レコードを確認できません。画面だけでは、原典未公表・収集未実行・取得失敗・保存失敗のどれかを判定できません。収集実行履歴と原典の公開状況を別途照合してください。',
      ),
    );
    section(body, '項目の定義', c.entry?.definition || c.entry?.summary);
    section(body, '集計方法', c.entry?.evaluation_rules?.description);
    if (c.m.candidate_url) body.append(safeLink(c.m.candidate_url, '提供元候補 ↗'));
    return;
  }
  if (c.id === 'EQ.16' && c.r.source_id === 'usgs_world520') {
    const start = Date.parse(p.valid_from),
      end = Date.parse(p.valid_to);
    if (Number.isFinite(start) && end > start) {
      const url = new URL('https://earthquake.usgs.gov/fdsnws/event/1/query');
      url.search = new URLSearchParams({
        format: 'geojson',
        starttime: new Date(start).toISOString(),
        endtime: new Date(end - 1).toISOString(),
        minmagnitude: '5',
        eventtype: 'earthquake',
        orderby: 'time-asc',
      });
      const records = E('div');
      const load = E('button', '震源地と発生時刻を照合');
      load.type = 'button';
      load.onclick = async () => {
        load.disabled = true;
        records.textContent = 'USGSを照合中…';
        try {
          const response = await fetch(url, { credentials: 'omit' });
          if (!response.ok) throw new Error();
          const data = await response.json();
          if (
            data.type !== 'FeatureCollection' ||
            !Array.isArray(data.features) ||
            data.metadata?.count !== data.features.length
          )
            throw new Error();
          const list = E('ul');
          for (const event of data.features) {
            const { time, mag, place } = event.properties;
            if (
              !Number.isFinite(time) ||
              time < start ||
              time >= end ||
              !Number.isFinite(mag) ||
              mag < 5
            )
              throw new Error();
            const location =
              place ||
              (event.geometry?.coordinates || []).slice(0, 2).reverse().join(', ') ||
              '場所未記録';
            list.append(
              E(
                'li',
                c.b.dateFmt(new Date(time).toISOString()) + ' ｜ M' + mag + ' ｜ ' + location,
              ),
            );
          }
          records.replaceChildren(
            E(
              'strong',
              '保存値 ' + c.b.value(c.r) + ' ／ 現在のUSGS ' + data.features.length + '件',
            ),
            list,
          );
        } catch {
          records.textContent = 'USGSの個別明細を照合できませんでした。';
          load.disabled = false;
        }
      };
      body.append(load, records, safeLink(url.href, '同じ期間・条件のUSGS明細 ↗'));
    }
  }
  const period =
    extra.period_label ||
    (extra.period_start || extra.period_end_exclusive
      ? String(extra.period_start || '開始日未記録') +
        ' ～ ' +
        String(extra.period_end_exclusive || '終了日未記録') +
        '（終端除外）'
      : r.local_date);
  table(body, [
    ['パラメータ', c.id + ' ｜ ' + (c.m.name || c.id)],
    ['集計値', c.b.value(r)],
    ['対象期間・対象日', period],
    ['地点・地域', p.location?.name || r.location_id || '記録なし'],
    ['データ種別', c.b.type(r)],
    ['取得元', c.b.source(r)],
    ['取得日時', c.b.dateFmt(p.fetched_at)],
    ['公表日時', c.b.dateFmt(p.issued_at || extra.publication_time || extra.issued_at)],
    ['保存状態', p.status || '未記録'],
    ['品質状態', p.quality_flag || '未記録'],
    ['取得範囲・完全性', p.coverage ? JSON.stringify(p.coverage) : '未記録'],
    ['原典応答SHA-256', p.raw_hash || '未記録'],
  ]);
  section(body, '何を数えた値か', c.entry?.definition || c.entry?.summary);
  section(body, '集計・判定方法', c.entry?.evaluation_rules?.description);
  section(
    body,
    '集計条件（保存メタデータ）',
    Object.entries(extra)
      .filter(
        ([, value]) => value == null || ['string', 'number', 'boolean'].includes(typeof value),
      )
      .map(([key, value]) => key + '：' + displayCountDetailValue(value)),
  );
  if (p.source_url) body.append(safeLink(p.source_url, '使用した原典データ ↗'));
  else if (c.m.candidate_url) body.append(safeLink(c.m.candidate_url, '提供元候補 ↗'));

  const arrays = Object.entries(extra).filter(([, value]) => Array.isArray(value) && value.length);
  let objectRowCount = 0;
  for (const [key, values] of arrays) {
    const objectRows = values.filter(
      (value) => value && typeof value === 'object' && !Array.isArray(value),
    );
    if (objectRows.length) {
      const columns = [...new Set(objectRows.flatMap((value) => Object.keys(value)))].slice(0, 8);
      if (!columns.length) continue;
      const rows = objectRows
        .slice(0, 100)
        .map((value) => columns.map((column) => displayCountDetailValue(value[column])));
      const t = E('table');
      const head = E('tr');
      for (const column of columns) {
        const th = E('th', column);
        th.scope = 'col';
        head.append(th);
      }
      t.append(head);
      for (const valuesRow of rows) {
        const tr = E('tr');
        for (const value of valuesRow) tr.append(E('td', value));
        t.append(tr);
      }
      body.append(
        E('h3', '保存された補足配列：' + key + '（' + objectRows.length + 'レコード）'),
        t,
      );
      if (objectRows.length > 100) {
        body.append(E('small', '画面上は先頭100件を表示。保存件数自体は省略していません。'));
      }
      objectRowCount += objectRows.length;
    } else if (values.every((value) => ['string', 'number', 'boolean'].includes(typeof value))) {
      body.append(
        E('h3', '保存された分類・値：' + key),
        E('p', values.map(displayCountDetailValue).join(' ｜ ')),
      );
    }
  }
  if (!objectRowCount) {
    body.append(
      E(
        'p',
        '個別の事象・発表明細として意味づけられたデータ構造は、この画面では確認できません。現在確認できるのは集計値と保存された補足情報です。個別一覧の有無・内容は原典の仕様と取得データを別途照合してください。',
      ),
    );
  } else {
    body.append(
      E(
        'small',
        '補足配列のレコードを表示しています。個別事象の明細であること、および集計値との一致は原典側で確認してください。',
      ),
    );
  }
  if (Object.keys(extra).length) {
    const raw = E('details');
    raw.append(E('summary', '保存された補足データ（JSON）'));
    const rawJson = JSON.stringify(extra, null, 2);
    const pre = E('pre', rawJson.slice(0, 30000));
    pre.style.whiteSpace = 'pre-wrap';
    pre.style.overflowWrap = 'anywhere';
    raw.append(pre);
    if (rawJson.length > 30000) {
      raw.append(E('small', '30,000文字を超えるため表示を省略しました。'));
    }
    body.append(raw);
  }
}

export { countDetail };

export function hourly525(c, { body, E, table, fmt }) {
  const p = c.r?.payload,
    e = p?.extra || {},
    v = e.hourly_values;
  body.append(E('h3', '選択系列の時別気温（JST）'));
  if (
    !Array.isArray(v) ||
    v.length !== 24 ||
    e.hourly_start_jst !== c.r.local_date + 'T00:00' ||
    e.variable !== 'temperature_2m' ||
    p.canonical_unit !== '℃' ||
    !v.every((x) => x === null || Number.isFinite(x))
  ) {
    body.append(
      E('p', '時別配列が未取得、または時刻・単位の照合不可。平均値から時別値を復元しません。'),
    );
    return;
  }
  const a = v.filter(Number.isFinite);
  body.append(
    E('small', '有効 ' + a.length + ' / 24時刻。選択レコードの値のみ。欠測時刻は—、補間なし。'),
  );
  if (a.length) {
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 600 200');
    svg.setAttribute('class', 'world523-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '選択日の時別気温グラフ');
    const put = (tag, attrs, t) => {
      let n = document.createElementNS(ns, tag);
      for (let [k, z] of Object.entries(attrs)) n.setAttribute(k, z);
      if (t != null) n.textContent = t;
      svg.append(n);
      return n;
    };
    let lo = Math.min(...a),
      hi = Math.max(...a),
      span = hi - lo || 1,
      xx = (i) => 50 + i * 23,
      yy = (x) => 150 - ((x - lo) / span) * 110;
    for (let j = 0; j <= 4; j++) {
      let x = lo + (span * j) / 4;
      put('line', {
        x1: 50,
        y1: yy(x),
        x2: 579,
        y2: yy(x),
        stroke: 'currentColor',
        opacity: '.14',
      });
      put(
        'text',
        { x: 44, y: yy(x) + 4, 'text-anchor': 'end', 'font-size': '11', fill: 'currentColor' },
        fmt(x),
      );
    }
    const hasGap = globalThis.nexusChartLayers?.(put, [
      {
        points: v.flatMap((value, i) =>
          Number.isFinite(value) ? [{ x: xx(i), y: yy(value), step: i }] : [],
        ),
        canBridge: () => true,
      },
    ]);
    for (let i = 0; i < 24; i++) {
      if (!Number.isFinite(v[i])) continue;
      if (i > 0 && Number.isFinite(v[i - 1]))
        put('line', {
          x1: xx(i - 1),
          y1: yy(v[i - 1]),
          x2: xx(i),
          y2: yy(v[i]),
          stroke: '#239786',
          'stroke-width': 2,
        });
      put('circle', {
        cx: xx(i),
        cy: yy(v[i]),
        r: 3,
        fill: '#239786',
        class: 'nexus-chart-marker',
      });
    }
    for (let i of [0, 6, 12, 18, 23])
      put(
        'text',
        { x: xx(i), y: 175, 'text-anchor': 'middle', 'font-size': '11', fill: 'currentColor' },
        i + '時',
      );
    body.append(svg);
    if (hasGap) body.append(E('small', '灰色の破線：欠測時刻（補間なし）'));
  }
  table(
    body,
    v.map((x, i) => [String(i).padStart(2, '0') + ':00', Number.isFinite(x) ? fmt(x) + ' ℃' : '—']),
  );
  body.append(E('small', '過去の同時刻比較は未実装。以下に日代表平均の比較を示します。'));
}
