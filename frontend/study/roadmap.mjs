import { createGroveLocalStore, reviewGroveConflict, synchronizeGrove } from './grove-sync.mjs';
import {
  activityPlants,
  CHECKPOINT_MS,
  createLedgerRepository,
  dateMs,
  daysUntil,
  upcomingExam,
  emptyLedger,
  finishSession,
  forecast,
  hoursThrough,
  jstDate,
  masteryLevel,
  mergeBackup,
  recoverSession,
  resolveTimerConflict,
  saveManualSession,
  startSession,
  checkpoint,
  timeByDay,
  timerRecord,
} from './roadmap-core.mjs';
import { harvestFromHome } from './grove-explore.mjs';
import {
  availableHarvestOrdinals,
  enqueueGroveStudy,
  claimGroveStudy,
  createGroveDemo,
} from './grove-mvp.mjs';
import {
  createGroveBackup,
  verifyGroveBackup,
  restoreVerifiedGroveBackup,
  GROVE_BACKUP_LIMIT,
} from './grove-backup.mjs';
import { grovePanel, applyGroveAction, cookAtHome, homeGroveReport } from './grove-ui.mjs';
import { islandCells } from './grove-scene.mjs';

import {
  TREES_PER_ISLAND as ISLAND_SIZE,
  islandBiome,
  unlockedIslandCount,
} from './grove-ecosystem.mjs';
import { BIOMES, SPECIES, variantAppearance } from './grove-catalog.mjs';
import {
  TREE_MS,
  EXERCISES,
  trees as treeCatalog,
  validGrove,
  emptyGrove,
  syncTrees,
  collection,
  logExercise,
  restoreGrove,
  animalName,
  seasons,
  candidates,
  dailyLog,
  diaryDay,
} from './grove-log.mjs';

