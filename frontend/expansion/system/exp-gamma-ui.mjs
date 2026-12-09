// Independent EX04/EX09 DOM mounts. Import only after an explicit user action.
import {
  startAttempt,
  nextStage,
  answerStage,
  evaluateAttempt,
  finishAttempt,
} from './engineering-lab.mjs';
import { exportCheckpoint, importCheckpoint } from './engineering-checkpoint.mjs';
import { normalizeMeasurement, readBrowserStorage } from './system-monitor.mjs';
import { projectStorageAudit } from './monitor-storage-audit.mjs';
import { capacityDisplay } from './capacity-display.mjs';
import { readDeviceStats } from './device-stats.mjs';
import { createCheckpointBridge } from './checkpoint-bridge.mjs';

const CASE_IDS = ['w:ojt-trouble-03', 'w:ojt-trouble-04', 'w:ojt-trouble-11', 'w:ojt-trouble-01'];

function element(root, tag, text) {
  const node = root.ownerDocument.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(root, title, action) {
  const node = element(root, 'button', title);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function trustedContext(getContext) {
  try {
    const context = getContext();
    return context?.authorized === true && typeof context.scope === 'string' && context.scope
      ? context
      : null;
  } catch {
    return null;
  }
}

function mountEngineeringLab(root, getContext) {
  let attempt = null;
  let scope = null;
  let message = '';
  let disposed = false;
  let generation = 0;
  let persistence = null;
  let revision = 0;
  function resetPersistence() {
    persistence?.bridge.invalidate();
    persistence = null;
    revision = 0;
  }

  function render(focus = false) {
    if (disposed) return;
    const token = ++generation;
    const context = trustedContext(getContext);
    root.replaceChildren();
    if (!context || !Array.isArray(context.rows)) {
      resetPersistence();
      attempt = null;
      scope = null;
      message = '';
      root.append(element(root, 'p', '利用不可：既存教材・本人確認が必要です。'));
      return;
    }
    if (scope !== context.scope) {
      resetPersistence();
      attempt = null;
      message = '';
      scope = context.scope;
    }
    const repository =
      context.checkpointPersistenceAllowed === true ? context.checkpointRepository : null;
    if (persistence && persistence.repository !== repository) resetPersistence();
    if (!persistence && repository) {
      const owner = scope;
      const read = () => {
        const live = trustedContext(getContext);
        return live?.scope === owner &&
          live.checkpointPersistenceAllowed === true &&
          live.checkpointRepository === repository
          ? live
          : null;
      };
      persistence = { repository, bridge: createCheckpointBridge(read, repository), busy: false };
    }
    const heading = element(root, 'h3', '実務判断訓練（架空案件）');
    heading.tabIndex = -1;
    root.append(heading);
    root.append(element(root, 'p', '現場の操作指示ではありません。安全と報告を優先します。'));
    const visible = CASE_IDS.flatMap((id) => {
      const row = context.rows.find(([key]) => key === id);
      try {
        startAttempt(id, scope, context.rows);
        return [row];
      } catch {
        return [];
      }
    });
    if (attempt && !visible.some(([id]) => id === attempt.id)) {
      attempt = null;
      revision = 0;
      message = '教材が利用できなくなりました。';
    }
    const act = (operation) => {
      if (disposed || token !== generation || persistence?.busy) return;
      const live = trustedContext(getContext);
      if (!live || live.scope !== scope || !Array.isArray(live.rows)) {
        render(true);
        return;
      }
      try {
        if (attempt) startAttempt(attempt.id, scope, live.rows);
        operation(live);
        message = '';
      } catch {
        message = '操作できません。教材・入力・既存記録を確認してください。';
      }
      render(true);
    };
    const persist = async (kind, id) => {
      const session = persistence;
      if (disposed || token !== generation || !session || session.busy) return;
      const owner = scope;
      const original = attempt;
      const live = trustedContext(getContext);
      if (
        live?.scope !== owner ||
        live.checkpointPersistenceAllowed !== true ||
        live.checkpointRepository !== session.repository
      ) {
        render(true);
        return;
      }
      session.busy = true;
      feedback.textContent = '保存記録を確認中';
      const result =
        kind === 'load'
          ? await session.bridge.load(id, true)
          : await session.bridge.save(original, revision, true);
      session.busy = false;
      if (disposed || persistence !== session) return;
      const fresh = trustedContext(getContext);
      if (
        fresh?.scope !== owner ||
        fresh.checkpointPersistenceAllowed !== true ||
        fresh.checkpointRepository !== session.repository
      ) {
        render(true);
        return;
      }
      if (token !== generation || attempt !== original) {
        revision = 0;
        message = '操作結果未反映。保存状態を再確認してください。';
        render(true);
        return;
      }
      if (result.status === 'stored') {
        attempt = result.record;
        revision = result.revision;
        message = kind === 'load' ? '保存記録を再開しました。' : '保存を照合しました。';
      } else if (result.status === 'unchanged') {
        message = '保存済みの内容と一致しています。';
      } else if (result.status === 'empty') {
        message = '保存記録はありません。新規演習を選択してください。';
      } else {
        message = '保存・再開を確認できません。出力してから保存記録を再確認してください。';
      }
      render(true);
    };
    if (!attempt) {
      for (const [id, row] of visible) {
        root.append(
          button(root, row.name, () =>
            act((live) => {
              attempt = startAttempt(id, scope, live.rows);
              revision = 0;
            }),
          ),
        );
        if (persistence) {
          root.append(button(root, '保存記録から再開：' + row.name, () => persist('load', id)));
        }
      }
    } else {
      const stage = nextStage(attempt, scope);
      if (stage) {
        root.append(
          element(root, 'h4', '判断 ' + (attempt.answers.length + 1) + '/3：' + stage.category),
          element(root, 'p', stage.material),
          element(root, 'p', stage.question),
        );
        for (const choice of stage.choices) {
          root.append(
            button(root, choice.text, () =>
              act(() => {
                attempt = answerStage(attempt, scope, choice.id);
              }),
            ),
          );
        }
      } else {
        const result = evaluateAttempt(attempt, scope);
        root.append(
          element(root, 'h4', result.passed ? '判断評価：合格' : '判断評価：要振り返り'),
          element(
            root,
            'p',
            result.criticalSafetyError ? '重大な安全判断の誤り' : '安全項目確認済み',
          ),
          element(root, 'p', '確認事項：' + result.report.observed),
          element(root, 'p', '原因候補：' + result.report.hypothesis),
          element(root, 'p', '報告・対応：' + result.report.nextAction),
          element(root, 'p', '代替判断：' + result.report.alternative),
        );
        if (!attempt.completed) {
          root.append(
            button(root, '振り返りを完了する', () =>
              act(() => {
                attempt = finishAttempt(attempt, scope, true);
              }),
            ),
          );
        } else {
          root.append(element(root, 'p', '演習内の完了。既存学習台帳には未反映。'));
        }
      }
    }
    if (attempt && persistence) {
      root.append(button(root, '演習記録を保存する', () => persist('save', attempt.id)));
      root.append(element(root, 'p', '確認済み保存版：' + revision));
    }
    const label = element(root, 'label', '途中記録（JSON・明示操作のみ）');
    const field = element(root, 'textarea');
    field.rows = 3;
    field.maxLength = 4096;
    field.style.maxWidth = '100%';
    label.append(field);
    root.append(label);
    if (attempt) {
      root.append(
        button(root, '記録を出力する', () => {
          if (disposed || token !== generation || persistence?.busy) return;
          const live = trustedContext(getContext);
          if (!live || live.scope !== scope) {
            render(true);
            return;
          }
          try {
            field.value = exportCheckpoint(attempt, scope, live.rows, true);
          } catch {
            field.value = '';
          }
        }),
      );
    }
    root.append(
      button(root, '記録を復元する', () =>
        act((live) => {
          attempt = importCheckpoint(field.value, scope, live.rows, attempt, true);
        }),
      ),
    );
    if (attempt) {
      const discard = element(root, 'details');
      discard.append(
        element(root, 'summary', '現在の演習を破棄する'),
        element(root, 'p', '出力していない途中記録は失われます。'),
        button(root, '破棄して案件一覧へ', () =>
          act(() => {
            attempt = null;
            revision = 0;
          }),
        ),
      );
      root.append(discard);
    }
    const feedback = element(root, 'p', persistence?.busy ? '保存記録を確認中' : message);
    feedback.setAttribute('role', 'status');
    root.append(feedback);
    if (focus) heading.focus();
  }
  render();
  return {
    refresh: () => render(),
    dispose: () => {
      disposed = true;
      resetPersistence();
      attempt = null;
      scope = null;
      message = '';
      root.replaceChildren();
    },
  };
}

const MONITOR_ITEMS = [
  ['startupMs', '起動時間'],
  ['searchMs', '検索時間'],
  ['renderMs', '描画時間'],
  ['dbBytes', 'DB物理容量'],
  ['transferBytes', '通信量'],
  ['billingBytes', '課金対象容量'],
  ['quotaBytes', '確認済み上限'],
  ['missingCount', '欠測件数'],
  ['failureCount', '取得失敗件数'],
];

function measurementText(point) {
  const labels = {
    measured: '実測',
    estimated: '推定',
    stale: '古い計測',
    unavailable: '利用不可',
    invalid: '不正な計測',
    error: '取得失敗',
    unmeasured: '未計測',
  };
  const label = labels[point.status] || '未計測';
  return point.value === null || point.value === undefined
    ? label
    : label + '：' + point.value + ' ' + point.unit + ' ｜ ' + point.measuredAt;
}

function mountSystemMonitor(root, getContext) {
  let generation = 0;
  let disposed = false;
  function render() {
    if (disposed) return;
    const token = ++generation;
    root.replaceChildren();
    const context = trustedContext(getContext);
    root.append(element(root, 'h3', 'システム健康診断'));
    if (!context) {
      root.append(element(root, 'p', '利用不可：本人確認が必要です。'));
      return;
    }
    const list = element(root, 'dl');
    function item(label, value) {
      list.append(element(root, 'dt', label), element(root, 'dd', value));
    }
    for (const [id, label] of MONITOR_ITEMS) {
      const point = normalizeMeasurement(
        context.measurements?.[id],
        context.scope,
        context.now,
        context.maxAgeMs,
      );
      item(label, measurementText(point));
    }
    for (const label of ['キャッシュ', 'CI・公開状態', 'バージョン', 'バックアップ・復元']) {
      item(label, '未接続');
    }
    if (context.auditReport) {
      const audit = projectStorageAudit(
        context.auditReport,
        context,
        context.now,
        context.maxAgeMs,
      );
      item('観測テーブル物理容量', audit.after ? measurementText(audit.after) : '利用不可');
    }
    const forecast = capacityDisplay(context);
    item('容量増加予測', forecast.text);
    if (forecast.status === 'estimated') {
      const meter = element(root, 'meter');
      meter.setAttribute('min', '0');
      meter.setAttribute('max', String(forecast.limit));
      meter.setAttribute('value', String(Math.min(forecast.used, forecast.limit)));
      meter.setAttribute('aria-label', '確認済み課金上限に対する使用量');
      const usage = element(root, 'dd');
      const usageText = ' ' + forecast.used + ' / ' + forecast.limit + ' bytes';
      usage.append(meter, element(root, 'span', usageText));
      list.append(element(root, 'dt', '課金容量の使用量'), usage);
      item('予測の標本数', String(forecast.sampleCount));
      item('増加速度', String(forecast.bytesPerDay) + ' bytes/日');
      item('予測基準時点', forecast.asOf);
    }
    root.append(list);
    const status = element(root, 'p', 'ブラウザ容量：未計測');
    status.setAttribute('role', 'status');
    const scope = context.scope;
    const measure = button(root, 'ブラウザ容量を計測する', async () => {
      if (disposed || token !== generation || measure.disabled) return;
      const live = trustedContext(getContext);
      if (!live || live.scope !== scope) {
        render();
        return;
      }
      measure.disabled = true;
      status.textContent = '計測中';
      const result = await readBrowserStorage(live.storage, live.scope, live.now, live.maxAgeMs);
      if (disposed || token !== generation) return;
      const current = trustedContext(getContext);
      if (!current || current.scope !== scope) {
        render();
        return;
      }
      status.textContent =
        'ブラウザ使用量：' +
        measurementText(result.usage) +
        ' ／ 上限：' +
        measurementText(result.quota);
      measure.disabled = false;
    });
    root.append(measure, status);
    if (context.deviceStatsAllowed === true) {
      const deviceStatus = element(root, 'div', '端末保存状態：未計測');
      deviceStatus.setAttribute('role', 'status');
      const deviceButton = button(root, '端末保存状態を確認する', () => {
        if (disposed || token !== generation) return;
        const live = trustedContext(getContext);
        if (!live || live.scope !== scope) {
          render();
          return;
        }
        const stats = readDeviceStats(live);
        if (stats.status !== 'estimated') {
          deviceStatus.textContent = '端末保存状態：利用不可または取得失敗';
          return;
        }
        deviceStatus.replaceChildren(
          element(root, 'p', '端末全体の概算：' + stats.managedBytes + ' bytes'),
          element(root, 'p', 'ローカル保存概算：' + stats.localBytes + ' bytes'),
          element(root, 'p', '保存待ち：' + stats.pending + '件'),
          element(root, 'p', '復旧用記録：' + stats.recoveryCount + '件'),
          element(root, 'p', '旧形式退避記録：' + stats.legacyCount + '件'),
          element(root, 'p', '移行残存キー：' + stats.remaining + '件'),
        );
      });
      root.append(deviceButton, deviceStatus);
    }
  }
  render();
  return {
    refresh: render,
    dispose: () => {
      disposed = true;
      generation++;
      root.replaceChildren();
    },
  };
}

export { mountEngineeringLab, mountSystemMonitor };
