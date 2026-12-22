// The dashboard has already rejected blocked, partial and nonnumeric rows.
function appendResearchControls(root, catalog, selection, daily, active) {
  const { series, start, end, style } = selection;
  const raw = ['line', 'bar', 'point', 'stack', 'snapshot'].includes(style);
  const box = el('details');
  box.append(el('summary', '文献探究・研究分析'));
  root.append(box);
  const current = () => box.isConnected && active();
  box.addEventListener('toggle', () => {
    if (!box.open || box.childElementCount > 1 || !current()) return;
    const host = el('div');
    box.append(host);
    paperMountChartResearch(
      host,
      catalog,
      () => current() && (raw ? selection : { titleOnly: true }),
    ).catch(() => {
      host.textContent = '文献探究を読み込めません。';
    });
    if (!raw || !daily || series.some((item) => item.kind !== 'OBS')) return;

    const session = createScienceAnalysisSession({
      cryptoProvider: globalThis.crypto,
      sourceRevision: SCIENCE_REVISION,
    });
    const labels = {
      'partial-correlation': '偏相関（3系列・3番目を制御）',
      autocorrelation: '自己相関（1系列）',
      fft: '周波数解析 FFT（1系列）',
      'seasonal-decomposition': '季節分解（1系列）',
      'multiple-regression': '重回帰（2〜12系列・先頭が目的変数）',
      pca: '主成分分析（2〜12系列）',
      'mean-shift': '平均変化点（1系列）',
    };
    const method = el('select');
    method.setAttribute('aria-label', '分析手法');
    for (const id of session.availableMethods()) method.add(new Option(labels[id], id));
    if (series.length === 1) method.value = 'autocorrelation';
    else if (series.length !== 3) method.value = 'pca';
    const periodLabel = el('label', '周期（日）');
    const period = el('input');
    period.type = 'number';
    period.min = '2';
    period.max = '366';
    period.value = '7';
    periodLabel.append(period);
    const run = el('button', '選択系列を分析');
    const save = el('button', '再現性記録をJSONで保存');
    run.type = save.type = 'button';
    const output = el('pre');
    output.style.cssText =
      'white-space:pre-wrap;overflow-wrap:anywhere;max-height:20rem;overflow:auto';
    const status = el('p');
    status.setAttribute('role', 'status');
    let record;
    function reset() {
      record = null;
      save.hidden = true;
      periodLabel.hidden = method.value !== 'seasonal-decomposition';
      status.textContent = output.textContent = '';
    }
    method.onchange = period.oninput = reset;
    reset();
    run.onclick = async () => {
      if (!current()) return;
      reset();
      run.disabled = method.disabled = period.disabled = true;
      try {
        const result = await session.run({
          methodId: method.value,
          start,
          end,
          parameters: periodLabel.hidden ? {} : { period: period.valueAsNumber },
          series: series.map(({ key, id, unit, source, location, kind, values, dateMap }) => ({
            key,
            id,
            unit,
            source,
            location,
            kind,
            aggregation: 'daily',
            records: [...values].map(([date, value]) => {
              const row = dateMap.get(date);
              return {
                date,
                value,
                quality: 'valid',
                qualityFlag: row.payload.quality_flag ?? null,
                recordId: row.record_id ?? null,
                revision: row.revision ?? null,
                fetchedAt: row.payload.fetched_at ?? null,
              };
            }),
          })),
        });
        if (!current()) return;
        const { analysis } = result;
        const reasons = {
          invalid_series_count: '表示系列数を手法に合わせてください。',
          insufficient_data: '有効日数・連続性が不足しています。',
          invalid_input: '期間と系列IDの重複を確認してください。',
          invalid_parameters: '周期は2〜366日の整数です。',
        };
        status.textContent = reasons[analysis.status] || analysis.status;
        output.textContent = JSON.stringify(analysis, null, 2);
        record = result.createRecord;
        save.hidden = !record;
      } catch {
        status.textContent = 'この条件では分析できません。';
      } finally {
        run.disabled = method.disabled = period.disabled = false;
      }
    };
    save.onclick = async () => {
      if (!current() || !record) return;
      const requested = record;
      save.disabled = true;
      try {
        const manifest = await requested();
        if (current() && requested === record)
          download(
            'nexus-analysis-' + method.value + '.json',
            JSON.stringify(manifest, null, 2),
            'application/json',
          );
      } catch {
        status.textContent = '再現性記録を作成できません。';
      } finally {
        save.disabled = false;
      }
    };
    box.append(
      el(
        'p',
        start + ' ～ ' + end + '｜表示中の日別観測値を探索的に分析します。因果関係は示しません。',
      ),
      method,
      periodLabel,
      run,
      status,
      save,
      output,
    );
  });
}
