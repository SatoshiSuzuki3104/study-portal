function element(root, tag, value) {
  const node = root.ownerDocument.createElement(tag);
  if (value !== undefined) node.textContent = String(value);
  return node;
}

function renderResult(root, featureId, result) {
  if (result?.state !== 'ready') {
    root.append(element(root, 'p', result?.state === 'empty' ? '未記録' : '判定・利用不可'));
    return;
  }
  if (featureId === 'EX02') {
    root.append(element(root, 'p', '探索的候補。災害警報ではありません。'));
    root.append(element(root, 'p', result.start + ' ～ ' + result.end + ' / n=' + result.n));
    root.append(element(root, 'p', '欠測率: ' + result.missingRate * 100 + '%'));
    const short = result.short;
    if (short?.state === 'ready') {
      const label = short.candidate ? '過去範囲外候補' : '過去範囲内';
      root.append(element(root, 'p', label + ' / 比較標本数: ' + short.baselineN));
    }
    if (result.trend?.state === 'ready') {
      root.append(element(root, 'p', '傾き: ' + result.trend.slope + ' ' + result.trend.unit));
    }
    if (result.normal?.state === 'ready') {
      root.append(element(root, 'p', '公式平年差: ' + result.normal.difference));
      root.append(element(root, 'p', result.normal.periodStart + ' ～ ' + result.normal.periodEnd));
    }
  } else if (featureId === 'EX06') {
    root.append(element(root, 'p', '相関は因果関係を示しません。'));
    root.append(element(root, 'p', result.start + ' ～ ' + result.end + ' / n=' + result.n));
    root.append(element(root, 'p', 'Pearson r=' + result.r));
    root.append(element(root, 'p', result.uncertainty));
    root.append(element(root, 'p', '交絡候補: ' + result.confounders.join('、')));
  } else {
    if (result.partial) root.append(element(root, 'p', '一部の記録のみ確認できました。'));
    for (const [key, label] of [
      ['diary', '人生記録'],
      ['learning', '確定学習記録'],
      ['observation', '世界観測'],
      ['news', '保存済みニュース'],
    ]) {
      const items = result.sections?.[key] ?? [];
      root.append(element(root, 'h4', label));
      if (key === 'learning' && result.learningCoverage === 'current-qualification-completions') {
        root.append(element(root, 'p', '資格の現在の完了状態のみ。他分野・取消済み履歴は未確認。'));
      }
      if (key === 'observation' && result.observationCoverage === 'representative-cache') {
        root.append(element(root, 'p', '代表局キャッシュのみ。全局・全指標の記録ではありません。'));
      }
      if (result.partial && result.sectionStates?.[key] !== 'complete') {
        root.append(element(root, 'p', '確認不可・未接続'));
        continue;
      }
      if (key === 'news' && result.newsCoverage) {
        root.append(
          element(
            root,
            'p',
            '直近30日・最大2500件の保存範囲のみ。個別取得時刻・改訂履歴・網羅性は未確認。',
          ),
        );
        if (result.newsCoverage === 'cached-retained-archive')
          root.append(element(root, 'p', '端末の保存キャッシュ（最新性未確認）'));
      }
      root.append(
        element(
          root,
          'p',
          items.length
            ? items.length + '件'
            : key === 'news' && result.newsCoverage
              ? '保存範囲に該当なし'
              : '未記録',
        ),
      );
      for (const item of items.slice(0, 100)) {
        if (key === 'news' && item.archiveReference) {
          const row = element(root, 'p');
          const anchor = element(root, 'a', item.title);
          anchor.href = item.sourceUrl;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          row.append(anchor, element(root, 'span', ' / ' + item.sourceName));
          root.append(row);
          const label = { published: '公開', updated: '更新', promulgated: '公布' }[
            item.sourceDateKind
          ];
          root.append(
            element(
              root,
              'p',
              label + ': ' + (item.sourceTimestamp ?? item.date + ' JST（時刻未記録）'),
            ),
          );
          continue;
        }
        root.append(element(root, 'p', (item.metricId ?? item.id) + ' / 対象日: ' + item.date));
        if (item.publicationUnknown) {
          const status = item.observationStatus === 'OBS_PROVISIONAL' ? '観測速報' : '保存上の観測';
          root.append(element(root, 'p', status + '・公表時刻未確認・科学的品質未承認'));
        }
        root.append(element(root, 'p', '公表: ' + (item.publishedAt ?? '未確認')));
        root.append(
          element(
            root,
            'p',
            item.timePrecision === 'date'
              ? '完了日: ' + item.date + '（時刻未記録）'
              : '取得: ' + item.acquiredAt,
          ),
        );
        root.append(element(root, 'p', '改訂: ' + (item.revisedAt ?? '未確認')));
      }
      if (items.length > 100) root.append(element(root, 'p', '先頭100件を表示'));
    }
  }
}

