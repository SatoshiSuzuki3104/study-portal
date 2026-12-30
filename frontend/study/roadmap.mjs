import {
  CHECKPOINT_MS,
  createLedgerRepository,
  dateMs,
  daysUntil,
  emptyLedger,
  finishSession,
  forecast,
  hoursThrough,
  jstDate,
  masteryLevel,
  mergeBackup,
  recoverSession,
  saveManualSession,
  startSession,
  checkpoint,
  timeByDay,
  timerRecord,
} from './roadmap-core.mjs';
import { enqueueGroveStudy, claimGroveStudy, createGroveDemo } from './grove-mvp.mjs';
import { grovePanel, applyGroveAction } from './grove-ui.mjs';

const repository = createLedgerRepository(window.indexedDB);
const owner = crypto.randomUUID();
let scope = null;
let previousScope = null;
let ledger = emptyLedger();
let selected = 'met';
let editing = null;
let waiting = false;
let message = '';
let contextTicket = 0;
let groveDemo = false;
let demoGrove = null;
let groveView = 'forest';
let groveIsland = 0;
let groveNight = false;
let groveDev = false;

function node(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}
function button(label, action, className = '') {
  const item = node('button', label, className);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}
function field(label, input) {
  const wrapper = node('label', label);
  wrapper.append(input);
  return wrapper;
}
function input(type, value = '', options = {}) {
  const item = node('input');
  item.type = type;
  item.value = value;
  if (type === 'datetime-local') item.step = '1';
  Object.assign(item, options);
  return item;
}
function qualifications() {
  const catalog = typeof data === 'undefined' ? [] : data.filter((entry) => entry.id !== 'gasC');
  return [
    ...catalog.map((entry) => ({ id: entry.id, name: entry.n })),
    { id: 'design2', name: '二級建築士・製図' },
  ];
}
function nameOf(id) {
  return qualifications().find((item) => item.id === id)?.name || id;
}
let accountResults = {};
let refreshResults;
let resultsReady = false;
function visibleResults() {
  const rows = new Map((ledger.examResults || []).map((row) => [row.id, row]));
  for (const [key, row] of Object.entries(accountResults)) {
    if (!key.startsWith('exam:')) continue;
    const id = key.slice(5);
    if (row === null) rows.delete(id);
    else if (row?.id === id && typeof row.passed === 'boolean' && Number.isInteger(row.year))
      rows.set(id, row);
  }
  for (const id of ledger.removedExamIds || []) rows.delete(id);
  return [...rows.values()];
}
let sessions = [];
let historyDirty = false;
let refreshTime;
function syncSessions() {
  let next = ledger.sessions;
  try {
    if (scope && scope !== 'guest' && scope === hostScope()) {
      const account = window.portalTimerHistory?.(scope, ledger.sessions.map(timerRecord));
      if (account) next = account.map(timerRecord);
      else {
        // Keep already received rows visible during a temporary sync pause.
        const known = new Map(sessions.map((row) => [row.id, row]));
        for (const row of ledger.sessions) {
          const prior = known.get(row.id);
          if (!prior || (row.revisions?.length || 0) > (prior.revisions?.length || 0))
            known.set(row.id, row);
        }
        next = [...known.values()];
      }
    }
    if (JSON.stringify(sessions) === JSON.stringify(next)) return;
    sessions = next;
    if (!dialog.open || waiting) return;
    refreshTime?.();
    if (panel === 'history' && !editing && !historyDirty) renderPanel();
    else if (panel === 'history' || panel === 'roadmap')
      feedback('学習履歴を受信しました。タブを開き直すと最新の集計を確認できます。');
  } catch (error) {
    feedback('学習履歴の同期を確認してください。' + error.message);
  }
}
function syncResults() {
  syncSessions();
  if (!scope || scope === 'guest' || scope !== hostScope()) return;
  try {
    const next = window.portalExamHistory?.(
      scope,
      ledger.examResults || [],
      ledger.removedExamIds || [],
    );
    if (
      resultsReady === !!next &&
      (!next || JSON.stringify(next) === JSON.stringify(accountResults))
    )
      return;
    resultsReady = !!next;
    if (next) accountResults = next;
    if (dialog.open) refreshResults?.();
  } catch (error) {
    resultsReady = false;
    feedback('受験履歴は端末保存のみです。' + error.message);
  }
}
function examResults(id) {
  return visibleResults()
    .filter((row) => row.qualification === id)
    .reverse()
    .sort((a, b) => b.year - a.year);
}
function resultLabel(row) {
  return row.year + '年 ' + (row.passed ? '⭕ 合格' : '❌ 不合格');
}
function qualificationButtons() {
  const group = node('div', '', 'nx-qualification-buttons');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', '学習する資格');
  const caption = node('div');
  const choices = qualifications();
  const results = node('details');
  const summary = node('summary');
  const history = node('div');
  const currentYear = Number(jstDate(Date.now()).slice(0, 4));
  const year = input('number', currentYear, { min: 1900, max: currentYear, required: true });
  let selected = currentQualification();
  function drawResults() {
    const rows = examResults(selected);
    summary.textContent =
      (scope === 'guest'
        ? '受験履歴・登録（この端末）'
        : resultsReady
          ? '受験履歴・登録（アカウント同期）'
          : '受験履歴・登録（同期待ち）') +
      (rows.length
        ? '　' + resultLabel(rows[0]) + (rows.length > 1 ? ' ほか' + (rows.length - 1) + '件' : '')
        : '');
    history.replaceChildren();
    for (const row of rows) {
      const line = node('div', '', 'row');
      line.append(
        node('span', resultLabel(row)),
        button('削除', async () => {
          if (!confirm(nameOf(row.qualification) + ' ' + resultLabel(row) + 'を削除しますか？'))
            return;
          const signedIn = scope !== 'guest';
          if (
            await change(
              (saved) => {
                saved.examResults = (saved.examResults || []).filter((item) => item.id !== row.id);
                if (signedIn) (saved.removedExamIds ??= []).push(row.id);
              },
              '受験記録を削除しました',
              false,
            )
          )
            drawResults();
        }),
      );
      history.append(line);
    }
  }
  async function record(passed) {
    if (!year.reportValidity()) return;
    const row = {
      id: crypto.randomUUID(),
      qualification: selected,
      year: year.valueAsNumber,
      passed,
    };
    if (
      await change(
        (saved) => {
          (saved.examResults ??= []).push(row);
        },
        nameOf(selected) + ' ' + resultLabel(row) + 'を記録しました',
        false,
      )
    )
      drawResults();
  }
  const actions = node('div', '', 'row');
  actions.append(
    button('⭕ 合格', () => record(true)),
    button('❌ 不合格', () => record(false)),
  );
  refreshResults = drawResults;
  results.append(summary, field('受験年（西暦）', year), actions, history);
  function choose(id) {
    selected = id;
    caption.textContent = '学習する資格　' + nameOf(id);
    drawResults();
    for (const option of group.querySelectorAll('button')) {
      option.setAttribute('aria-pressed', String(option.value === id));
    }
  }
  for (const { id, name } of choices) {
    const option = button(qualificationLabel(id, name), () => choose(id));
    option.value = id;
    option.title = name;
    group.append(option);
  }
  groupQualifications(group);
  choose(choices.some((item) => item.id === selected) ? selected : choices[0].id);
  return { caption, group, results, value: () => selected };
}