const storage = createLedgerRepository(window.indexedDB);
function updateLedger(target, update) {
  return storage.update(target, (saved) => {
    update(saved);
    if (
      saved.groveStudyQueue?.length &&
      saved.groveStudyQueue.length !== (saved.grove?.claimed?.length ?? 0)
    )
      claimGroveStudy(saved, target, crypto.randomUUID(), Date.now());
    syncTrees(saved, target, Date.now());
  });
}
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
let groveLastEvent = null;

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
let timerConflicts = [];
let historyDirty = false;
let refreshTime;
function syncSessions() {
  let next = ledger.sessions;
  try {
    if (scope && scope !== 'guest' && scope === hostScope()) {
      const conflicts = [];
      const account = window.portalTimerHistory?.(
        scope,
        ledger.sessions.map(timerRecord),
        (local, shared) => conflicts.push({ local, shared: timerRecord(shared) }),
      );
      if (account) {
        next = account.map(timerRecord);
        if (JSON.stringify(timerConflicts) !== JSON.stringify(conflicts)) {
          timerConflicts = conflicts;
          if (conflicts.length)
            feedback('学習履歴の修正が競合しています。学習履歴で両方を確認してください。');
          if (dialog.open && panel === 'history' && !waiting && !editing && !historyDirty)
            renderPanel();
        }
      } else {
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
  const subject = node('select');
  subject.setAttribute('aria-label', '学習する科目');
  const subjectField = field('学習する科目', subject);
  subjectField.className = 'nx-study-subject';
  function choose(id) {
    selected = id;
    const names = studySubjects(id);
    subjectField.hidden = names.length === 0;
    subject.replaceChildren(
      new Option('科目を指定しない', ''),
      ...names.map((name) => new Option(name, name)),
    );
    const current = currentSubject(id);
    subject.value = names.includes(current) ? current : '';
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
  return {
    caption,
    group,
    results,
    subjectField,
    subject: () => subject.value,
    value: () => selected,
  };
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
function studySubjects(id) {
  if (typeof data === 'undefined') return [];
  const names = data.find((item) => item.id === id)?.subjects?.map((item) => item.n) || [];
  if (['sekoE', 'sekoT', 'sekoP'].includes(id)) names.push('A問題', 'B問題');
  return names;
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
// The cycle is a display preference. The ledger remains the only source of elapsed time.
let cycleId = '';
try {
  cycleId = sessionStorage.getItem('nx-study-cycle') || '';
} catch {}
function cycleInfo(active) {
  const seconds = Math.max(0, Math.floor((Date.now() - active.start) / 1000));
  const round = Math.floor(seconds / 1800);
  const position = seconds % 1800;
  const focus = position < 1500;
  const remaining = (focus ? 1500 : 1800) - position;
  const label = (focus ? '集中 ' : '休憩 ') + timeLabel(remaining * 1000).slice(3);
  const net = timeLabel((round * 1500 + Math.min(position, 1500)) * 1000);
  return { label, detail: round + 1 + 'セット目　' + label + '　集中累計 ' + net };
}
function renderTick() {
  if (memoDay !== jstDate(Date.now())) renderHomeMemos();
  if (scope && countdownDay !== jstDate(Date.now())) renderCountdown();
  const active = ledger.active;
  const label = active ? timeLabel(Date.now() - active.start) : '◷';
  launch.textContent = label;
  launch.classList.toggle('is-running', !!active);
  launch.setAttribute('aria-label', active ? '学習計測中 ' + label : '学習タイマー・クイック操作');
  const clock = body.querySelector('[data-study-clock]');
  if (active && dialog.open) body.querySelector('.nx-study-forest')?.refreshForest();
  if (clock) clock.textContent = active ? label : '00:00:00';
  const cycle = body.querySelector('[data-study-cycle]');
  if (cycle && active) cycle.textContent = cycleInfo(active).detail;
  body.querySelector('[data-adjustment][open]')?.refreshAdjustment();
  if (miniTimer) {
    if (!miniMatches(miniTimer)) closeMiniTimer();
    else miniTimer.draw(label);
  }
  const miniButton = body.querySelector('[data-study-mini]');
  if (miniButton)
    miniButton.textContent = miniTimer ? '小窓表示を閉じる（計測は継続）' : '小窓でタイマーを表示';
}

// A mini window is only a view of the existing durable session, never a second timer.
let miniTimer = null;
let miniOpening = false;
function miniMatches(view) {
  return scope === view.scope && scope === hostScope() && ledger.active?.id === view.id;
}
function closeMiniTimer() {
  const view = miniTimer;
  if (!view) return;
  miniTimer = null;
  view.close();
}
function useAppleClock() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}
function supportsMiniTimer() {
  return (
    !!window.documentPictureInPicture?.requestWindow ||
    ((useAppleClock() || typeof HTMLCanvasElement.prototype.captureStream === 'function') &&
      (!!document.pictureInPictureEnabled ||
        typeof HTMLVideoElement.prototype.webkitSetPresentationMode === 'function'))
  );
}
async function openMiniTimer() {
  if (miniOpening || miniTimer || !ledger.active || ledger.active.mode !== 'external') return;
  const active = ledger.active;
  const view = { scope, id: active.id };
  const pomodoro = cycleId === active.id;
  if (!miniMatches(view)) return;
  const title = nameOf(active.qualification) + (active.subject ? ' ／ ' + active.subject : '');
  miniOpening = true;
  try {
    if (window.documentPictureInPicture?.requestWindow) {
      const pip = await window.documentPictureInPicture.requestWindow({ width: 280, height: 140 });
      if (!miniMatches(view)) {
        pip.close();
        return;
      }
      view.close = () => pip.close();
      miniTimer = view;
      const doc = pip.document;
      doc.title = 'NEXUS 学習タイマー';
      doc.body.style.cssText =
        'margin:0;padding:12px;background:#142b2b;color:#fff;font:14px system-ui,sans-serif;overflow:auto';
      const caption = doc.createElement('div');
      caption.textContent = title;
      caption.style.cssText =
        'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#b9e3cf';
      const clock = doc.createElement('div');
      clock.style.cssText =
        'font:bold clamp(24px,12vw,42px) system-ui;font-variant-numeric:tabular-nums;white-space:nowrap';
      clock.setAttribute('aria-label', '学習経過時間');
      const back = doc.createElement('button');
      back.textContent = 'NEXUSで停止・登録';
      back.style.cssText =
        'margin-top:4px;border:1px solid #7caca0;border-radius:6px;background:#244740;color:white;padding:5px 8px;font:inherit;cursor:pointer';
      back.addEventListener('click', () => {
        if (!miniMatches(view)) return closeMiniTimer();
        window.focus();
        openPanel('timer');
      });
      doc.body.append(caption, clock, back);
      view.draw = (label) => {
        clock.textContent = pomodoro ? cycleInfo(active).label : label;
        if (pomodoro) caption.textContent = title + ' · ' + label;
      };
      const ticker = pip.setInterval(() => {
        if (pip.closed || !miniMatches(view)) closeMiniTimer();
        else view.draw(timeLabel(Date.now() - active.start));
      }, 1000);
      view.close = () => {
        pip.clearInterval(ticker);
        pip.close();
      };
      pip.addEventListener(
        'pagehide',
        () => {
          pip.clearInterval(ticker);
          if (miniTimer === view) miniTimer = null;
        },
        { once: true },
      );
      miniTimer = view;
      renderTick();
      feedback('小窓を開きました。閉じても学習計測は継続します。');
      return;
    }

    // Video PiP is the only browser overlay available on many mobile devices.
    // Keep the element connected and request PiP with a second explicit tap after playback is ready.
    const video = document.createElement('video');
    const apple = useAppleClock();
    video.muted = !apple;
    video.playsInline = true;
    video.setAttribute('aria-label', '学習タイマーの小窓プレビュー');
    video.style.cssText = 'display:block;width:100%;max-width:240px;border-radius:8px';
    let stream;
    let clockUrl;
    const controller = new AbortController();
    const hls = apple && !!video.canPlayType('application/vnd.apple.mpegurl');
    const looping = hls && pomodoro;
    if (apple) {
      // The media decoder advances even when WebKit suspends page timers.
      const sync = () => {
        if (miniTimer !== view || !video.readyState || video.seeking) return;
        const elapsed = Math.max(0, (Date.now() - active.start) / 1000);
        const target = looping ? elapsed % 1800 : elapsed;
        if (elapsed >= 86400) {
          closeMiniTimer();
          feedback('小窓の表示は24時間までです。計測は継続しています。');
        } else if (Number.isFinite(video.duration) && Math.abs(video.currentTime - target) > 0.75)
          video.currentTime = target;
      };
      view.draw = sync;
      video.addEventListener('loadedmetadata', sync);
      video.addEventListener('playing', sync);
      video.addEventListener('seeked', sync);
      video.addEventListener('ended', sync);
    } else {
      const canvas = document.createElement('canvas');
      canvas.width = 560;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function')
        throw Error('このブラウザは小窓表示に対応していません');
      view.draw = (label) => {
        ctx.fillStyle = '#142b2b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#b9e3cf';
        ctx.font = '24px system-ui';
        ctx.fillText(title, 22, 46, 516);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 88px monospace';
        ctx.fillText(pomodoro ? cycleInfo(active).label : label, 22, 155, 516);
        ctx.fillStyle = '#b9e3cf';
        ctx.font = '23px system-ui';
        ctx.fillText(pomodoro ? '経過 ' + label : 'NEXUS 学習計測中', 22, 210);
      };
      view.draw(timeLabel(Date.now() - active.start));
      stream = canvas.captureStream(1);
      video.srcObject = stream;
    }
    const preview = node('div');
    preview.style.cssText = 'padding:8px;display:grid;gap:6px;justify-items:start';
    const enter = button('小窓を開く', async () => {
      if (!miniMatches(view)) return closeMiniTimer();
      enter.disabled = true;
      try {
        if (apple) {
          view.draw();
          if (miniTimer !== view) return;
          if (video.paused) void video.play().catch(() => {});
        }
        if (
          apple &&
          video.webkitSupportsPresentationMode?.('picture-in-picture') &&
          video.webkitSetPresentationMode
        )
          video.webkitSetPresentationMode('picture-in-picture');
        else if (document.pictureInPictureEnabled && video.requestPictureInPicture)
          await video.requestPictureInPicture();
        else if (
          video.webkitSupportsPresentationMode?.('picture-in-picture') &&
          video.webkitSetPresentationMode
        )
          video.webkitSetPresentationMode('picture-in-picture');
        else throw Error('動画の小窓表示に非対応です');
        if (miniTimer !== view) view.close();
      } catch {
        if (apple && miniTimer === view) {
          video.controls = true;
          enter.disabled = false;
          feedback(
            '動画の再生ボタンと小窓アイコンをお試しください。iPadの設定で「ピクチャ・イン・ピクチャ」も確認してください。',
          );
          return;
        }
        if (miniTimer === view) closeMiniTimer();
        feedback('この端末では小窓を開けません。学習計測は継続しています。');
      }
    });
    enter.disabled = true;
    const cancel = button('小窓表示を終了', closeMiniTimer);
    preview.append(node('strong', title), video, enter);
    if (apple) {
      preview.append(
        button(
          'NEXUSで停止・登録',
          () => {
            if (!miniMatches(view)) return closeMiniTimer();
            openPanel('timer');
            return stop();
          },
          'primary',
        ),
      );
    }
    preview.append(cancel);
    dialog.insertBefore(preview, body);
    view.close = () => {
      if (document.pictureInPictureElement === video)
        void document.exitPictureInPicture().catch(() => {});
      if (video.webkitPresentationMode === 'picture-in-picture')
        try {
          video.webkitSetPresentationMode('inline');
        } catch {}
      video.pause();
      video.srcObject = null;
      controller.abort();
      if (apple) {
        video.removeAttribute('src');
        video.load();
        if (clockUrl) URL.revokeObjectURL(clockUrl);
      }
      for (const track of stream?.getTracks() ?? []) track.stop();
      preview.remove();
    };
    const exited = () => {
      if (miniTimer === view) closeMiniTimer();
    };
    video.addEventListener('leavepictureinpicture', exited);
    let entered = false;
    video.addEventListener('webkitpresentationmodechanged', () => {
      if (video.webkitPresentationMode === 'picture-in-picture') {
        entered = true;
        enter.disabled = true;
      } else if (entered) exited();
    });
    video.addEventListener('enterpictureinpicture', () => (enter.disabled = true));
    miniTimer = view;
    if (apple) {
      if (hls) {
        video.controls = true;
        video.loop = looping;
        video.title = title;
        const hint = node(
          'small',
          '動画の ▶ を押し、数字が進んだら「小窓を開く」を押してください。',
        );
        preview.insertBefore(hint, video);
        video.addEventListener('playing', () => {
          enter.disabled = false;
          hint.textContent = '「小窓を開く」を押してください。通信が必要です。';
        });
        let fallback = false;
        video.addEventListener('error', () => {
          if (miniTimer !== view) return;
          if (!looping && !fallback && video.src.includes('/elapsed/')) {
            fallback = true;
            enter.disabled = true;
            hint.textContent = '通常時計に切り替えました。動画の ▶ を押してください。';
            video.src = new URL('../../assets/study-hls/clock.m3u8', import.meta.url).href;
            return;
          }
          enter.disabled = true;
          hint.textContent =
            '動画を読み込めません。通信状態を確認し、小窓を閉じて再試行してください。計測は継続します。';
        });
        const exam = qualifications().find((item) => item.id === active.qualification);
        const subjectIndex = exam ? studySubjects(exam.id).indexOf(active.subject) : -1;
        const key =
          exam && encodeURIComponent(exam.id) + (subjectIndex < 0 ? '' : '-' + subjectIndex);
        const playlist = looping
          ? key
            ? 'exams/' + key
            : 'pomodoro'
          : key
            ? 'elapsed/' + key
            : 'clock';
        // A native HLS subtitle rendition stays attached to the media, unlike DOM overlays.
        if (!looping && key) {
          const showTitle = () => {
            for (const track of video.textTracks) {
              if (track.label === '試験名・科目') track.mode = 'showing';
            }
          };
          video.textTracks.addEventListener('addtrack', showTitle, { signal: controller.signal });
          video.addEventListener('loadedmetadata', showTitle);
        }
        video.src = new URL('../../assets/study-hls/' + playlist + '.m3u8', import.meta.url).href;
        return;
      }
      const response = await fetch(new URL('../../assets/study-clock.mp4', import.meta.url), {
        signal: controller.signal,
      });
      if (!response.ok) throw Error('clock');
      const blob = await response.blob();
      if (miniTimer !== view) return;
      clockUrl = URL.createObjectURL(blob.slice(0, blob.size, 'video/mp4'));
      video.src = clockUrl;
    }
    await video.play();
    if (miniTimer === view && miniMatches(view)) {
      enter.disabled = false;
      feedback('「小窓を開く」を押してください。小窓が閉じても学習計測は継続します。');
    }
  } catch {
    if (miniTimer !== view && view.close) return;
    if (miniTimer === view) closeMiniTimer();
    feedback(
      '小窓の準備に失敗しました。通信状態を確認し、Safariで再試行してください。学習計測は継続しています。',
    );
  } finally {
    miniOpening = false;
  }
}
const homeMemos = node('section', '', 'card');
homeMemos.id = 'homeMemos';
homeMemos.hidden = true;
document.getElementById('homeStudy')?.before(homeMemos);
let memoDay = '';

function memoText(item) {
  const line = node('p', item.text);
  line.style.whiteSpace = 'pre-wrap';
  line.style.overflowWrap = 'anywhere';
  if (item.due) line.prepend(node('strong', item.due + ' まで　'));
  return line;
}

function renderHomeMemos() {
  const now = Date.now();
  memoDay = jstDate(now);
  const limit = jstDate(now + 3 * 86400000);
  const upcoming = (ledger.memos || []).filter((item) => item.due >= memoDay && item.due <= limit);
  homeMemos.hidden = !scope || scope !== hostScope() || !upcoming.length;
  homeMemos.replaceChildren();
  if (homeMemos.hidden) return;
  upcoming.sort((a, b) => a.due.localeCompare(b.due));
  homeMemos.append(
    node('h3', '期日が近いメモ'),
    ...upcoming.map(memoText),
    button('MEMOを開く', () => openPanel('memo')),
  );
}

function renderMemos() {
  heading.textContent = 'MEMO';
  body.append(
    node(
      'small',
      'このブラウザに保存します。期日付きメモは3日前から当日までHOMEにも表示します（日本時間）。',
    ),
  );
  for (const dated of [false, true]) {
    const section = node('section', '', 'card');
    const text = node('textarea');
    text.rows = 2;
    text.style.width = '100%';
    const due = input('date');
    const list = node('div');
    function refresh() {
      list.replaceChildren();
      for (const item of ledger.memos || []) {
        if (Boolean(item.due) !== dated) continue;
        const line = memoText(item);
        line.append(
          button('削除', async () => {
            if (!confirm('このメモを削除しますか？')) return;
            if (
              await change(
                (saved) => {
                  saved.memos = saved.memos.filter((row) => row.id !== item.id);
                },
                '削除しました',
                false,
              )
            )
              refresh();
          }),
        );
        list.append(line);
      }
    }
    section.append(node('h3', dated ? '期日付きメモ' : '自由メモ'));
    if (dated) section.append(field('いつまでに', due));
    section.append(
      field(dated ? '何をする' : 'メモ内容', text),
      button(
        dated ? '期日付きメモを追加' : 'メモを追加',
        async () => {
          const item = { id: crypto.randomUUID(), text: text.value.trim(), due: due.value };
          if (!item.text) return feedback('内容を入力してください');
          if (dated && !item.due) return feedback('期日を入力してください');
          if (
            await change(
              (saved) => {
                saved.memos ??= [];
                saved.memos.unshift(item);
              },
              '追加しました',
              false,
            )
          ) {
            if (text.value.trim() === item.text) text.value = '';
            if (due.value === item.due) due.value = '';
            refresh();
          }
        },
        'primary',
      ),
      list,
    );
    refresh();
    body.append(section);
  }
}
const countdown = node('section', '', 'card');
countdown.id = 'homeExamCountdown';
countdown.hidden = true;
document.getElementById('homePane')?.prepend(countdown);
let countdownDay = '';

function renderCountdown() {
  const expanded = countdown.querySelector('details')?.open ?? false;
  countdown.replaceChildren();
  countdown.hidden = !scope || scope !== hostScope();
  if (countdown.hidden) return;
  const now = Date.now();
  countdownDay = jstDate(now);
  const exams = [];
  for (const { id, name } of qualifications()) {
    const plan = ledger.plans[id];
    if (plan?.status === 'acquired') continue;
    const exam = upcomingExam(id, plan?.exam || hostPlan(id).exam, now);
    exams.push({ name, target: ledger.targets.includes(id), ...exam });
  }
  exams.sort(
    (a, b) =>
      Number(!!b.date) - Number(!!a.date) || Number(b.target) - Number(a.target) || a.days - b.days,
  );
  countdown.hidden = !exams.length;
  if (!exams.length) return;
  const more = node('details');
  more.open = expanded;
  more.append(node('summary', 'ほかの試験（' + (exams.length - 1) + '件）'));
  for (const [index, exam] of exams.entries()) {
    const row = node('div');
    const remaining = exam.days ? 'まで あと' + exam.days + '日' : 'は本日';
    row.append(node('strong', exam.name + (exam.date ? '試験' + remaining : '　試験日未定')));
    if (exam.date) {
      const date = node(
        'time',
        '試験日 ' + exam.date.replaceAll('-', '/') + '（' + exam.source + '）',
      );
      date.dateTime = exam.date;
      row.append(node('br'), date);
    }
    (index ? more : countdown).append(row);
  }
  if (exams.length > 1) countdown.append(more);
}

const homeHarvest = node('section', '', 'card');
homeHarvest.id = 'homeGroveHarvest';
homeHarvest.hidden = true;
document.getElementById('homeStudy')?.after(homeHarvest);
let homeReport;
function dismissHomeReport() {
  homeReport?.close();
  homeReport?.remove();
  homeReport = null;
}
const startupChecked = new Set();
const cookChoice = node('select');
cookChoice.append(new Option('オフ', 'off'), new Option('オン', 'on'));
cookChoice.addEventListener('change', async () => {
  const target = scope;
  const enabled = cookChoice.value === 'on';
  const checked = startupChecked.has(target);
  startupChecked.add(target);
  cookChoice.disabled = true;
  const ok = await change(
    (saved) => {
      if (enabled) saved.homeAutoCook = true;
      else delete saved.homeAutoCook;
    },
    '',
    false,
  );
  if (!ok && !checked) startupChecked.delete(target);
  cookChoice.disabled = false;
  if (!ok) {
    renderHomeHarvest();
    harvestInfo.textContent = '自動料理の設定を保存できませんでした。';
  }
});
const harvestChoice = node('select');
const harvestInfo = node('p', '', 'muted');
harvestInfo.setAttribute('role', 'status');
homeHarvest.append(
  node('h2', '🌳 ひびの森'),
  field('自動採取（この端末）', harvestChoice),
  node(
    'small',
    'オンにすると未使用の収穫権も使い、旬の木から倉庫に届けます。手動で採取する場合はオフにしてください。',
  ),
  node('br'),
  field('自動料理（この端末）', cookChoice),
  node(
    'small',
    '次回起動時、採取後の倉庫から材料を使い、作れる最初の料理を日本時間で1日1品作ります。',
  ),
  harvestInfo,
);
harvestChoice.addEventListener('change', async () => {
  const value = harvestChoice.value;
  harvestChoice.disabled = true;
  try {
    const ok = await change(
      (saved) => {
        if (value === 'off') delete saved.homeHarvestTarget;
        else saved.homeHarvestTarget = value === 'all' ? value : Number(value);
      },
      '',
      false,
    );
    if (!ok) {
      renderHomeHarvest();
      harvestInfo.textContent = '設定を保存できませんでした。再度お試しください。';
    }
  } finally {
    harvestChoice.disabled = false;
  }
});
function renderHomeHarvest() {
  homeHarvest.hidden = !scope || scope !== hostScope();
  if (homeHarvest.hidden) return;
  const game = ledger.grove?.ecosystem;
  const count = game ? unlockedIslandCount(game) : 1;
  if (harvestChoice.options.length !== count + 2) {
    harvestChoice.replaceChildren(new Option('オフ', 'off'), new Option('全島', 'all'));
    for (let i = 0; i < count; i++)
      harvestChoice.add(new Option(i + 1 + '｜' + islandBiome(i).name, String(i)));
  }
  cookChoice.value = ledger.homeAutoCook === true ? 'on' : 'off';
  harvestChoice.value = String(ledger.homeHarvestTarget ?? 'off');
  const remaining = game ? availableHarvestOrdinals(game).length : 0;
  const collected =
    game?.events.filter((e) => e.type === 'harvest' && e.id.startsWith('home-harvest:')).length ??
    0;
  harvestInfo.textContent =
    '残り収穫権 ' +
    remaining +
    '回 ・ 自動採取累計 ' +
    collected +
    '回' +
    (ledger.homeHarvestTarget != null && scope !== 'guest' ? '（同期確認後に採取）' : '');
}
async function collectAtHome(target, snapshot) {
  const state = snapshot.grove?.ecosystem;
  const cooking = snapshot.homeAutoCook === true && !startupChecked.has(target);
  if (
    !state ||
    (!cooking && (snapshot.homeHarvestTarget == null || !availableHarvestOrdinals(state).length))
  )
    return snapshot;
  let events;
  const saved = await storage.update(target, (current) => {
    if (
      target !== scope ||
      target !== hostScope() ||
      waiting ||
      document.hidden ||
      current.active ||
      current.homeAutoCook !== snapshot.homeAutoCook ||
      current.homeHarvestTarget !== snapshot.homeHarvestTarget ||
      JSON.stringify(current.grove) !== JSON.stringify(snapshot.grove)
    )
      return;
    const now = Date.now();
    harvestFromHome(current, target, now);
    if (cooking) cookAtHome(current, target, now);
    events = current.grove.ecosystem.events.slice(state.events.length);
  });
  if (!events) return saved;
  if (events.length) grovePending = true;
  if (target === scope && target === hostScope() && !waiting && !document.hidden) {
    if (cooking) startupChecked.add(target);
    if (events.length) {
      dismissHomeReport();
      homeReport = homeGroveReport(events);
      document.body.append(homeReport);
      homeReport.showModal();
    }
  }
  return saved;
}
function updateState(next) {
  if (ledger.active && ledger.active.id !== next.active?.id) studyAudio.pause();
  ledger = next;
  renderHomeMemos();
  renderCountdown();
  renderHomeHarvest();
  updateJournal();
  syncResults();
  renderTick();
}
function downloadGrove(file, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
  const link = node('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Closing a dialog leaves its DOM connected. Discard the archive input and
// pending choice before another account or a later visit can reuse them.
function clearGroveReview() {
  document.getElementById('grove-conflict')?.remove();
}
dialog.addEventListener('close', () => {
  if (!dialog.open) clearGroveReview();
});
function conflictPanel() {
  const box = node('section');
  box.id = 'grove-conflict';
  box.hidden = !groveConflict;
  const details = node('div');
  const target = scope;
  const current = () =>
    dialog.open && box.isConnected && !box.hidden && target === scope && target === hostScope();
  const compare = button('競合した森を比較', async () => {
    if (!current() || waiting || compare.disabled) return;
    compare.disabled = true;
    details.replaceChildren();
    const ticket = node('div');
    details.append(ticket);
    const reviewing = () => current() && ticket.isConnected;
    try {
      const remoteStore = window.portalGroveStore?.(target);
      if (!remoteStore || !navigator.onLine) throw Error('オンラインで再確認してください。');
      const qualificationIds = qualifications().map((item) => item.id);
      const localStore = createGroveLocalStore({
        repository: storage,
        clock: Date.now,
        qualificationIds,
        currentScope: () => (reviewing() && !waiting ? target : null),
      });
      const review = await reviewGroveConflict({
        scope: target,
        localStore,
        remoteStore,
        now: Date.now,
        qualificationIds,
      });
      if (!reviewing()) return;
      for (const [key, label] of [
        ['local', 'この端末'],
        ['shared', 'クラウド'],
      ]) {
        const file = review[key];
        details.append(node('h4', label));
        if (!file) {
          details.append(node('p', '森の保存データが見つかりません。'));
          continue;
        }
        const game = file.data.grove?.ecosystem;
        const harvests = game?.events.filter((event) => event.type === 'harvest') ?? [];
        const last = harvests.at(-1);
        details.append(
          node(
            'p',
            '学習 ' +
              file.data.sessions.length +
              '件 ・ 樹木 ' +
              (game?.trees.length ?? 0) +
              '本 ・ 動物 ' +
              (game?.animals.length ?? 0) +
              '匹 ・ 収穫 ' +
              harvests.length +
              '回',
          ),
        );
        if (last)
          details.append(
            node(
              'p',
              '最終収穫 ' +
                new Date(last.at).toLocaleString('ja-JP') +
                ' ・ ' +
                (treeCatalog.find((tree) => tree.materialId === last.materialId)?.materialName ??
                  last.materialId),
            ),
          );
        details.append(
          button(label + 'の森を保存', () => {
            if (reviewing()) downloadGrove(file, 'nexus-grove-' + key + '.json');
          }),
        );
      }
      if (review.acceptShared || review.acceptSharedAfterArchives) {
        const needsBothArchives = Boolean(review.acceptSharedAfterArchives);
        const input = node('input');
        input.type = 'file';
        input.accept = '.json';
        const sharedInput = node('input');
        sharedInput.type = 'file';
        sharedInput.accept = '.json';
        const apply = button('クラウドの森をこの端末に採用', async () => {
          if (!reviewing() || apply.disabled || waiting) return;
          const file = input.files?.[0];
          if (!file || file.size > GROVE_BACKUP_LIMIT)
            return feedback('退避した端末のJSONを選択してください。');
          const sharedFile = sharedInput.files?.[0];
          if (needsBothArchives && (!sharedFile || sharedFile.size > GROVE_BACKUP_LIMIT))
            return feedback('退避したクラウドのJSONも選択してください。');
          if (
            !window.confirm(
              needsBothArchives
                ? 'この端末の森をクラウドの森に置き換えます。端末だけの学習履歴・樹木・在庫などは退避JSONのみに残り、既存の森に直接上書き復元できません。両方のJSONを安全な場所に保管してください。続けますか？'
                : 'この端末の森をクラウドの森に置き換えます。端末だけの収穫結果は退避ファイルに残ります。続けますか？',
            )
          )
            return;
          apply.disabled = true;
          try {
            const content = await file.text();
            const sharedContent = needsBothArchives ? await sharedFile.text() : null;
            if (!reviewing()) return;
            if (needsBothArchives)
              await review.acceptSharedAfterArchives(
                JSON.parse(content),
                JSON.parse(sharedContent),
              );
            else await review.acceptShared(JSON.parse(content));
            if (!reviewing()) return;
            groveConflict = false;
            details.replaceChildren();
            box.hidden = true;
            feedback('クラウドの森を採用しました。');
            await syncContext();
            if (scope === target && dialog.open && panel === 'grove') renderPanel();
          } catch (error) {
            if (reviewing())
              feedback(
                error instanceof SyntaxError
                  ? '退避ファイルの形式を確認してください。'
                  : error.message,
              );
          } finally {
            apply.disabled = false;
          }
        });
        details.append(
          node(
            'p',
            needsBothArchives
              ? '合算はできません。両方の森を保存してJSONを選択してください。採用後、端末だけの学習履歴・樹木・在庫などは退避JSONのみに残り、既存の森には直接上書き復元できません。'
              : '合算はできません。先にこの端末の森を保存し、退避したファイルを選択してください。',
          ),
          field('端末の退避ファイル', input),
        );
        if (needsBothArchives) details.append(field('クラウドの退避ファイル', sharedInput));
        details.append(apply);
      } else
        details.append(node('p', '履歴の欠落や巻き戻りを防ぐため、置き換えを停止しています。'));
      details.append(button('変更せず保留', () => details.replaceChildren()));
    } catch (error) {
      if (reviewing()) feedback(error.message);
    } finally {
      compare.disabled = false;
    }
  });
  const card = node('div', '', 'nx-grove-card');
  card.append(compare, details);
  box.append(card);
  return box;
}
let groveConflict = false;
let groveBusy = false;
let grovePending = false;
let groveStatus = '';
let lastGroveSync = '';
function groveStatusText() {
  return [groveStatus, lastGroveSync].filter(Boolean).join(' ・ ');
}
function displayGroveStatus(text) {
  groveStatus = text;
  const status = document.getElementById('grove-sync-status');
  const box = document.getElementById('grove-conflict');
  if (box) box.hidden = !groveConflict;
  if (status) status.textContent = groveStatusText();
}
function queueGroveSync() {
  grovePending = true;
  if (!groveBusy) void runGroveSync();
}
async function runGroveSync() {
  grovePending = false;
  const target = scope;
  if (!target || target !== hostScope() || waiting || document.hidden) return;
  if (target === 'guest') {
    if ((ledger.homeHarvestTarget == null && !ledger.homeAutoCook) || ledger.active) return;
    groveBusy = true;
    try {
      const saved = await collectAtHome(target, ledger);
      if (target === scope && target === hostScope() && !waiting) updateState(saved);
    } catch {
      if (target === scope) harvestInfo.textContent = '森の自動処理を保留しました。';
    } finally {
      groveBusy = false;
      if (grovePending) queueMicrotask(queueGroveSync);
    }
    return;
  }
  if (ledger.active || navigator.onLine === false) {
    displayGroveStatus(ledger.active ? '計測終了後に森を同期' : 'オフライン・森の変更は未送信');
    return;
  }
  groveBusy = true;
  try {
    const remoteStore = window.portalGroveStore?.(target);
    if (!remoteStore) {
      displayGroveStatus('森の同期待ち（端末に保持）');
      return;
    }
    displayGroveStatus('森を同期中');
    const qualificationIds = qualifications().map((item) => item.id);
    const localStore = createGroveLocalStore({
      repository: storage,
      clock: Date.now,
      qualificationIds,
      currentScope: () => (scope === hostScope() && !waiting ? scope : null),
    });
    const syncOptions = {
      scope: target,
      localStore,
      remoteStore,
      now: Date.now,
      qualificationIds,
    };
    let result = await synchronizeGrove(syncOptions);
    // A legacy client may have saved unrelated fields in the same account row.
    // Re-read both replicas once. Never replay a rejected payload blindly.
    if (
      result.reason === 'remote-cas-rejected' &&
      scope === target &&
      target === hostScope() &&
      !waiting &&
      !document.hidden &&
      navigator.onLine !== false
    )
      result = await synchronizeGrove(syncOptions);
    if (scope !== target || target !== hostScope()) return;
    groveConflict = result.action === 'conflict';
    if (result.action === 'synced') {
      const saved = await collectAtHome(target, await storage.read(target));
      if (scope !== target || target !== hostScope() || waiting) return;
      groveStatus = '';
      lastGroveSync = '森の最終同期 ' + new Date().toLocaleTimeString('ja-JP');
      updateState(saved);
      if (result.reason && dialog.open && panel === 'grove' && !groveDemo) renderPanel();
    } else if (result.action === 'conflict') {
      groveStatus =
        '森の同期が競合しました。両端末で完全バックアップを保存してください。自動上書きは停止中です。';
    } else {
      groveStatus = result.action === 'idle' ? '' : '森の同期待ち（端末に保持）';
    }
  } catch {
    if (scope === target) groveStatus = '森の同期を再試行します。端末の記録を保持しています。';
  } finally {
    groveBusy = false;
    displayGroveStatus(groveStatus);
    if (grovePending) queueMicrotask(queueGroveSync);
  }
}
window.addEventListener('online', queueGroveSync);
window.addEventListener('offline', queueGroveSync);
setInterval(queueGroveSync, 60000);
async function change(update, success, redraw = true) {
  const target = scope;
  if (!target || target !== hostScope() || waiting) {
    feedback('保存対象を確認できません。少し待って再試行してください。');
    return false;
  }
  waiting = true;
  try {
    const next = await updateLedger(target, update);
    if (scope !== target || hostScope() !== target) return false;
    queueMicrotask(queueGroveSync);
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
    dismissHomeReport();
    studyAudio.pause();
    closeMiniTimer();
    clearGroveReview();
    groveConflict = false;
    lastGroveSync = '';
    groveStatus = '';
    sessions = [];
    timerConflicts = [];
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
      await updateLedger(previousScope, (saved) => {
        if (saved.active?.owner === owner && saved.active.mode === 'nexus')
          finishSession(saved, saved.active.id, saved.active.checkedAt, true);
      });
    }
    if (ticket !== contextTicket || target !== hostScope()) return;
    previousScope = target;
    const next = await updateLedger(target, (saved) => recoverSession(saved, Date.now()));
    if (ticket !== contextTicket || target !== hostScope()) return;
    updateState(next);
    queueGroveSync();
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
  if (panel !== next) message = '';
  panel = next;
  dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  renderPanel();
}
function renderPanel() {
  refreshResults = null;
  refreshTime = null;
  historyDirty = false;
  dialog.classList.toggle('nx-grove-full', panel === 'grove');
  dialog.classList.toggle('nx-roadmap-toc', panel === 'sections');
  body.replaceChildren();
  notice.textContent = message;
  const nav = node('div', '', 'nx-roadmap-tabs');
  for (const [key, label] of [
    ['timer', 'タイマー'],
    ['memo', 'MEMO'],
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
  if (panel === 'memo') renderMemos();
  if (panel === 'collection') renderCollection();
  if (panel === 'exercise') renderExercise();
  if (panel === 'journal') {
    heading.textContent = '森の日記';
    body.append(
      button('森へ戻る', () => openPanel('timer')),
      journalView(),
    );
  }
  if (panel === 'grove') renderGrove();
  if (panel === 'roadmap') renderRoadmap();
  if (panel === 'history') renderHistory();
  if (panel === 'sections') renderSections();
  renderTick();
}
async function start(id, mode, subject = currentSubject(id)) {
  return change((saved) => {
    recoverSession(saved, Date.now());
    startSession(saved, {
      id: crypto.randomUUID(),
      qualification: id,
      subject,
      mode,
      now: Date.now(),
      owner,
    });
  }, '計測開始・端末に保存しました');
}
// Keep one contiguous interval so all existing history, sync and forest calculations
// see the same net time. A deduction shortens the end, never the start.
function adjustedTime(active, end, minutes, removeBreaks) {
  const elapsed = end - active.start;
  const breaks = removeBreaks
    ? Math.floor(elapsed / 1800000) * 300000 + Math.max(0, (elapsed % 1800000) - 1500000)
    : 0;
  const omitted = minutes * 60000 + breaks;
  if (!Number.isSafeInteger(minutes) || minutes < 0 || omitted >= elapsed) return null;
  return { end: end - omitted, net: elapsed - omitted, omitted };
}

function adjustmentPanel(active) {
  const box = node('details', '', 'nx-study-options');
  const minutes = input('number', '0', { min: '0', max: '1440', step: '1' });
  const breaks = input('checkbox', '');
  const preview = node('p', '', 'muted');
  const save = button(
    '差し引いて登録',
    () => stop({ id: active.id, minutes: minutes.valueAsNumber, removeBreaks: breaks.checked }),
    'primary',
  );
  const update = () => {
    const value = adjustedTime(active, Date.now(), minutes.valueAsNumber, breaks.checked);
    save.disabled = !value || !value.omitted;
    preview.textContent = value
      ? '差引 ' + timeLabel(value.omitted) + '　登録 ' + timeLabel(value.net)
      : '計測時間より短い分数を整数で入力してください。';
  };
  box.append(node('summary', '勉強していない時間を差し引く'), field('差し引く分数', minutes));
  if (cycleId === active.id)
    box.append(field('ポモドーロの休憩も除く（入力分と重複しないようにしてください）', breaks));
  box.append(node('small', '開始時刻を保ち、差し引いた分だけ終了時刻を早めます。'), preview, save);
  box.addEventListener('input', update);
  box.addEventListener('toggle', update);
  box.refreshAdjustment = update;
  box.dataset.adjustment = '';
  return box;
}

async function stop(adjustment = null) {
  const active = ledger.active;
  if (!active || waiting) return;
  if (adjustment && adjustment.id !== active.id) return feedback('計測対象が変更されました');
  const now = Date.now();
  const stale = active.mode === 'nexus' && now - active.checkedAt > 90000;
  let end = stale ? active.checkedAt : now;
  const overDay = active.mode === 'external' && now - active.start > 24 * 3600000;
  if (overDay) {
    const endText = window.prompt(
      '24時間以上経過しています。実際の終了時刻（JST）を入力してください。形式：YYYY-MM-DDTHH:mm:ss',
      dateTime(active.checkedAt),
    );
    if (!endText) return;
    end = parseTime(endText);
    if (
      !Number.isSafeInteger(end) ||
      end <= active.start ||
      end > now ||
      end - active.start > 24 * 3600000
    )
      return feedback('24時間以内の実際の終了時刻を確認してください');
  }
  if (adjustment) {
    const value = adjustedTime(active, end, adjustment.minutes, adjustment.removeBreaks);
    if (!value || !value.omitted)
      return feedback('差引後の学習時間が残るように分数を確認してください。');
    if (
      !window.confirm(
        nameOf(active.qualification) +
          '　' +
          active.subject +
          '\n計測 ' +
          timeLabel(end - active.start) +
          ' − 未学習 ' +
          timeLabel(value.omitted) +
          '\n登録 ' +
          timeLabel(value.net) +
          '　終了 ' +
          dateTime(value.end).replace('T', ' ') +
          '（JST）\nこの内容で登録しますか？',
      )
    )
      return;
    end = value.end;
  } else if (
    !overDay &&
    active.mode === 'external' &&
    !window.confirm(
      nameOf(active.qualification) +
        'の外部学習 ' +
        timeLabel(end - active.start) +
        (cycleId === active.id ? '（休憩込み・' + cycleInfo(active).detail + '）' : '') +
        ' を登録しますか？ 差し引く場合はキャンセルし、タイマーの「勉強していない時間を差し引く」を開いてください。',
    )
  )
    return;
  await change((saved) => {
    if (!finishSession(saved, active.id, end, stale)) throw Error('計測対象が変更されました');
    if (end > active.start) enqueueGroveStudy(saved, active.id);
  }, '学習時間を保存しました');
}
function grove() {
  return validGrove(ledger.groveLog) ? ledger.groveLog : emptyGrove();
}

function selectOptions(values) {
  const select = node('select');
  for (const value of values) select.append(new Option(value, value));
  return select;
}

function renderExercise() {
  heading.textContent = '運動ログ';
  const kind = selectOptions(EXERCISES);
  const amount = input('number', '', { min: 1, step: 1, placeholder: '数量' });
  const unit = selectOptions(['分', '回']);
  const when = input('datetime-local', dateTime(Date.now()));
  const id = crypto.randomUUID();
  const target = scope;
  const game = grove();
  const animals = game.workouts.filter((w) => w.animal);
  body.append(
    button('森へ戻る', () => openPanel('timer')),
    node('strong', '運動 ' + game.workouts.length + '件　・　動物 ' + animals.length + '匹'),
    node(
      'p',
      '実施した運動を記録すると、最新の島に動物がやってきます。日本時間の1日につき最初の3件まで。休養日も大切に。',
    ),
    field('実施日時（JST）', when),
    field('運動種目', kind),
    field('時間・回数', amount),
    field('単位', unit),
    button(
      '運動を記録',
      async () => {
        const event = {
          id,
          at: parseTime(when.value),
          kind: kind.value,
          amount: Number(amount.value),
          unit: unit.value,
        };
        if (
          !Number.isSafeInteger(event.at) ||
          event.at <= 0 ||
          event.at > Date.now() ||
          !Number.isInteger(event.amount) ||
          event.amount < 1
        )
          return feedback('実施済みの日時と正の整数を入力してください');
        if (
          !confirm(
            dateTime(event.at).replace('T', ' ') +
              '　' +
              event.kind +
              ' ' +
              event.amount +
              event.unit +
              ' を記録しますか？',
          )
        )
          return;
        await change(
          (saved) => logExercise(saved, target, event, Date.now()),
          '運動を記録しました',
        );
      },
      'primary',
    ),
  );
  const list = node('div', '', 'nx-grove-list');
  const rows = [...game.workouts].sort((a, b) => b.at - a.at);
  let offset = 0;
  const more = button('続きを表示', appendRows);
  function appendRows() {
    for (const w of rows.slice(offset, offset + 20)) {
      const card = node('section');
      card.append(
        node('strong', w.kind + ' ' + w.amount + w.unit),
        node('small', dateTime(w.at).replace('T', ' ') + ' JST'),
      );
      const a = w.animal;
      card.append(
        node(
          'div',
          a
            ? animalName(w) +
                ' ・島' +
                (a.island + 1) +
                '　HP ' +
                a.hp +
                '/' +
                a.maxHp +
                '　ATK ' +
                a.attack
            : '記録のみ（当日上限）',
        ),
      );
      const edit = node('details');
      const value = input('number', w.amount, { min: 1, step: 1 });
      edit.append(
        node('summary', '数量を修正'),
        field(w.unit, value),
        button('数量を保存', () =>
          change((saved) => {
            const row = saved.groveLog.workouts.find((item) => item.id === w.id);
            const n = Number(value.value);
            if (
              !row ||
              row.amount !== w.amount ||
              !Number.isSafeInteger(n) ||
              n < 1 ||
              n > (row.unit === '分' ? 1440 : 99999)
            )
              throw Error('数量と最新の記録を確認してください');
            row.amount = n;
          }, '数量を修正しました'),
        ),
      );
      if (w.unit !== '件') card.append(edit);
      list.append(card);
    }
    offset += 20;
    more.hidden = offset >= rows.length;
  }
  appendRows();
  body.append(list, more);
}

import { CELESTIAL_FUSIONS } from './grove-tree-catalog.mjs';
function fusionHint(tree) {
  const recipe = CELESTIAL_FUSIONS.find((r) => r[2] === tree.id);
  return recipe
    ? '合成 ' +
        recipe
          .slice(0, 2)
          .map((k) => treeCatalog.find((t) => t.id === k).name)
          .join(' × ')
    : '';
}
function renderCollection() {
  heading.textContent = '樹木図鑑';
  const records = new Map();
  const history = collection(grove(), ledger.grove?.ecosystem);
  history.forEach((plant) => {
    if (!records.has(plant.speciesId)) records.set(plant.speciesId, []);
    records.get(plant.speciesId).push(plant);
  });
  const query = input('search', '', { placeholder: '樹木・季節・島で検索' });
  const filter = selectOptions(['すべて', '発見済み', '未発見']);
  const list = node('div', '', 'nx-grove-list');
  const score = node('progress');
  score.max = treeCatalog.length;
  score.value = records.size;
  score.setAttribute('aria-label', '樹木図鑑の達成度');
  body.append(
    button('森へ戻る', () => openPanel('timer')),
    node(
      'strong',
      '発見 ' + records.size + ' / ' + treeCatalog.length + '種　・　累計 ' + history.length + '本',
    ),
    score,
    node(
      'small',
      '確定タイマーで育てた木と合成した木を収録。旧履歴・手入力・復元分は収穫できない記念樹です。幻想種を含みます。',
    ),
    field('図鑑検索', query),
    field('表示する木', filter),
    list,
  );
  function draw() {
    list.replaceChildren();
    for (const tree of [...treeCatalog].sort(
      (a, b) => Number(records.has(b.id)) - Number(records.has(a.id)),
    )) {
      const rows = records.get(tree.id);
      const habitat = fusionHint(tree) || BIOMES.find((b) => b.id === tree.biomeId)?.name || '全島';
      const hint =
        habitat +
        ' ・ ' +
        (seasons[tree.season] || '通年') +
        ' ・ ' +
        { common: '普通', rare: '希少', legendary: '伝説', mythic: '神話' }[tree.rarity];
      if (
        (filter.selectedIndex === 1 && !rows) ||
        (filter.selectedIndex === 2 && rows) ||
        !(hint + tree.name).includes(query.value.trim())
      )
        continue;
      const card = node('details');
      const summary = node('summary');
      const icon = node('canvas', '', 'nx-tree-icon');
      icon.width = 96;
      icon.height = 112;
      const context = icon.getContext('2d');
      if (context) {
        context.setTransform(2, 0, 0, 2, 48, 98);
        drawTree(context, treeCatalog.indexOf(tree), 1);
      }
      if (!rows) icon.classList.add('unseen');
      summary.append(
        icon,
        node('strong', rows ? tree.name + ' × ' + rows.length : '未発見'),
        node('small', hint),
      );
      card.append(summary);
      if (rows) {
        card.append(node('p', '初発見 ' + jstDate(rows[0].at) + '　・　' + tree.materialName));
        card.ontoggle = () => {
          if (!card.open || card.childElementCount > 2) return;
          for (const row of rows)
            card.append(
              node(
                'small',
                dateTime(row.at).replace('T', ' ') +
                  ' JST　島' +
                  (row.island + 1) +
                  '　' +
                  ({
                    manual: '記念樹・手入力',
                    external: '記念樹・外部',
                    nexus: '記念樹・NEXUS',
                    timer: 'タイマー',
                    fusion: '合成',
                  }[row.mode] || '学習') +
                  (row.status === 'fused' ? '（合成済み）' : ''),
              ),
            );
        };
      } else card.append(node('small', 'ヒント　' + tree.name[0] + '…'));
      list.append(card);
    }
    if (!list.childElementCount) list.textContent = '該当する木はありません';
  }
  query.oninput = filter.onchange = draw;
  draw();
}

function dayText(row) {
  return (
    '実績　学習 ' +
    timeLabel(row.ms) +
    ' ・ 運動 ' +
    row.workouts +
    '件\n森　植樹 ' +
    row.plants +
    '本' +
    (row.fusions ? '　合成 ' + row.fusions + '本' : '') +
    (row.harvests ? '　収穫 ' + row.harvests + '回' : '') +
    (row.meals ? '　料理 ' + row.meals + '皿' : '') +
    (row.discoveries.length ? '　初発見 ' + row.discoveries.join('、') : '') +
    (row.animals.length ? '　仲間 ' + row.animals.join('、') : '')
  );
}
function journalView() {
  const days = dailyLog({ ...ledger, groveLog: grove() });
  const view = node('section', '', 'nx-grove-journal');
  const date = input('date', diaryDay(Date.now()));
  const summary = node('p');
  const period = selectOptions(['1日', '直近7日', '累計']);
  function show() {
    const end = dateMs(date.value);
    if (end === null) return;
    const start =
      period.selectedIndex === 2 ? 0 : end - (period.selectedIndex === 1 ? 6 : 0) * 86400000;
    const rows = [...days]
      .filter(([key]) => dateMs(key) >= start && dateMs(key) <= end)
      .map(([, row]) => row);
    const total = {
      ms: 0,
      workouts: 0,
      plants: 0,
      fusions: 0,
      harvests: 0,
      meals: 0,
      animals: [],
      discoveries: [],
    };
    for (const row of rows) {
      for (const key of ['ms', 'workouts', 'plants', 'fusions', 'meals', 'harvests'])
        total[key] += row[key];
      total.animals.push(...row.animals);
      total.discoveries.push(...row.discoveries);
    }
    summary.textContent = dayText(total);
  }
  period.onchange = date.onchange = show;
  view.append(
    node('strong', '森の日記'),
    node('small', '朝4時区切り（JST）・端末の記録から自動集計'),
    field('日記の日付', date),
    field('集計期間', period),
    summary,
  );
  show();
  return view;
}
const diaryList = document.getElementById('diary418List');
let diaryView;
let diaryRevision = '';
function updateJournal() {
  if (!diaryList) return;
  const revision = JSON.stringify([
    scope,
    diaryDay(Date.now()),
    ledger.sessions.map((s) => [s.id, s.start, s.end]),
    grove().workouts.map((w) => w.id),
    grove().plants.length,
    grove().archive?.length,
    ledger.grove?.ecosystem.events.length,
  ]);
  if (revision === diaryRevision) return;
  diaryRevision = revision;
  diaryView?.remove();
  if (!scope || (!ledger.sessions.length && !grove().workouts.length)) return;
  diaryView = journalView();
  diaryList.before(diaryView);
}

function drawIsland(canvas, island, count, progress, plants) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(3, 0, 0, 3, 480, 354);
  ctx.clearRect(-160, -118, 320, 214);
  const { oval, polygon } = brushes(ctx);
  oval(0, 28, 129, 57, '#072c324d');
  for (let y = 18; y >= 0; y--) {
    polygon(y > 5 ? '#a27448' : '#63973c', [0, y - 66], [145, y], [0, y + 66], [-145, y]);
  }
  polygon('#ffffff25', [-145, 0], [0, 66], [0, 84], [-145, 18]);
  const cells = islandCells();
  for (const { x, y, i } of cells) {
    polygon(i % 2 ? '#a9d969' : '#b5df74', [x - 29, y], [x, y - 13.5], [x + 29, y], [x, y + 13.5]);
    oval(x - 9, y + 3, 2, 1, '#86bd52');
    oval(x - 6, y + 1, 1.2, 1.8, i % 3 ? '#fff4bc' : '#ff995c');
  }
  for (const { x, y, order } of cells.sort((a, b) => a.y - b.y)) {
    if (order > count) continue;
    const growing = order === count;
    const plant = plants[island * ISLAND_SIZE + order];
    ctx.save();
    ctx.translate(x, y + 3);
    drawTree(
      ctx,
      plant ? treeCatalog.findIndex((t) => t.id === plant.speciesId) : 0,
      growing ? 0.32 + progress * 0.6 : 1,
    );
    ctx.restore();
  }
  const visitors = grove()
    .workouts.filter((w) => w.animal?.island === island)
    .slice(-5);
  for (const [i, { animal }] of visitors.entries()) {
    const species = SPECIES.find((s) => s.id === animal.speciesId);
    const color = variantAppearance(species.biomeId, animal.variantId).color || '#d68d55';
    const x = (i - 2) * 37;
    const y = species.motion === 'fly' ? -79 : 56 - Math.abs(x) * 0.45;
    oval(x, y + 2, 10, 6, '#17473a55');
    oval(x, y, 9, 6, color);
    oval(x + 6, y - 5, 6, 6, color);
    oval(x + 8, y - 6, 1.5, 1.5, '#122934');
    if (species.motion === 'fly') polygon('#ffe7ad', [x - 6, y], [x - 12, y - 12], [x + 2, y - 3]);
    else for (const dx of [3, 7]) oval(x + dx, y - 11, 1.8, 4, color);
  }
}

function studyForest(savedMs) {
  const card = node('section', '', 'nx-study-forest');
  const history = collection(grove(), ledger.grove?.ecosystem);
  const plants = history.filter((t) => t.mode !== 'fusion');
  const discoveries = new Set(history.map((t) => t.speciesId));
  const found = discoveries.size;
  const latestTree = treeCatalog.find((t) => t.id === [...discoveries].at(-1));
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
  const habitat = node('div');
  const residents = node('small');
  const odds = node('details');
  const links = node('div', '', 'nx-grove-links');
  links.append(
    button('樹木図鑑', () => openPanel('collection')),
    button('運動ログ', () => openPanel('exercise')),
    button('森の日記', () => openPanel('journal')),
  );
  card.append(title, habitat, canvas, nav, meter, caption);
  if (latestTree) card.append(node('small', '最近の発見　' + latestTree.name));
  card.append(residents, links, odds);
  function update(step = 0) {
    const elapsed = ledger.active ? Math.max(0, Date.now() - ledger.active.start) : 0;
    const game = grove();
    const progressMs = ((ledger.grove?.ms ?? 0) % TREE_MS) + elapsed;
    const total = plants.length * TREE_MS + progressMs;
    const trees = Math.floor(total / TREE_MS);
    const remainder = total % TREE_MS;
    const latest = Math.max(0, Math.floor(trees / ISLAND_SIZE));
    const island = Math.min(latest, Math.max(0, (selectedIsland ?? latest) + step));
    selectedIsland = island === latest ? null : island;
    const count = Math.min(ISLAND_SIZE, trees - island * ISLAND_SIZE);
    title.textContent =
      'ひびの森　' +
      trees +
      '本 ｜ ' +
      timeLabel(savedMs + elapsed) +
      (ledger.active ? '（予想）' : '');
    nav.hidden = latest === 0;
    previous.disabled = island === 0;
    next.disabled = island === latest;
    page.textContent = '島 ' + (island + 1) + ' / ' + (latest + 1);
    meter.value = remainder;
    caption.textContent = 'タイマー25分で1本　次の木まで ' + timeLabel(TREE_MS - remainder + 999);
    habitat.textContent =
      islandBiome(island).name + '　・　発見 ' + found + '/' + treeCatalog.length + '種';
    const frame = [island, count, Math.floor(remainder / 60000)].join('/');
    if (frame === lastFrame) return;
    lastFrame = frame;
    const animals = game.workouts.filter((w) => w.animal?.island === island);
    residents.textContent = animals.length
      ? '島の仲間 ' + animals.length + '匹　' + animals.slice(-3).map(animalName).join('、')
      : '運動を記録すると動物が仲間になります';
    const pool = candidates(
      Math.floor((ledger.grove?.ecosystem.earnedTrees ?? 0) / ISLAND_SIZE),
      Date.now(),
    );
    odds.replaceChildren(
      node('summary', '次の木の候補と確率（現在の季節）'),
      node('p', pool.map((t) => t.name + ' ' + t.weight / 10 + '%').join(' ・ ')),
    );
    canvas.setAttribute('aria-label', island + 1 + '番目の島に成木が' + count + '本');
    drawIsland(canvas, island, count, remainder / TREE_MS, plants);
  }
  card.refreshForest = update;
  update();
  return card;
}

function enableCycle(enabled = true) {
  if (ledger.active?.mode !== 'external') return;
  cycleId = enabled ? ledger.active.id : '';
  try {
    sessionStorage.setItem('nx-study-cycle', cycleId);
  } catch {}
  renderPanel();
}
const studyAudio = new Audio();
studyAudio.loop = true;
studyAudio.preload = 'none';
studyAudio.volume = 0.4;
const musicPanel = node('details', '', 'nx-study-options');
const trackChoice = node('select');
trackChoice.setAttribute('aria-label', '学習BGM');
for (const [key, label] of [
  ['', '無音'],
  ['piano', '朝の書斎 ｜ ピアノ'],
  ['rhodes', '静かな歩幅 ｜ ローファイ'],
  ['ambient', '夜の余白 ｜ アンビエント'],
]) {
  trackChoice.append(new Option(label, key));
}
const musicToggle = button('再生', () => {
  if (studyAudio.paused) void playMusic();
  else studyAudio.pause();
});
const musicStatus = node('summary', '学習BGM ・ 無音');
function refreshMusic() {
  musicToggle.disabled = !trackChoice.value;
  musicToggle.textContent = studyAudio.paused ? '再生' : '一時停止';
  musicStatus.textContent =
    '学習BGM ・ ' + (studyAudio.paused ? '停止中' : trackChoice.selectedOptions[0].textContent);
}
async function playMusic() {
  try {
    await studyAudio.play();
  } catch (error) {
    if (error.name !== 'AbortError')
      feedback('BGMを再生できません。通信状態を確認し、再生を押してください。');
  }
  refreshMusic();
}
trackChoice.onchange = () => {
  studyAudio.pause();
  if (trackChoice.value) {
    studyAudio.src = new URL(
      '../../assets/study-music/' + trackChoice.value + '.mp3',
      import.meta.url,
    ).href;
    void playMusic();
  } else {
    studyAudio.removeAttribute('src');
    studyAudio.load();
  }
  refreshMusic();
};
studyAudio.addEventListener('playing', refreshMusic);
studyAudio.addEventListener('pause', refreshMusic);
musicToggle.disabled = true;
const evidence = node(
  'small',
  '好きな曲は単純作業で注意を保つ助けになる場合があります。歌詞なしでも学習成績の向上は保証されません。曲は研究を参考にしたオリジナルです。',
);
for (const [label, doi] of [
  ['注意の研究', '10.1007/s00426-020-01400-6'],
  ['記憶・読解の研究', '10.5334/joc.273'],
]) {
  const link = node('a', label);
  link.href = 'https://doi.org/' + doi;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  evidence.append('　', link);
}
musicPanel.append(
  musicStatus,
  trackChoice,
  musicToggle,
  node(
    'small',
    '曲を選ぶと繰り返し再生します。音量は端末で調整してください。読解や暗記では無音も試してください。',
  ),
);
musicPanel.append(evidence);
function renderTimer() {
  heading.textContent = '学習タイマー';
  const active = ledger.active;
  const clock = node('div', '00:00:00', 'nx-roadmap-clock');
  clock.dataset.studyClock = '';
  body.append(clock, musicPanel);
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
      button('停止・登録', () => stop(), 'primary'),
      adjustmentPanel(active),
    );
    if (active.mode !== 'external') {
      body.append(
        button('アプリ移動後も計測する', () =>
          change((saved) => {
            if (saved.active?.id !== active.id) throw Error('計測対象が変更されました');
            saved.active.mode = 'external';
          }, '継続計測に切り替えました'),
        ),
      );
    }
    const miniButton = button('小窓でタイマーを表示', async () => {
      if (miniTimer) {
        closeMiniTimer();
        feedback('小窓を閉じました。学習計測は継続しています。');
        renderTick();
        return;
      }
      if (active.mode !== 'external') {
        feedback('先に「アプリ移動後も計測する」を押してください。');
        return;
      }
      await openMiniTimer();
    });
    miniButton.dataset.studyMini = '';
    miniButton.disabled = !supportsMiniTimer();
    body.append(miniButton);
    if (active.mode === 'external') {
      if (cycleId === active.id) {
        const detail = node('strong', cycleInfo(active).detail);
        detail.dataset.studyCycle = '';
        body.append(
          detail,
          button('通常の経過表示に戻す', () => {
            closeMiniTimer();
            enableCycle(false);
          }),
          node('small', '休憩も履歴に含まれます。集中累計は25分ごとの集中区間の合計です。'),
        );
      } else {
        body.append(
          button('ポモドーロ表示に切り替える（開始時刻から）', () => {
            closeMiniTimer();
            enableCycle();
          }),
        );
      }
    }
  } else {
    const picker = qualificationButtons();
    body.append(
      picker.caption,
      picker.group,
      picker.subjectField,
      picker.results,
      button(
        '学習を開始（アプリ移動後も継続）',
        () => start(picker.value(), 'external', picker.subject()),
        'primary',
      ),
      button('小窓で学習を開始', async () => {
        if (!supportsMiniTimer()) {
          feedback('小窓はこの環境では利用できません。通常の開始ボタンで継続計測できます。');
          return;
        }
        if (await start(picker.value(), 'external', picker.subject())) await openMiniTimer();
      }),
      button('ポモドーロで開始（集中25分・休憩5分）', async () => {
        if (!(await start(picker.value(), 'external', picker.subject()))) return;
        enableCycle();
        if (supportsMiniTimer()) await openMiniTimer();
      }),
      node('small', '集中と休憩を自動で繰り返します。履歴には休憩も含まれます。'),
      button('NEXUS内だけで計測（画面を離れると停止）', () =>
        start(picker.value(), 'nexus', picker.subject()),
      ),
      node('small', 'Goodnotes・ChatGPT・参考書などの学習も、停止・登録まで計測します。'),
    );
  }
  if (!supportsMiniTimer())
    body.append(
      node(
        'small',
        'この環境では小窓を利用できません。アプリ内ブラウザを避け、iPhone・iPadはSafari、PC・Androidは最新版のChromeで開いてください。',
      ),
    );
  if (timerConflicts.length)
    body.append(button('学習履歴の競合を確認', () => openPanel('history')));
  const metric = node('p', '', 'nx-roadmap-metric');
  refreshTime = () => {
    const totals = timeByDay(sessions);
    metric.textContent = '本日（JST）：' + hoursLabel(totals.get(jstDate(Date.now())) || 0);
  };
  refreshTime();
  if (ledger.groveLog && !validGrove(ledger.groveLog)) {
    body.append(
      node(
        'p',
        '森の保存形式を確認できません。学習履歴からJSONを書き出し、対応するバージョンで開いてください。',
      ),
    );
    return;
  }
  // Forest rewards and the local 04:00 journal stay on their original device.
  const confirmed = timeByDay(ledger.sessions.filter((s) => !s.review && s.end <= Date.now()));
  body.append(studyForest([...confirmed.values()].reduce((sum, ms) => sum + ms, 0)));
  if (ledger.sessions.some((s) => s.review))
    body.append(node('small', '終了時刻要確認の記録は、履歴で修正すると森に反映されます。'));
  body.append(button('ひびの森で遊ぶ・試遊', () => openPanel('grove'), 'primary'));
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
        : '保存した学習時間・履歴は同じアカウントの端末間で同期します。計測中のタイマーは開始した端末で停止してください。森と森の日記の同期状態は「森で遊ぶ」で確認できます。',
      'muted',
    ),
  );
}
function activityGarden() {
  const target = scope;
  const garden = node('details', '', 'nx-grove-card');
  garden.append(node('summary', '🌱 日々の庭 · 8種類の成長を見る'));
  const content = node('div');
  garden.append(content);
  let version = 0;
  garden.addEventListener('toggle', async () => {
    const ticket = ++version;
    if (!garden.open || !target || target !== scope || target !== hostScope()) return;
    content.replaceChildren(node('p', '記録を確認中…'));
    const birds = await window.groveBirdCount?.(target).catch(() => null);
    if (ticket !== version || !garden.isConnected || target !== scope || target !== hostScope())
      return;
    const now = Date.now();
    const today = jstDate(now);
    const passed = visibleResults().filter((row) => row.passed === true);
    let answers = null,
      cards = null,
      steps = null;
    try {
      steps = window.groveStepTotal?.(target);
    } catch {
      /* Keep unreadable totals distinct from zero. */
    }
    if (typeof sp32Keys === 'function' && typeof sp32Attempts === 'function') {
      answers = sp32Keys().reduce(
        (total, key) =>
          total +
          sp32Attempts(key).filter((a) => a.correct && !a.cancelled && a.date <= today).length,
        0,
      );
      cards = new Set(
        Object.values(sp32Read('cardReviews'))
          .filter(
            (a) =>
              a?.correct === true &&
              !a.cancelled &&
              typeof a.key === 'string' &&
              a.key &&
              sp32Date(a.date) &&
              a.date <= today,
          )
          .map((a) => a.key),
      ).size;
    }
    const days = timeByDay(ledger.sessions.filter((s) => !s.review && s.end <= now)).keys();
    const plants = activityPlants({
      minutes: Math.floor((ledger.grove?.ms ?? 0) / 60000),
      steps,
      passes: passed.length,
      answers,
      cards,
      days,
      birds,
      meals: ledger.grove?.ecosystem?.meals.length ?? 0,
    });
    content.replaceChildren(
      node(
        'p',
        '休んでも枯れません。記録の訂正は次に開くと反映されます。歩数と野鳥はこの端末の記録です。',
        'muted',
      ),
    );
    const grid = node('div');
    grid.style.cssText =
      'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:8px';
    for (const plant of plants) {
      const { icon, name, source, unit, value, level, next, stage } = plant;
      const tile = node('div', '', 'nx-grove-card');
      tile.append(node('strong', icon + ' ' + name));
      if (value == null) tile.append(node('p', source + ' · 読み込み不可'));
      else {
        tile.append(node('p', source + ' ' + value.toLocaleString('ja-JP') + unit));
        const bar = node('progress');
        bar.max = next ?? value;
        bar.value = value;
        bar.style.width = '100%';
        bar.setAttribute('aria-label', name + 'の成長');
        tile.append(
          bar,
          node(
            'small',
            ['🫘', '🌱', '🌿', '🌷', '🌸', icon, '✨'][level] +
              ' ' +
              stage +
              (next ? ' · あと' + (next - value).toLocaleString('ja-JP') + unit : ' · 最大'),
          ),
        );
      }
      grid.append(tile);
    }
    content.append(grid);
    if (passed.length) {
      content.append(node('h3', '合格記念樹'));
      for (const row of passed)
        content.append(node('p', '🌲 ' + row.year + '年 · ' + nameOf(row.id)));
    }
    const [study, walk, exam, , , , bird] = plants;
    const rare = [];
    if (study.level >= 5 && walk.level >= 5) rare.push('文武両道の花');
    if (bird.level >= 5 && walk.level >= 5) rare.push('風渡りの草');
    if (exam.level && study.value >= 6000) rare.push('世界樹');
    content.append(
      node('p', '✨ 希少植物 ' + rare.length + '/3 · ' + (rare.join('、') || '未発見')),
      node('small', '25時間＋5万歩 ／ 野鳥7種＋5万歩 ／ 資格合格＋100時間'),
    );
  });
  return garden;
}

function renderGrove() {
  heading.textContent = '🌳 ひびの森';
  if (!groveDemo && scope !== 'guest')
    body.append(
      Object.assign(node('small', groveStatusText()), { id: 'grove-sync-status' }),
      conflictPanel(),
    );
  if (!groveDemo && groveView === 'forest') body.append(activityGarden());
  const groveState = groveDemo ? demoGrove : ledger.grove?.ecosystem;
  const lastEvent = groveState?.events.find(
    (row) =>
      row.id === groveLastEvent || (groveLastEvent && row.id.startsWith(groveLastEvent + ':auto:')),
  );
  groveLastEvent = null;
  body.append(
    grovePanel({
      state: groveState,
      lastEvent,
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
        if (groveView === 'atlas') groveView = 'forest';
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
            groveLastEvent = id;
            feedback(
              action.type === 'auto-harvest'
                ? 'この部屋の自動採取が完了しました'
                : '試遊の操作が完了しました',
            );
            renderPanel();
          } catch (error) {
            feedback(error.message || '試遊の操作に失敗しました');
          }
        } else {
          const target = scope;
          void change(
            (saved) => {
              if (action.type === 'exercise') {
                logExercise(
                  saved,
                  target,
                  { id, at: now, kind: '筋トレ', amount: 1, unit: '件' },
                  now,
                  action.data.island,
                );
              } else {
                const game = claimGroveStudy(saved, target, crypto.randomUUID(), now);
                game.ecosystem = applyGroveAction(game.ecosystem, action, now, id);
                groveLastEvent = id;
              }
            },
            action.type === 'auto-harvest'
              ? 'この部屋の自動採取を保存しました'
              : '森の記録を保存しました',
          );
        }
      },
    }),
  );
  if (!groveDemo) {
    const links = node('nav', '', 'nx-forest-tools');
    links.setAttribute('aria-label', '森の記録');
    links.append(
      button('樹木図鑑', () => openPanel('collection')),
      button('運動ログ', () => openPanel('exercise')),
      button('森の日記', () => openPanel('journal')),
      button('完全バックアップ', () => openPanel('history')),
    );
    body.append(links);
  }
  if (!groveDemo && ledger.grove)
    body.append(
      node(
        'p',
        '確定学習の累計：' +
          timeLabel(ledger.grove.ms) +
          ' ｜ 育成本数 ' +
          ledger.grove.ecosystem.earnedTrees +
          '。森のデータは端末・アカウント別に保存されます。学習履歴の「森の完全バックアップ・復元」で在庫・収穫権も移行できます。従来の追加復元は履歴のみです。',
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
function renderTimerConflict(pair) {
  const { local, shared } = pair;
  const box = node('div', '', 'nx-roadmap-card');
  box.append(
    node('strong', '学習履歴の競合（集計には同期先を使用）'),
    node('small', '両方の候補をJSONに保存できます。採用後も変更前の内容を修正履歴に残します。'),
  );
  for (const [label, row] of [
    ['この端末', local],
    ['同期先', shared],
  ]) {
    box.append(
      node(
        'p',
        label +
          '　' +
          nameOf(row.qualification) +
          '　' +
          row.subject +
          '　' +
          dateTime(row.start) +
          ' ～ ' +
          dateTime(row.end),
      ),
      button(label + 'を採用', async () => {
        if (!confirm(label + 'の内容を採用して同期しますか？')) return;
        await change((saved) => {
          const index = saved.sessions.findIndex((item) => item.id === local.id);
          if (
            !timerConflicts.includes(pair) ||
            index < 0 ||
            JSON.stringify(timerRecord(saved.sessions[index])) !== JSON.stringify(local)
          )
            throw Error('候補が変わりました。学習履歴を開き直してください');
          saved.sessions[index] = resolveTimerConflict(
            pair,
            row === local ? 'local' : 'shared',
            qualifications().map((item) => item.id),
            Date.now(),
          );
        }, '修正内容を選択しました');
      }),
    );
  }
  return box;
}

function renderHistory() {
  heading.textContent = '学習時間・履歴';
  for (const pair of timerConflicts) body.append(renderTimerConflict(pair));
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
            if (timerConflicts.some((pair) => pair.local.id === id))
              throw Error('先に競合する記録を確認してください');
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
              {
                ...ledger,
                sessions,
                timerConflicts: timerConflicts.length ? timerConflicts : undefined,
                examResults: visibleResults(),
                removedExamIds: undefined,
              },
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
        let timerChoice;
        if (backup.timerConflicts?.length) {
          const choice = prompt(
            '学習履歴に競合があります。端末側を復元するには「1」、同期先を復元するには「2」と入力してください。',
          );
          if (choice !== '1' && choice !== '2') return feedback('復元を中止しました');
          timerChoice = choice === '1' ? 'local' : 'shared';
        }
        if (scope !== target || hostScope() !== target) return feedback('保存対象が変わりました');
        await change((saved) => {
          mergeBackup(
            saved,
            backup,
            qualifications().map((item) => item.id),
            Date.now(),
            { restoreBudget, timerChoice },
          );
          restoreGrove(saved, backup, target, Date.now());
        }, '追加復元しました');
      } catch (error) {
        feedback(error.message || 'バックアップを読めません');
      }
    }),
  );
  const fullGroveInput = input('file', '', { accept: 'application/json,.json' });
  const groveBackup = node('section', '', 'nx-grove-card');
  groveBackup.append(
    node('h3', '森の完全バックアップ・復元'),
    node(
      'p',
      '樹木・動物・在庫・収穫権などを同じ保存対象へ完全移行します。既存の異なる森は上書きしません。端末間の自動同期ではありません。',
    ),
    button('森を完全バックアップ（JSON）', async () => {
      const target = scope;
      try {
        if (!target || target !== hostScope() || waiting) throw Error('保存対象を確認してください');
        const saved = await storage.read(target);
        const file = await createGroveBackup(
          saved,
          target,
          Date.now(),
          qualifications().map((item) => item.id),
        );
        if (scope !== target || hostScope() !== target) throw Error('保存対象が変わりました');
        downloadGrove(file, 'nexus-grove-complete-backup.json');
        feedback('森のバックアップを書き出しました。安全な場所に保管してください。');
      } catch (error) {
        feedback(error.message || '森のバックアップができません');
      }
    }),
    field('森の完全バックアップJSON', fullGroveInput),
    button('森を完全復元', async () => {
      const file = fullGroveInput.files?.[0];
      if (!file || file.size > GROVE_BACKUP_LIMIT)
        return feedback('50MB以内の森の完全バックアップJSONを選択してください');
      const target = scope;
      try {
        if (!target || target !== hostScope() || waiting) throw Error('保存対象を確認してください');
        const ids = qualifications().map((item) => item.id);
        const data = await verifyGroveBackup(
          JSON.parse(await file.text()),
          target,
          Date.now(),
          ids,
        );
        if (scope !== target || hostScope() !== target) throw Error('保存対象が変わりました');
        if (
          !window.confirm(
            '同じ保存対象へ森を完全復元します。既存の異なる森は上書きしません。他の端末に新しい森がある場合は復元せず、先に最新のバックアップを作ってください。',
          )
        )
          return;
        await change(
          (saved) => restoreVerifiedGroveBackup(saved, data, target, Date.now(), ids),
          '森の完全復元を確認しました',
        );
      } catch (error) {
        feedback(error.message || '森のバックアップを読めません');
      }
    }),
  );
  body.append(groveBackup);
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
  const moduleLink = button(
    'モジュール選択',
    () => {
      dialog.close();
      document.getElementById('studyModes')?.scrollIntoView({ block: 'start' });
    },
    'nx-roadmap-toc-module nx-roadmap-toc-link',
  );
  const links = node('div', '', 'nx-roadmap-toc-grid');
  links.setAttribute('role', 'group');
  links.setAttribute('aria-label', 'ページ内の移動先');
  for (const section of document.querySelectorAll('main section[id], main .card[id]')) {
    if (!section.getClientRects().length) continue;
    const title = section.querySelector('h2,summary');
    if (title?.textContent.trim())
      links.append(
        button(
          title.textContent.trim().slice(0, 70),
          () => {
            dialog.close();
            section.scrollIntoView({ block: 'start' });
          },
          'nx-roadmap-toc-link',
        ),
      );
  }
  body.append(moduleLink);
  if (links.children.length) body.append(node('h3', 'ページ内の目次'), links);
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
  ['タイマー ◷', () => (ledger.active ? stop() : start(currentQualification(), 'external'))],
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
    const next = await updateLedger(target, (saved) => {
      if (saved.active?.id !== active.id || saved.active.owner !== owner) return;
      const now = Date.now();
      if (saved.active.mode === 'nexus') {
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
window.addEventListener('pagehide', () => {
  closeMiniTimer();
  void onHidden();
});
window.addEventListener('nexus-discovery-context', () => {
  if (hostScope() !== scope) void syncContext();
  else queueMicrotask(syncResults);
});
setInterval(renderTick, 1000);
setInterval(async () => {
  const target = scope;
  if (!target || document.hidden || waiting || target !== hostScope()) return;
  try {
    const next = await updateLedger(target, (saved) => {
      recoverSession(saved, Date.now());
      if (saved.active?.owner === owner) checkpoint(saved, saved.active.id, owner, Date.now());
    });
    if (scope === target && hostScope() === target) updateState(next);
  } catch (error) {
    feedback('自動保存に失敗しました。履歴を確認してください。');
  }
}, CHECKPOINT_MS);
void syncContext();

function brushes(ctx) {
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
  return { oval, polygon };
}
function drawTree(ctx, index, size) {
  const { oval, polygon } = brushes(ctx);
  const kind = index % 5;
  ctx.save();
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
  const fruit = 'hsl(' + ((index * 137) % 360) + ' 90% 73%)';
  for (let i = 0; i < 2 + (index % 4); i++)
    oval(-10 + i * 5, -20 - ((i * 7 + index) % 11), 2, 2, fruit);
  ctx.restore();
}