function mountWorldExpansion(root, featureId, { getContext, load, openAnalysis, openNote }) {
  const titles = {
    EX02: '注目すべき変化',
    EX06: '異分野横断研究',
    EX05: '過去の今日',
  };
  if (!Object.hasOwn(titles, featureId)) throw Error('unknown feature');
  let generation = 0;
  let viewGeneration = 0;
  let disposed = false;
  function context() {
    try {
      const value = getContext();
      return value?.authorized === true &&
        typeof value.scope === 'string' &&
        value.scope &&
        !['guest', 'public'].includes(value.scope)
        ? { scope: value.scope, date: value.date, generation: value.generation, authorized: true }
        : null;
    } catch {
      return null;
    }
  }
  function refresh() {
    generation++;
    const view = ++viewGeneration;
    root.replaceChildren();
    if (disposed) return;
    const details = element(root, 'details');
    details.append(element(root, 'summary', titles[featureId]));
    const action = element(root, 'button', '保存済みデータを確認');
    action.type = 'button';
    const output = element(root, 'div');
    output.setAttribute('aria-live', 'polite');
    details.append(action, output);
    root.append(details);
    action.addEventListener('click', async () => {
      if (disposed || view !== viewGeneration) return;
      const before = context();
      const ticket = ++generation;
      output.replaceChildren();
      if (!before || typeof load !== 'function') {
        output.append(element(root, 'p', '未接続・利用不可'));
        return;
      }
      output.append(element(root, 'p', '確認中'));
      const current = () => {
        const now = context();
        return (
          !disposed &&
          ticket === generation &&
          now?.scope === before.scope &&
          now?.date === before.date &&
          now?.generation === before.generation
        );
      };
      try {
        const result = await load(before, featureId);
        if (!current()) return;
        output.replaceChildren();
        renderResult(output, featureId, result);
        if (
          featureId === 'EX02' &&
          result?.state === 'ready' &&
          typeof openAnalysis === 'function'
        ) {
          const button = element(root, 'button', '世界解析で詳細を見る');
          button.type = 'button';
          button.addEventListener('click', () => {
            if (current()) openAnalysis(before, result);
          });
          output.append(button);
        }
        if (
          featureId === 'EX06' &&
          result?.state === 'ready' &&
          typeof openNote === 'function' &&
          !result.series?.every((item) => /^sha256:[a-f0-9]{64}$/.test(item.inputVersion ?? ''))
        ) {
          output.append(element(root, 'p', '入力データの版を確認できないため引継ぎ不可'));
        }
        if (
          featureId === 'EX06' &&
          result?.state === 'ready' &&
          typeof openNote === 'function' &&
          result.series?.length === 2 &&
          result.series.every((item) => /^sha256:[a-f0-9]{64}$/.test(item.inputVersion ?? ''))
        ) {
          const button = element(root, 'button', '研究ノートの下書きを開く');
          button.type = 'button';
          const status = element(root, 'p');
          button.addEventListener('click', async () => {
            if (!current() || button.disabled) return;
            button.disabled = true;
            try {
              const saved = await openNote(before, result);
              if (current()) {
                status.textContent =
                  saved?.state === 'ready' ? '下書きを開きました' : '下書きを開けませんでした';
              }
            } catch {
              if (current()) status.textContent = '下書きを開けませんでした';
            } finally {
              if (current()) button.disabled = false;
            }
          });
          output.append(button, status);
        }
      } catch {
        if (!current()) return;
        output.replaceChildren(element(root, 'p', '読込失敗'));
      }
    });
  }
  function dispose() {
    disposed = true;
    refresh();
  }
  refresh();
  return { refresh, dispose };
}

export { mountWorldExpansion };