function qualificationSelect(value, onChange) {
  const select = node('select');
  for (const item of qualifications()) select.append(new Option(item.name, item.id));
  select.value = value;
  if (onChange) select.onchange = () => onChange(select.value);
  return select;
}
function currentQualification() {
  return typeof state !== 'undefined' && typeof mode40 !== 'undefined' && mode40 === 'qual'
    ? state.sel.id
    : selected;
}
function currentSubject(id) {
  return typeof state !== 'undefined' && state.sel.id === id && typeof sub === 'function'
    ? sub().n
    : '';
}
function timeLabel(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
function hoursLabel(ms) {
  return (ms / 3_600_000).toFixed(1) + '時間';
}
function dateTime(ms) {
  return new Date(ms + 9 * 3_600_000).toISOString().slice(0, 19);
}
function parseTime(value) {
  return Date.parse(value + (value.length === 16 ? ':00' : '') + '+09:00');
}
function hostScope() {
  return window.portalDiscoveryContext?.()?.scope || null;
}
function hostPlan(id) {
  if (typeof sp32Read !== 'function') return {};
  const plan = sp32Read('plans')[id];
  return plan && !plan.deleted ? plan : {};
}

const root = node('div', '', 'nx-roadmap-root');
root.id = 'nx-roadmap';
root.hidden = true;
const launch = button('◷', () => {});
launch.id = 'nx-roadmap-launch';
launch.setAttribute('aria-label', '学習タイマー・クイック操作');
launch.setAttribute('aria-expanded', 'false');
const wheel = node('div', '', 'nx-roadmap-wheel');
wheel.hidden = true;
const toast = node('p', '', 'nx-roadmap-toast');
toast.setAttribute('role', 'status');
const dialog = node('dialog', '', 'nx-roadmap-dialog');
dialog.id = 'nx-roadmap-dialog';
dialog.setAttribute('aria-labelledby', 'nx-roadmap-title');
const heading = node('h2', '学習タイマー');
heading.id = 'nx-roadmap-title';
const close = button('閉じる', () => dialog.close());
const header = node('div', '', 'nx-roadmap-header');
header.append(heading, close);
const body = node('div', '', 'nx-roadmap-body');
const notice = node('p', '', 'nx-roadmap-notice');
notice.setAttribute('role', 'status');
dialog.append(header, notice, body);
root.append(wheel, launch, toast, dialog);
document.body.append(root);
let panel = 'timer';
function feedback(text) {
  message = text;
  notice.textContent = text;
  toast.textContent = text;
  window.clearTimeout(feedback.timeout);
  feedback.timeout = window.setTimeout(() => {
    toast.textContent = '';
  }, 4000);
}
function renderTick() {
  const active = ledger.active;
  const label = active ? timeLabel(Date.now() - active.start) : '◷';
  launch.textContent = label;
  launch.classList.toggle('is-running', !!active);
  launch.setAttribute('aria-label', active ? '学習計測中 ' + label : '学習タイマー・クイック操作');
  const clock = body.querySelector('[data-study-clock]');
  if (active && dialog.open) body.querySelector('.nx-study-forest')?.refreshForest();
  if (clock) clock.textContent = active ? label : '00:00:00';
}
function updateState(next) {
  ledger = next;
  syncResults();
  renderTick();
}
async function change(update, success, redraw = true) {
  const target = scope;
  if (!target || target !== hostScope() || waiting) {
    feedback('保存対象を確認できません。少し待って再試行してください。');
    return false;
  }
  waiting = true;
  try {
    const next = await repository.update(target, update);
    if (scope !== target || hostScope() !== target) return false;
    if (success) feedback(success);
    updateState(next);
    if (redraw && dialog.open) renderPanel();
    return true;
  } catch (error) {
    feedback(error.message || '保存に失敗しました。記録を確認してください。');
    return false;
  } finally {
    waiting = false;
  }
}
async function syncContext() {
  const target = hostScope();
  const ticket = ++contextTicket;
  if (scope !== target) {
    sessions = [];
    editing = null;
    accountResults = {};
    resultsReady = false;
    refreshResults = null;
    message = '';
  }
  if (!target) {
    scope = null;
    updateState(emptyLedger());
    if (dialog.open) dialog.close();
    root.hidden = true;
    return;
  }
  const changed = previousScope !== target;
  const scopeChanged = scope !== target;
  if (scopeChanged) {
    groveDemo = false;
    demoGrove = null;
    groveView = 'forest';
    groveIsland = 0;
    groveNight = false;
    groveDev = false;
    scope = target;
    root.hidden = true;
    updateState(emptyLedger());
    if (dialog.open) dialog.close();
  }
  try {
    if (changed && previousScope) {
      await repository.update(previousScope, (saved) => {
        if (saved.active?.owner === owner && saved.active.mode === 'nexus')
          finishSession(saved, saved.active.id, saved.active.checkedAt, true);
      });
    }
    if (ticket !== contextTicket || target !== hostScope()) return;
    previousScope = target;
    const next = await repository.update(target, (saved) => recoverSession(saved, Date.now()));
    if (ticket !== contextTicket || target !== hostScope()) return;
    updateState(next);
    root.hidden = false;
  } catch (error) {
    if (ticket !== contextTicket) return;
    root.hidden = false;
    feedback(error.message || '端末記録を読み込めません');
  }
}
function openPanel(next) {
  if (!scope || root.hidden) return;
  hideWheel();
  if (next !== 'history') editing = null;
  panel = next;
  if (!dialog.open) dialog.showModal();
  renderPanel();
}
function renderPanel() {
  refreshResults = null;
  refreshTime = null;
  historyDirty = false;
  body.replaceChildren();
  notice.textContent = message;
  const nav = node('div', '', 'nx-roadmap-tabs');
  for (const [key, label] of [
    ['timer', 'タイマー'],
    ['grove', '森で遊ぶ'],
    ['roadmap', 'ロードマップ'],
    ['history', '学習履歴'],
    ['sections', '目次'],
  ]) {
    const item = button(label, () => openPanel(key));
    item.setAttribute('aria-pressed', String(panel === key));
    nav.append(item);
  }
  body.append(nav);
  if (panel === 'timer') renderTimer();
  if (panel === 'grove') renderGrove();
  if (panel === 'roadmap') renderRoadmap();
  if (panel === 'history') renderHistory();
  if (panel === 'sections') renderSections();
  renderTick();
}
async function start(id, mode) {
  await change((saved) => {
    recoverSession(saved, Date.now());
    startSession(saved, {
      id: crypto.randomUUID(),
      qualification: id,
      subject: currentSubject(id),
      mode,
      now: Date.now(),
      owner,
    });
  }, '計測開始・端末に保存しました');
}
async function stop() {
  const active = ledger.active;
  if (!active) return;
  const now = Date.now();
  if (active.mode === 'external' && now - active.start > 24 * 3_600_000) {
    const endText = window.prompt(
      '24時間以上経過しています。実際の終了時刻（JST）を入力してください。形式：YYYY-MM-DDTHH:mm:ss',
      dateTime(active.checkedAt),
    );
    if (!endText) return;
    const correctedEnd = parseTime(endText);
    if (
      !Number.isSafeInteger(correctedEnd) ||
      correctedEnd <= active.start ||
      correctedEnd > now ||
      correctedEnd - active.start > 24 * 3_600_000
    )
      return feedback('24時間以内の実際の終了時刻を確認してください');
    await change((saved) => {
      if (!finishSession(saved, active.id, correctedEnd)) throw Error('計測対象が変更されました');
      enqueueGroveStudy(saved, active.id);
    }, '学習時間を保存しました');
    return;
  }
  if (
    active.mode === 'external' &&
    !window.confirm(
      nameOf(active.qualification) +
        'の外部学習 ' +
        timeLabel(now - active.start) +
        ' を登録しますか？ 未学習の時間が含まれる場合は履歴から修正してください。',
    )
  )
    return;
  const stale = active.mode === 'nexus' && now - active.checkedAt > 90_000;
  await change((saved) => {
    if (!finishSession(saved, active.id, stale ? active.checkedAt : now, stale))
      throw Error('計測対象が変更されました');
    enqueueGroveStudy(saved, active.id);
  }, '学習時間を保存しました');
}
const TREE_MS = 25 * 60_000;
const ISLAND_SIZE = 25;

function drawIsland(canvas, island, count, progress) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(3, 0, 0, 3, 480, 354);
  ctx.clearRect(-160, -118, 320, 214);
  function oval(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function polygon(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fill();
  }
  oval(0, 28, 129, 57, '#072c324d');
  for (let y = 18; y >= 0; y--) {
    polygon(y > 5 ? '#a27448' : '#63973c', [0, y - 66], [145, y], [0, y + 66], [-145, y]);
  }
  polygon('#ffffff25', [-145, 0], [0, 66], [0, 84], [-145, 18]);
  const cells = [];
  for (let i = 0; i < ISLAND_SIZE; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    const x = (col - row) * 29;
    const y = (col + row - 4) * 13.2;
    // A coprime stride scatters consecutive trees, starting in the center.
    cells.push({ x, y, order: ((i + 13) * 7) % ISLAND_SIZE });
    polygon(i % 2 ? '#a9d969' : '#b5df74', [x - 29, y], [x, y - 13.5], [x + 29, y], [x, y + 13.5]);
    oval(x - 9, y + 3, 2, 1, '#86bd52');
    oval(x - 6, y + 1, 1.2, 1.8, i % 3 ? '#fff4bc' : '#ff995c');
  }
  for (const { x, y, order } of cells.sort((a, b) => a.y - b.y)) {
    if (order > count) continue;
    const growing = order === count;
    const kind = (order + Math.floor(order / 5) + island * 3) % 5;
    ctx.save();
    ctx.translate(x, y + 3);
    const size = growing ? 0.32 + progress * 0.6 : 1;
    ctx.scale(size, size);
    oval(3, 0, 15, 4, '#40663055');
    ctx.fillStyle = '#865639';
    ctx.fillRect(-2, -21, 4, 21);
    if (kind % 2) {
      for (let i = 0; i < 3; i++) {
        const w = 16 - 3 * i;
        const base = -7 - i * 9;
        polygon(['#13534b', '#187361', '#2b9775'][i], [-w, base], [0, base - 21], [w, base]);
        polygon('#daffad45', [-w, base], [0, base - 21], [-3, base - 4]);
      }
    } else {
      const [dark, mid, light] =
        kind === 4
          ? ['#ce6271', '#ff9995', '#ffd2b4']
          : kind === 2
            ? ['#28845c', '#59ae51', '#a6dc58']
            : ['#146058', '#22947a', '#66c68b'];
      oval(0, -22, 16, 14, dark);
      oval(-7, -24, 11, 11, mid);
      oval(7, -26, 10, 11, mid);
      oval(-2, -33, 11, 9, light);
      oval(-10, -28, 5, 4, light);
    }
    ctx.restore();
  }
}

function studyForest(savedMs) {
  const card = node('section', '', 'nx-study-forest');
  const title = node('strong');
  const canvas = node('canvas');
  canvas.width = 960;
  canvas.height = 642;
  canvas.setAttribute('role', 'img');
  const meter = node('progress');
  meter.max = TREE_MS;
  meter.setAttribute('aria-label', '次の木の成長');
  const caption = node('div');
  const nav = node('div');
  let selectedIsland = null;
  let lastFrame = '';
  const previous = button('前の島', () => update(-1));
  const next = button('次の島', () => update(1));
  const page = node('span');
  nav.append(previous, page, next);
  card.append(title, canvas, nav, meter, caption);
  function update(step = 0) {
    const elapsed = ledger.active ? Math.max(0, Date.now() - ledger.active.start) : 0;
    const total = savedMs + elapsed;
    const trees = Math.floor(total / TREE_MS);
    const remainder = total % TREE_MS;
    const latest = Math.max(0, Math.ceil(total / (TREE_MS * ISLAND_SIZE)) - 1);
    const island = Math.min(latest, Math.max(0, (selectedIsland ?? latest) + step));
    selectedIsland = island === latest ? null : island;
    const count = Math.min(ISLAND_SIZE, trees - island * ISLAND_SIZE);
    title.textContent =
      '学習の森　' + trees + '本 ｜ ' + timeLabel(total) + (ledger.active ? '（計測中）' : '');
    nav.hidden = latest === 0;
    previous.disabled = island === 0;
    next.disabled = island === latest;
    page.textContent = '島 ' + (island + 1) + ' / ' + (latest + 1);
    meter.value = remainder;
    caption.textContent = '25分で1本　次の木まで ' + timeLabel(TREE_MS - remainder + 999);
    const frame = [island, count, Math.floor(remainder / 60000)].join('/');
    if (frame === lastFrame) return;
    lastFrame = frame;
    canvas.setAttribute('aria-label', island + 1 + '番目の島に成木が' + count + '本');
    drawIsland(canvas, island, count, remainder / TREE_MS);
  }
  card.refreshForest = update;
  update();
  return card;
}

function renderTimer() {
  heading.textContent = '学習タイマー';
  const active = ledger.active;
  const clock = node('div', '00:00:00', 'nx-roadmap-clock');
  clock.dataset.studyClock = '';
  body.append(clock);
  if (active) {
    body.append(
      node(
        'strong',
        nameOf(active.qualification) + (active.subject ? ' ／ ' + active.subject : ''),
      ),
      node(
        'p',
        active.mode === 'external'
          ? '外部学習中（アプリ移動後も開始時刻から計算）'
          : 'NEXUS学習中（画面を離れると保存・停止）',
        'muted',
      ),
      button('停止・登録', stop, 'primary'),
    );
  } else {
    const picker = qualificationButtons();
    body.append(
      picker.caption,
      picker.group,
      picker.results,
      button('NEXUS学習を開始', () => start(picker.value(), 'nexus'), 'primary'),
      button('ChatGPT・参考書等の外部学習を開始', () => start(picker.value(), 'external')),
    );
  }
  const metric = node('p', '', 'nx-roadmap-metric');
  let forest = node('div');
  body.append(forest);
  refreshTime = () => {
    const totals = timeByDay(sessions);
    metric.textContent = '本日（JST）：' + hoursLabel(totals.get(jstDate(Date.now())) || 0);
    const next = studyForest([...totals.values()].reduce((sum, ms) => sum + ms, 0));
    forest.replaceWith(next);
    forest = next;
  };
  refreshTime();
  body.append(button('学習の森で遊ぶ・試遊', () => openPanel('grove'), 'primary'));
  body.append(
    button('ボタン位置を移動（左右）', () => {
      dialog.close();
      moving = true;
      feedback('ボタンを左右にドラッグしてください');
    }),
  );
  body.append(
    metric,
    node(
      'p',
      scope === 'guest'
        ? '学習時間と履歴はこの端末だけに保存されます。'
        : '保存した学習時間・履歴は同じアカウントの端末間で同期します。計測中のタイマーは開始した端末で停止してください。',
      'muted',
    ),
  );
}
function renderGrove() {
  heading.textContent = '学習の森';
  body.append(
    grovePanel({
      state: groveDemo ? demoGrove : ledger.grove?.ecosystem,
      demo: groveDemo,
      view: groveView,
      island: groveIsland,
      nightPreview: groveNight,
      devOpen: groveDev,
      onMode: (demo) => {
        groveDemo = demo;
        groveView = 'forest';
        groveIsland = 0;
        if (demo && !demoGrove) demoGrove = createGroveDemo(Date.now());
        renderPanel();
      },
      onView: (view) => {
        groveView = view;
        renderPanel();
      },
      onIsland: (island) => {
        groveIsland = island;
        renderPanel();
      },
      onNight: () => {
        groveNight = !groveNight;
        renderPanel();
      },
      onDev: () => {
        groveDev = !groveDev;
        renderPanel();
      },
      onReset: () => {
        demoGrove = createGroveDemo(Date.now());
        groveIsland = 0;
        renderPanel();
      },
      onClaim: () => {
        const target = scope;
        void change(
          (saved) => claimGroveStudy(saved, target, crypto.randomUUID(), Date.now()),
          '学習報酬を確認しました',
        );
      },
      onAction: (action) => {
        const id = crypto.randomUUID();
        const now = Date.now();
        if (groveDemo) {
          try {
            demoGrove = applyGroveAction(demoGrove, action, now, id);
            feedback('試遊の操作が完了しました');
            renderPanel();
          } catch (error) {
            feedback(error.message || '試遊の操作に失敗しました');
          }
        } else {
          const target = scope;
          void change((saved) => {
            const game = claimGroveStudy(saved, target, crypto.randomUUID(), now);
            game.ecosystem = applyGroveAction(game.ecosystem, action, now, id);
          }, '森の記録を保存しました');
        }
      },
    }),
  );
  if (!groveDemo && ledger.grove)
    body.append(
      node(
        'p',
        '確定学習の累計：' +
          timeLabel(ledger.grove.ms) +
          ' ｜ 育成本数 ' +
          ledger.grove.ecosystem.earnedTrees +
          '。森のデータは端末・アカウント別に保存されます。バックアップの書き出しには含まれますが、森の復元は現在未対応です。',
        'muted',
      ),
    );
}

function information(id) {
  const plan = ledger.plans[id] || {};
  const exam = plan.exam || hostPlan(id).exam || '';
  const hours = hoursThrough(sessions, id);
  const weekly =
    hoursThrough(
      sessions.filter((session) => session.end >= Date.now() - 28 * 86_400_000),
      id,
    ) / 4;
  const stage = plan.stage || '総合';
  const estimate = forecast(
    ledger.assessments.filter((row) => row.qualification === id),
    plan.target,
    hours,
    plan.weeklyHours ?? weekly,
    Date.now(),
    stage,
  );
  return { plan, exam, hours, stage, estimate, weekly };
}
function estimateLabel(estimate) {
  if (estimate.status === 'target') return '測定上の目標到達（合格保証なし）';
  if (estimate.status === 'estimated')
    return (
      '残り推定 ' + estimate.remaining + '時間（' + estimate.low + '〜' + estimate.high + '時間）'
    );
  if (estimate.status === 'stale') return '再測定が必要';
  if (estimate.status === 'uncertain') return '伸びの傾向が不安定・推定保留';
  return '推定準備中';
}
function renderRoadmap() {
  heading.textContent = '資格取得ロードマップ';
  body.append(
    node(
      'p',
      '対象資格：' +
        ledger.targets.length +
        '件 ／ 学習記録に基づく推定。試験日・目標は手入力です。',
      'muted',
    ),
  );
  const list = node('div', '', 'nx-roadmap-list');
  const summaries = new Map();
  refreshResults = () => {
    for (const [id, summary] of summaries) {
      summary.textContent = examResults(id).map(resultLabel).join(' ・ ');
      summary.hidden = !summary.textContent;
    }
  };
  for (const id of ledger.targets) {
    const info = information(id);
    const latest = info.estimate.latest;
    const card = button(
      '',
      () => {
        selected = id;
        renderPanel();
      },
      'nx-roadmap-card',
    );
    card.setAttribute('aria-pressed', String(selected === id));
    card.append(
      node('strong', nameOf(id)),
      node(
        'span',
        info.plan.status === 'acquired' ? '取得済み（自己申告）' : estimateLabel(info.estimate),
      ),
      node(
        'small',
        info.hours.toFixed(1) +
          '時間 ｜ ' +
          (info.exam
            ? daysUntil(info.exam, Date.now()) >= 0
              ? '試験まで ' + daysUntil(info.exam, Date.now()) + '日'
              : '試験日経過'
            : '試験日未登録') +
          (latest ? ' ｜ 測定 ' + latest.score + '%' : ' ｜ 未測定'),
      ),
    );
    if (latest) {
      const progress = node('progress');
      progress.max = 100;
      progress.value = latest.score;
      progress.setAttribute('aria-label', '直近の実力測定得点率');
      card.append(progress);
    }
    const summary = node('small');
    summaries.set(id, summary);
    card.append(summary);
    list.append(card);
  }
  refreshResults();
  const add = qualificationSelect(selected);
  body.append(
    list,
    field('対象資格', add),
    button('ロードマップに追加', async () => {
      selected = add.value;
      await change((saved) => {
        if (!saved.targets.includes(selected)) saved.targets.push(selected);
      }, '対象資格を保存しました');
    }),
  );
  if (!ledger.targets.includes(selected)) selected = ledger.targets[0] || selected;
  renderDetail(selected);
  renderBudget();
  renderRecommendations();
  body.append(
    button('既存の資格横断・専門分野分析へ', () => {
      dialog.close();
      document.getElementById('modeQual')?.click();
      document.getElementById('sp32Knowledge')?.scrollIntoView({ block: 'start' });
    }),
  );
}
function scoreChart(info) {
  const rows = info.estimate.rows;
  const start = dateMs(info.plan.start);
  const exam = dateMs(info.exam);
  const dates = rows.map((row) => row.at);
  if (start !== null) dates.push(start);
  if (exam !== null) dates.push(exam);
  const left = Math.min(...dates);
  const right = Math.max(left + 86_400_000, ...dates);
  const x = (time) => 36 + ((time - left) / (right - left)) * 284;
  const y = (score) => 122 - (score / 100) * 104;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 330 158');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '実測得点と計画上の目標得点率の推移');
  const draw = (tag, attributes, text = '') => {
    const element = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
    if (text) element.textContent = text;
    svg.append(element);
  };
  for (const value of [0, 25, 50, 75, 100]) {
    draw('line', { x1: 36, x2: 320, y1: y(value), y2: y(value), stroke: 'var(--line)' });
    draw(
      'text',
      { x: 31, y: y(value) + 3, 'text-anchor': 'end', fill: 'var(--mut)', 'font-size': 9 },
      value + '%',
    );
  }
  if (start !== null && exam !== null && exam > start && Number.isFinite(info.plan.target)) {
    draw('line', {
      x1: x(start),
      y1: y(rows[0].score),
      x2: x(exam),
      y2: y(info.plan.target),
      stroke: 'var(--chart-warm)',
      'stroke-width': 2,
      'stroke-dasharray': '5 4',
    });
  }
  draw('polyline', {
    points: rows.map((row) => x(row.at) + ',' + y(row.score)).join(' '),
    fill: 'none',
    stroke: 'var(--blue)',
    'stroke-width': 2,
  });
  for (const row of rows)
    draw('circle', { cx: x(row.at), cy: y(row.score), r: 3, fill: 'var(--blue)' });
  draw('text', { x: 36, y: 140, fill: 'var(--mut)', 'font-size': 9 }, jstDate(left));
  draw(
    'text',
    { x: 320, y: 140, 'text-anchor': 'end', fill: 'var(--mut)', 'font-size': 9 },
    jstDate(right),
  );
  const wrapper = node('div', '', 'nx-roadmap-scorechart');
  wrapper.append(svg, node('small', '青：実測 ｜ 破線：計画上の得点目標（設定時）', 'muted'));
  return wrapper;
}
function renderDetail(id) {
  const info = information(id);
  const section = node('section', '', 'nx-roadmap-section');
  section.append(
    node('h3', nameOf(id)),
    node('p', estimateLabel(info.estimate), 'nx-roadmap-metric'),
  );
  if (info.estimate.date)
    section.append(node('p', '合格圏の目標得点に到達する予測日：' + info.estimate.date));
  const latest = info.estimate.latest;
  if (latest)
    section.append(
      node(
        'p',
        '直近測定：' + latest.score + '%（' + jstDate(latest.at) + '、' + info.stage + '）',
      ),
    );
  const startDate = info.plan.start || '';
  if (info.exam && startDate && Number.isFinite(info.plan.target) && info.estimate.rows.length) {
    const first = info.estimate.rows[0];
    const span = dateMs(info.exam) - dateMs(startDate);
    if (span > 0) {
      const progress = Math.min(
        1,
        Math.max(0, (dateMs(jstDate(Date.now())) - dateMs(startDate)) / span),
      );
      const goal = first.score + (info.plan.target - first.score) * progress;
      section.append(
        node(
          'p',
          '計画上の現在目標 ' +
            goal.toFixed(1) +
            '% ｜ 実測との差 ' +
            (latest.score - goal).toFixed(1) +
            'ポイント（線形の計画目安）',
        ),
      );
    }
  }
  const samples = info.estimate.rows;
  if (samples.length) {
    const graph = node('div', '', 'nx-roadmap-bars');
    for (const row of samples.slice(-12)) {
      const progress = node('progress');
      progress.max = 100;
      progress.value = row.score;
      const label = jstDate(row.at) + ' ｜ ' + row.hours.toFixed(1) + 'h ｜ ' + row.score + '%';
      progress.setAttribute('aria-label', label);
      graph.append(node('small', label), progress);
    }
    section.append(node('h4', '実力測定の推移'), scoreChart(info), graph);
  }
  renderMastery(section, id);
  const plan = info.plan;
  const form = node('div', '', 'nx-roadmap-form');
  const exam = input('date', info.exam);
  const startDay = input('date', plan.start || '');
  const applyStart = input('date', plan.applyStart || '');
  const applyEnd = input('date', plan.applyEnd || '');
  const stage = input('text', info.stage, { maxLength: 60, placeholder: '学科一般・製図など' });
  const target = input('number', plan.target ?? '', {
    min: 1,
    max: 100,
    step: 1,
    placeholder: '未設定',
  });
  const weekly = input('number', plan.weeklyHours ?? '', {
    min: 0,
    max: 168,
    step: 0.5,
    placeholder: '未設定なら直近28日で推定',
  });
  const year = input('number', plan.year ?? '', {
    min: 2000,
    max: 2100,
    step: 1,
    placeholder: '例：2027',
  });
  const status = node('select');
  for (const [value, label] of [
    ['studying', '学習中'],
    ['planned', '予定'],
    ['acquired', '取得済み'],
  ])
    status.append(new Option(label, value));
  status.value = plan.status || 'studying';
  const memo = input('text', plan.memo || '', {
    maxLength: 500,
    placeholder: '科目免除・受験資格・合格情報',
  });
  form.append(
    field('試験日', exam),
    field('計画開始日', startDay),
    field('申込開始日', applyStart),
    field('申込終了日', applyEnd),
    field('評価する試験段階・科目', stage),
    field('計画上の目標得点率（%）', target),
    field('この資格の週あたり時間', weekly),
    field('取得目標年', year),
    field('取得状況', status),
    field('免除・受験資格等のメモ', memo),
    button(
      '計画を保存',
      () =>
        change((saved) => {
          if (
            (exam.value && startDay.value && exam.value <= startDay.value) ||
            (applyStart.value && applyEnd.value && applyStart.value > applyEnd.value) ||
            !stage.value.trim() ||
            !target.checkValidity() ||
            !weekly.checkValidity() ||
            !year.checkValidity()
          )
            throw Error('試験日・開始日・数値を確認してください');
          saved.plans[id] = {
            exam: exam.value,
            start: startDay.value,
            applyStart: applyStart.value,
            applyEnd: applyEnd.value,
            stage: stage.value.trim(),
            target: target.value ? Number(target.value) : null,
            weeklyHours: weekly.value ? Number(weekly.value) : null,
            year: year.value ? Number(year.value) : null,
            status: status.value,
            memo: memo.value,
          };
        }, '計画を保存しました'),
      'primary',
    ),
  );
  const settings = node('details');
  settings.append(node('summary', '試験日・計画・取得状況を編集'), form);
  section.append(settings);
  const score = input('number', '', { min: 0, max: 100, step: 0.1, placeholder: '0〜100' });
  const sample = input('number', '', {
    min: 1,
    max: 1000,
    step: 1,
    placeholder: '問題数／評価項目数',
  });
  const confirmed = input('checkbox');
  const confirmLabel = field(
    '同じ試験段階の初見・制限時間付き模試、または同一条件の製図評価',
    confirmed,
  );
  const assessment = node('details');
  assessment.append(
    node('summary', '実力測定を登録'),
    node(
      'p',
      '解説の閲覧・反復問題の正解は模試得点に加算しません。製図は共通の採点基準を使い、自己評価と明示してください。',
      'muted',
    ),
    field('得点率・評価率（%）', score),
    field('問題数／評価項目数', sample),
    confirmLabel,
    button(
      '測定結果を保存',
      () =>
        change((saved) => {
          if (
            !confirmed.checked ||
            !score.value ||
            !sample.value ||
            !score.checkValidity() ||
            !sample.checkValidity()
          )
            throw Error('測定条件・得点・問題数を確認してください');
          if (saved.active) throw Error('学習タイマーを停止してから測定を登録してください');
          const now = Date.now();
          saved.assessments.push({
            id: crypto.randomUUID(),
            qualification: id,
            stage: info.stage,
            at: now,
            score: Number(score.value),
            count: Number(sample.value),
            hours: hoursThrough(sessions, id, now),
          });
        }, '実力測定を保存しました'),
      'primary',
    ),
  );
  section.append(
    assessment,
    node(
      'p',
      '推定は同条件の測定3回以上・累計学習時間差5時間以上から算出します。範囲は観測した伸び率の幅であり、統計的信頼区間や合格確率ではありません。',
      'muted',
    ),
  );
  if (ledger.targets.length > 1)
    section.append(
      button('目標一覧から外す（記録は保持）', () =>
        change((saved) => {
          saved.targets = saved.targets.filter((targetId) => targetId !== id);
        }, '一覧を更新しました'),
      ),
    );
  body.append(section);
}
function renderMastery(section, id) {
  if (typeof sp32Keys !== 'function' || typeof sp32Attempts !== 'function' || id === 'design2')
    return;
  const subjects = new Map();
  for (const key of sp32Keys()) {
    const meta = keyMeta(key);
    if (meta.id !== id) continue;
    const record = learn(key);
    const level = masteryLevel({
      checked: record.checked,
      completed: record.completed,
      attempts: sp32Attempts(key),
    });
    if (!subjects.has(meta.subject)) subjects.set(meta.subject, [0, 0, 0, 0, 0, 0, 0]);
    subjects.get(meta.subject)[level]++;
  }
  section.append(node('h4', '科目別の習熟記録'));
  if (!subjects.size) section.append(node('p', '対応する既存の学習記録なし', 'muted'));
  for (const [subject, levels] of subjects) {
    const total = levels.reduce((sum, value) => sum + value, 0);
    section.append(
      node(
        'p',
        subject +
          '：自力正解の記録 ' +
          levels.slice(3).reduce((sum, value) => sum + value, 0) +
          '／' +
          total +
          '問、7日以上 ' +
          (levels[4] + levels[5]) +
          '問、30日以上 ' +
          levels[5] +
          '問',
      ),
    );
  }
  section.append(
    node(
      'p',
      '最終正誤と正解間隔に基づく記録上の習熟度。未登録の出題範囲や類似初見問題への転移（Lv.6）は未測定です。',
      'muted',
    ),
  );
}
function renderBudget() {
  const section = node('section', '', 'nx-roadmap-section');
  const budget = ledger.budget;
  const weekday = input('number', budget.weekday, { min: 0, max: 24, step: 0.5 });
  const holiday = input('number', budget.holiday, { min: 0, max: 24, step: 0.5 });
  const weeks = input('number', budget.weeks, { min: 1, max: 52, step: 1 });
  const annual = (budget.weekday * 5 + budget.holiday * 2) * budget.weeks;
  section.append(
    node('h3', '5年・10年学習計画'),
    node(
      'p',
      '年間 ' +
        annual.toFixed(0) +
        'h ｜ 5年 ' +
        (annual * 5).toFixed(0) +
        'h ｜ 10年 ' +
        (annual * 10).toFixed(0) +
        'h',
      'nx-roadmap-metric',
    ),
    field('平日1日平均（時間）', weekday),
    field('休日1日平均（時間）', holiday),
    field('年間学習週数', weeks),
    button('時間予算を保存', () =>
      change((saved) => {
        if (![weekday, holiday, weeks].every((item) => item.value && item.checkValidity()))
          throw Error('時間予算を確認してください');
        saved.budget = {
          weekday: Number(weekday.value),
          holiday: Number(holiday.value),
          weeks: Number(weeks.value),
        };
      }, '時間予算を保存しました'),
    ),
  );
  const allocated = ledger.targets.reduce(
    (sum, id) => sum + (ledger.plans[id]?.weeklyHours || 0),
    0,
  );
  section.append(
    node(
      'p',
      '資格別の週時間配分：' +
        allocated.toFixed(1) +
        'h／' +
        (budget.weekday * 5 + budget.holiday * 2).toFixed(1) +
        'h' +
        (allocated > budget.weekday * 5 + budget.holiday * 2 ? '（予算超過）' : ''),
      'muted',
    ),
  );
  const timeline = ledger.targets
    .filter((id) => ledger.plans[id]?.year)
    .sort((a, b) => ledger.plans[a].year - ledger.plans[b].year);
  for (const id of timeline)
    section.append(
      node(
        'p',
        ledger.plans[id].year +
          '年 ｜ ' +
          nameOf(id) +
          ' ｜ ' +
          (ledger.plans[id].status === 'acquired' ? '取得済み' : '目標'),
      ),
    );
  body.append(section);
}
function renderRecommendations() {
  const section = node('section', '', 'nx-roadmap-section');
  section.append(node('h3', '今日の推奨学習'));
  const today = jstDate(Date.now());
  const due =
    typeof sp32ReviewRows === 'function'
      ? sp32ReviewRows().filter(
          (row) => row.due <= today && ledger.targets.includes(keyMeta(row.k).id),
        )
      : [];
  const priority = [...ledger.targets]
    .filter((id) => ledger.plans[id]?.status !== 'acquired')
    .sort((a, b) => {
      const remaining = (id) => {
        const days = daysUntil(information(id).exam, Date.now());
        return days === null || days < 0 ? Infinity : days;
      };
      return remaining(a) - remaining(b);
    });
  for (const id of priority.slice(0, 5)) {
    const count = due.filter((row) => keyMeta(row.k).id === id).length;
    const info = information(id);
    section.append(
      node(
        'p',
        nameOf(id) +
          '：' +
          (count ? '復習期日到来 ' + count + '問' : '未学習範囲を確認') +
          (info.estimate.status !== 'estimated' && info.estimate.status !== 'target'
            ? ' ／ 実力測定を追加'
            : ''),
      ),
    );
  }
  if (due.length)
    section.append(
      button('最初の復習問題へ', () => {
        if (window.portalHasDraft?.() && !window.confirm('未保存の入力があります。移動しますか？'))
          return;
        dialog.close();
        if (typeof sp40Move === 'function') sp40Move({ mode: 'qual', id: due[0].k });
      }),
    );
  body.append(section);
}
function renderHistory() {
  heading.textContent = '学習時間・履歴';
  const all = timeByDay(sessions);
  if (scope !== 'guest')
    body.append(
      node(
        'small',
        '同じアカウントの学習履歴を表示しています。重なる時間は合計で一度だけ数えます。',
      ),
    );
  const today = jstDate(Date.now());
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const total = [...all.values()].reduce((sum, value) => sum + value, 0);
  body.append(
    node(
      'p',
      '本日 ' +
        hoursLabel(all.get(today) || 0) +
        ' ／ 今月 ' +
        hoursLabel(
          [...all]
            .filter(([day]) => day.startsWith(month))
            .reduce((sum, [, value]) => sum + value, 0),
        ) +
        ' ／ 今年 ' +
        hoursLabel(
          [...all]
            .filter(([day]) => day.startsWith(year))
            .reduce((sum, [, value]) => sum + value, 0),
        ) +
        ' ／ 累計 ' +
        hoursLabel(total),
      'nx-roadmap-metric',
    ),
  );
  const bars = node('div', '', 'nx-roadmap-bars');
  const days = Array.from({ length: 7 }, (_, index) =>
    jstDate(Date.now() - (6 - index) * 86_400_000),
  );
  const max = Math.max(1, ...days.map((day) => all.get(day) || 0));
  for (const day of days) {
    const value = all.get(day) || 0;
    const progress = node('progress');
    progress.max = max;
    progress.value = value;
    const label = day + ' ｜ ' + hoursLabel(value);
    progress.setAttribute('aria-label', label);
    bars.append(node('small', label), progress);
  }
  body.append(node('h3', '直近7日'), bars, node('h3', '資格別の累計'));
  for (const id of new Set(sessions.map((session) => session.qualification)))
    body.append(node('p', nameOf(id) + ' ｜ ' + hoursThrough(sessions, id).toFixed(1) + 'h'));
  body.append(node('h3', '記録の追加・修正'));
  const select = qualificationSelect(editing?.qualification || currentQualification());
  const from = input(
    'datetime-local',
    editing ? dateTime(editing.start) : dateTime(Date.now() - 30 * 60_000),
  );
  const to = input('datetime-local', editing ? dateTime(editing.end) : dateTime(Date.now()));
  const subject = input('text', editing?.subject || '', { maxLength: 120, placeholder: '任意' });
  for (const control of [select, from, to, subject])
    control.addEventListener('input', () => {
      historyDirty = true;
    });
  body.append(
    field('資格', select),
    field('科目・内容', subject),
    field('開始（JST）', from),
    field('終了（JST）', to),
    button(
      editing ? '修正を保存' : '学習時間を追加',
      async () => {
        const id = editing?.id || crypto.randomUUID();
        const ok = await change(
          (saved) => {
            const rows = new Map(saved.sessions.map((row) => [row.id, row]));
            for (const row of sessions) rows.set(row.id, row);
            if (editing && JSON.stringify(rows.get(id)) !== JSON.stringify(editing))
              throw Error('別の端末で修正されました。修正をキャンセルして履歴を確認してください');
            const view = { active: saved.active, sessions: [...rows.values()] };
            saveManualSession(view, {
              id,
              qualification: select.value,
              subject: subject.value,
              start: parseTime(from.value),
              end: parseTime(to.value),
              now: Date.now(),
              edit: !!editing,
            });
            const updated = view.sessions.find((row) => row.id === id);
            saved.sessions = saved.sessions.filter((row) => row.id !== id);
            saved.sessions.push(updated);
          },
          '記録を保存しました',
          false,
        );
        if (ok) {
          editing = null;
          renderPanel();
        }
      },
      'primary',
    ),
  );
  if (editing)
    body.append(
      button('修正をキャンセル', () => {
        editing = null;
        renderPanel();
      }),
    );
  body.append(node('h3', '最新の記録（30件）'));
  for (const session of [...sessions].sort((a, b) => b.start - a.start).slice(0, 30)) {
    const row = node('div', '', 'nx-roadmap-card');
    row.append(
      node(
        'strong',
        nameOf(session.qualification) + ' ｜ ' + timeLabel(session.end - session.start),
      ),
      node(
        'small',
        dateTime(session.start).replace('T', ' ') +
          ' ～ ' +
          dateTime(session.end).replace('T', ' ') +
          (session.subject ? ' ｜ ' + session.subject : '') +
          (session.review ? ' ｜ 終了時刻要確認' : ''),
      ),
      button('修正', () => {
        editing = session;
        renderPanel();
        body.querySelector('input[type="datetime-local"]').scrollIntoView({ block: 'center' });
      }),
    );
    body.append(row);
  }
  body.append(
    button('端末学習記録をJSONで書き出す', () => {
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              { ...ledger, sessions, examResults: visibleResults(), removedExamIds: undefined },
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
      );
      const link = node('a');
      link.href = url;
      link.download = 'nexus-study-roadmap.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }),
  );
  const backupInput = input('file', '', { accept: 'application/json,.json' });
  const budgetOptIn = input('checkbox');
  body.append(
    field('バックアップを追加復元', backupInput),
    field('時間予算も復元（現在の時間予算を置き換える）', budgetOptIn),
    button('選択したJSONを追加（既存データ保持）', async () => {
      const file = backupInput.files?.[0];
      if (!file || file.size > 10_000_000)
        return feedback('10MB以内のバックアップJSONを選択してください');
      const restoreBudget = budgetOptIn.checked;
      if (
        !window.confirm(
          'この端末・アカウントの記録に追加します。既存の記録・資格別計画は上書きしません。' +
            (restoreBudget
              ? ' 時間予算はバックアップの値に置き換えます。'
              : ' 現在の時間予算は保持します。'),
        )
      )
        return;
      const target = scope;
      try {
        const backup = JSON.parse(await file.text());
        if (scope !== target || hostScope() !== target) return feedback('保存対象が変わりました');
        await change(
          (saved) =>
            mergeBackup(
              saved,
              backup,
              qualifications().map((item) => item.id),
              Date.now(),
              { restoreBudget },
            ),
          '追加復元しました',
        );
      } catch (error) {
        feedback(error.message || 'バックアップを読めません');
      }
    }),
  );
  body.append(node('h3', 'ブックマークした問題'));
  for (const key of ledger.bookmarks || []) {
    body.append(
      button(typeof activityDateLabel === 'function' ? activityDateLabel(key) : key, () => {
        if (window.portalHasDraft?.() && !window.confirm('未保存の入力があります。移動しますか？'))
          return;
        dialog.close();
        if (typeof sp40Move === 'function') sp40Move({ mode: 'qual', id: key });
      }),
    );
  }
}
function renderSections() {
  heading.textContent = '目次・タグへ移動';
  body.append(
    button('モジュール選択', () => {
      dialog.close();
      document.getElementById('studyModes')?.scrollIntoView({ block: 'start' });
    }),
  );
  for (const section of document.querySelectorAll('main section[id], main .card[id]')) {
    if (!section.getClientRects().length) continue;
    const title = section.querySelector('h2,summary');
    if (title?.textContent.trim())
      body.append(
        button(title.textContent.trim().slice(0, 70), () => {
          dialog.close();
          section.scrollIntoView({ block: 'start' });
        }),
      );
  }
}

let moving = false;
function setSide(left) {
  root.classList.toggle('is-left', left);
  try {
    localStorage.setItem('nexus.roadmap.buttonSide', left ? 'left' : 'right');
  } catch (_) {}
}
try {
  setSide(localStorage.getItem('nexus.roadmap.buttonSide') === 'left');
} catch (_) {}
const actions = [
  ['最上部 ↑', () => window.scrollTo({ top: 0, behavior: 'smooth' })],
  ['目次 ≡', () => openPanel('sections')],
  ['進捗 ▥', () => openPanel('roadmap')],
  [
    'お気に入り ☆',
    () => {
      if (typeof mode40 !== 'undefined' && mode40 === 'qual')
        void change((saved) => {
          const key = recordKey();
          const bookmarks = (saved.bookmarks ??= []);
          if (!bookmarks.includes(key)) bookmarks.push(key);
        }, '現在の問題を保存しました');
      else feedback('技術学習で問題を選択してから登録してください');
    },
  ],
  ['タイマー ◷', () => (ledger.active ? stop() : start(currentQualification(), 'nexus'))],
];
function showWheel() {
  wheel.hidden = false;
  launch.setAttribute('aria-expanded', 'true');
}
function hideWheel() {
  wheel.hidden = true;
  launch.setAttribute('aria-expanded', 'false');
}
actions.forEach(([label, action], index) => {
  const item = button(label, () => {
    hideWheel();
    action();
  });
  item.dataset.quickAction = String(index);
  wheel.append(item);
});
let pressStart = 0;
let longPress = false;
let pressTimer;
let selectedAction = null;
launch.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  pressStart = Date.now();
  if (moving) {
    launch.setPointerCapture(event.pointerId);
    return;
  }
  longPress = false;
  selectedAction = null;
  launch.setPointerCapture(event.pointerId);
  pressTimer = setTimeout(() => {
    longPress = true;
    showWheel();
  }, 350);
});
launch.addEventListener('pointermove', (event) => {
  if (moving) {
    setSide(event.clientX < window.innerWidth / 2);
    return;
  }
  if (!longPress) return;
  const index = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest('[data-quick-action]')?.dataset.quickAction;
  selectedAction = index === undefined ? null : Number(index);
  for (const item of wheel.children)
    item.classList.toggle('is-selected', Number(item.dataset.quickAction) === selectedAction);
});
launch.addEventListener('pointerup', (event) => {
  clearTimeout(pressTimer);
  if (moving) {
    moving = false;
    setSide(event.clientX < window.innerWidth / 2);
    feedback('ボタン位置を変更しました');
    return;
  }
  if (launch.hasPointerCapture(event.pointerId)) launch.releasePointerCapture(event.pointerId);
  if (longPress) {
    if (selectedAction !== null) {
      hideWheel();
      actions[selectedAction][1]();
    }
  } else if (Date.now() - pressStart < 350) openPanel('timer');
});
launch.addEventListener('pointercancel', () => {
  clearTimeout(pressTimer);
  moving = false;
  hideWheel();
});
launch.addEventListener('click', (event) => {
  if (event.detail === 0) wheel.hidden ? showWheel() : hideWheel();
});
launch.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('pointerdown', (event) => {
  if (!root.contains(event.target)) hideWheel();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hideWheel();
});

