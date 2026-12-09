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

  const arrays = Object.entries(extra).filter(
    ([, value]) => Array.isArray(value) && value.length,
  );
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