async function onHidden() {
  const target = scope;
  const active = ledger.active;
  if (!target || !active || active.owner !== owner) return;
  try {
    const next = await repository.update(target, (saved) => {
      if (saved.active?.id !== active.id || saved.active.owner !== owner) return;
      const now = Date.now();
      if (active.mode === 'nexus') {
        const stale = now - saved.active.checkedAt > 90_000;
        if (finishSession(saved, active.id, stale ? saved.active.checkedAt : now, stale))
          enqueueGroveStudy(saved, active.id);
      } else checkpoint(saved, active.id, owner, now);
    });
    if (scope === target) updateState(next);
  } catch (error) {
    feedback('自動保存を確認できません。次回起動時に記録を確認してください。');
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void onHidden();
  else void syncContext();
});
window.addEventListener('pagehide', () => void onHidden());
window.addEventListener('nexus-discovery-context', () => {
  if (hostScope() !== scope) void syncContext();
  else queueMicrotask(syncResults);
});
setInterval(renderTick, 1000);
setInterval(async () => {
  const target = scope;
  if (!target || document.hidden || waiting || target !== hostScope()) return;
  try {
    const next = await repository.update(target, (saved) => {
      recoverSession(saved, Date.now());
      if (saved.active?.owner === owner) checkpoint(saved, saved.active.id, owner, Date.now());
    });
    if (scope === target && hostScope() === target) updateState(next);
  } catch (error) {
    feedback('自動保存に失敗しました。履歴を確認してください。');
  }
}, CHECKPOINT_MS);
void syncContext();
