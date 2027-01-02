import { setupAwards } from './achievements.mjs';
// Original pixel sprites for NEXUS's optional, account-scoped bird sightings (#842).
import {
  SPECIES,
  chooseSpecies,
  drawBird,
  specialMotion,
  BIRD_GUIDE,
  BIRD_MEDALS,
  birdMedalWeeks,
  birdWeeklyAward,
} from './hidden-bird-art.mjs?v=4';
const START_CHANCE = 0.2;
const OPEN_CHANCE = 0.04;
const SIZE = 44;
const DB_NAME = 'nexus-hidden-birds-v1';
const SESSION_KEY = 'nexus.hiddenBirds.session.v1';
const OFF_KEY = 'nexus.hiddenBirds.off.v1';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function currentScope() {
  return window.portalDiscoveryContext?.()?.scope || null;
}

function savedDraw(scope, slot, chance) {
  // Reloads and reopening the same dropdown are not new encounters.
  try {
    const key = SESSION_KEY + ':' + scope + ':' + slot;
    const existing = sessionStorage.getItem(key);
    if (existing !== null) return JSON.parse(existing);
    const encounter =
      Math.random() < chance
        ? { id: crypto.randomUUID(), species: chooseSpecies(Math.random()) }
        : null;
    sessionStorage.setItem(key, JSON.stringify(encounter));
    return encounter;
  } catch {
    return null;
  }
}

let database;
function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore('sightings', { keyPath: ['scope', 'id'] });
        store.createIndex('scope', 'scope');
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    }).catch((error) => {
      database = null;
      throw error;
    });
  }
  return database;
}

async function sightings(scope) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db
      .transaction('sightings')
      .objectStore('sightings')
      .index('scope')
      .getAll(scope);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function record(scope, encounter) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    // A unique primary key and readwrite transaction also prevent repeat clicks from other tabs.
    const tx = db.transaction('sightings', 'readwrite');
    const store = tx.objectStore('sightings');
    const request = store.get([scope, encounter.id]);
    let added = 0;
    request.onsuccess = () => {
      if (request.result || currentScope() !== scope) return;
      store.add({ ...encounter, scope, foundAt: Date.now() });
      const total = store.index('scope').count(scope);
      total.onsuccess = () => {
        added = total.result;
      };
    };
    tx.oncomplete = () => resolve(added);
    tx.onabort = () => reject(tx.error);
  });
}

// First commit to the original per-scope IndexedDB, then publish through the existing cloud
// account envelope. Failed/offline attempts never remove local events; the next context
// notification, local discovery, or journal opening retries without an extra network endpoint.
const syncQueue = new Map();
function synchronizeSightings(scope) {
  if (!scope || scope === 'guest' || typeof window.portalBirdHistory !== 'function')
    return Promise.resolve(false);
  const previous = syncQueue.get(scope) || Promise.resolve();
  const next = previous
    .catch(() => false)
    .then(async () => {
      try {
        const local = await sightings(scope);
        if (currentScope() !== scope) return false;
        const remote = window.portalBirdHistory(scope, local);
        if (!Array.isArray(remote) || currentScope() !== scope) return false;
        const byId = new Map(local.map((row) => [row.id, row]));
        const missing = remote.filter(
          (row) => !byId.has(row.id) || row.foundAt < byId.get(row.id).foundAt,
        );
        if (missing.length) {
          const db = await openDatabase();
          if (currentScope() !== scope) return false;
          await new Promise((resolve, reject) => {
            const tx = db.transaction('sightings', 'readwrite');
            const store = tx.objectStore('sightings');
            for (const row of missing) {
              const request = store.get([scope, row.id]);
              request.onsuccess = () => {
                if (currentScope() !== scope) return tx.abort();
                const existing = request.result;
                if (existing && existing.species !== row.species) return tx.abort();
                if (!existing || row.foundAt < existing.foundAt)
                  store.put({ id: row.id, species: row.species, foundAt: row.foundAt, scope });
              };
            }
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
          });
        }
        return currentScope() === scope;
      } catch {
        return false;
      }
    });
  syncQueue.set(scope, next);
  next.finally(() => {
    if (syncQueue.get(scope) === next) syncQueue.delete(scope);
  });
  return next;
}

function disabled() {
  try {
    return localStorage.getItem(OFF_KEY) === '1';
  } catch {
    return true;
  }
}

const bonusKey = 'nexus.hiddenBirds.bonus';
function bonusEnabled() {
  return localStorage.getItem(bonusKey) === '1';
}

function dailyChart(rows) {
  const day = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  const counts = new Map();
  for (const row of rows) {
    const key = day.format(row.foundAt);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const now = Date.now();
  const days = Array.from({ length: 7 }, (_, i) => day.format(now - (6 - i) * 86400000));
  const peak = Math.max(1, ...days.map((key) => counts.get(key) || 0));
  const chart = element('section', '', 'nx-bird-week');
  chart.append(
    element('strong', '今日 ' + (counts.get(days[6]) || 0) + '羽 · 直近7日間（日本時間）'),
  );
  for (const key of days) {
    const count = counts.get(key) || 0;
    const column = element('div');
    const bar = element('span');
    bar.style.height = (54 * count) / peak + 'px';
    column.append(element('b', String(count)), bar, element('small', key.slice(5)));
    chart.append(column);
  }
  return chart;
}

function rewards(count) {
  return [
    [1, '記念の羽根'],
    [5, '野鳥の観察者'],
    [20, '銀の羽根'],
    [50, '森の小さな友達'],
  ].filter(([threshold]) => count >= threshold);
}

function rewardFeather(celebrate) {
  const canvas = element('canvas', '', 'nx-bird-feather');
  canvas.width = canvas.height = 16;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const palette = ['#49657c', '#9abbd2', '#e6f6ff', '#ffd36a'];
  [
    '          0000',
    '        002220',
    '       0222210',
    '      02220110',
    '     022201110',
    '     01201110',
    '    02201100',
    '    020110',
    '    001110',
    '    01100',
    '   0000',
    '  0',
    ' 0',
  ].forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === ' ') return;
      ctx.fillStyle = palette[pixel];
      ctx.fillRect(x, y + 1, 1, 1);
    });
  });
  if (celebrate) {
    ctx.fillStyle = palette[3];
    for (const [x, y] of [
      [3, 3],
      [12, 12],
    ]) {
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }
  }
  return canvas;
}

function externalLink(url, label) {
  const link = element('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function expandable(label, content, onClose) {
  const button = element('button', label, 'nx-bird-guide-toggle');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  content.hidden = true;
  button.addEventListener('click', () => {
    content.hidden = !content.hidden;
    if (content.hidden) onClose?.();
    button.setAttribute('aria-expanded', String(!content.hidden));
  });
  return button;
}

function renderBirdGuide(id) {
  const info = BIRD_GUIDE[id];
  const detail = element('section', '', 'nx-bird-guide-detail');
  detail.append(
    element('h3', SPECIES[id].name),
    element('p', info.scientific + ' · ' + info.habitat),
    element('h4', 'NEXUSに採用した理由'),
    element('p', info.reason),
    element('h4', '実物の見どころ'),
    element('p', info.behavior),
    element('p', 'ゲーム内の出現レア度は自然界での希少性とは異なります。'),
    externalLink(info.source, '生態の出典：' + info.sourceName),
  );
  if (info.extraSource) detail.append(externalLink(info.extraSource, '行動の参考：上野動物園'));
  detail.append(element('p', '生態の出典確認：2027-01-01'));
  detail.append(element('h4', '実写モーション'));
  if (!info.footage) {
    detail.append(element('p', 'GIF準備中。種・亜種と再配布条件を確認できた映像のみ掲載します。'));
    return { detail };
  }
  const footage = info.footage;
  const play = element('button', '実写GIFを見る', 'nx-bird-guide-toggle');
  play.type = 'button';
  play.setAttribute('aria-pressed', 'false');
  const screen = element('div', '', 'nx-bird-gif-screen');
  const status = element('p');
  status.setAttribute('role', 'status');
  let activeImage = null;
  function stopGif() {
    activeImage?.remove();
    activeImage = null;
    play.textContent = '実写GIFを見る';
    play.setAttribute('aria-pressed', 'false');
    status.textContent = '';
  }
  play.addEventListener('click', () => {
    if (activeImage) return stopGif();
    const img = element('img', '', 'nx-bird-gif');
    activeImage = img;
    img.alt = SPECIES[id].name + '：' + footage.caption;
    img.width = footage.width;
    img.height = footage.height;
    img.decoding = 'async';
    img.addEventListener('load', () => {
      if (activeImage === img) status.textContent = '';
    });
    img.addEventListener('error', () => {
      if (activeImage !== img) return;
      stopGif();
      status.textContent = '実写GIFを読み込めません。通信状態を確認して再生してください。';
    });
    status.textContent = '読み込み中…';
    screen.append(img);
    img.src = new URL('../../assets/bird-footage/' + footage.file, import.meta.url).href;
    play.textContent = '停止';
    play.setAttribute('aria-pressed', 'true');
  });
  detail.append(
    element('p', footage.caption + '（実写映像の短縮・縮小GIF）'),
    play,
    screen,
    status,
    externalLink(footage.source, '元映像を見る（外部）'),
    element('p', '撮影者：' + footage.author),
    externalLink(footage.licenseUrl, footage.license),
  );
  return { detail, stopGif };
}

// The medal illustrations are independent of the original encounter sprites.
function medalEmblem(id, medal, earned) {
  const emblem = element(
    'span',
    '',
    'nx-bird-medal ' + (earned ? 'nx-medal-' + medal.style : 'nx-medal-locked'),
  );
  emblem.dataset.tier = medal.style;
  if (earned) {
    const relief = element('span', '', 'nx-bird-relief nx-bird-relief-' + id);
    relief.setAttribute('aria-hidden', 'true');
    emblem.append(relief);
  }
  return emblem;
}

function renderMedalCollection(rows) {
  const weeks = birdMedalWeeks(rows);
  const known = new Set(rows.map((row) => row.species));
  const panel = element('section', '', 'nx-bird-medals');
  const selector = element('select', '', 'nx-bird-medal-week');
  selector.setAttribute('aria-label', '勲章の対象週');
  const format = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  for (const week of weeks) {
    const label =
      (week.current ? '今週 · ' : '') +
      format.format(week.start) +
      '〜' +
      format.format(week.end) +
      '（4時切替）';
    const option = element('option', label);
    option.value = String(week.start);
    selector.append(option);
  }
  const content = element('div', '', 'nx-bird-medal-content');
  panel.append(
    element('h3', '週間野鳥勲章'),
    element('p', '毎週月曜日 04:00（日本時間）から翌月曜日 03:59まで。過去の勲章は保持されます。'),
    selector,
    content,
  );
  function renderWeek() {
    const result = weeks.find((week) => String(week.start) === selector.value) || weeks[0];
    const count = Object.values(result.counts).reduce((sum, value) => sum + value, 0);
    content.replaceChildren(
      element('p', 'この週の観察 ' + count + '回'),
      element('p', result.allDiscovered ? '全7種観察記念章 獲得！' : '全7種観察記念章 未獲得'),
    );
    for (const [id, count] of Object.entries(result.counts)) {
      const row = element('article', '', 'nx-bird-medal-row');
      row.append(
        element('h4', known.has(id) ? SPECIES[id].name + ' · ' + count + '回' : '？？？ 未発見'),
      );
      const medals = element('div', '', 'nx-bird-medal-grid');
      const preview = element('div', '', 'nx-bird-medal-preview');
      preview.hidden = true;
      let selected = null;
      for (const medal of BIRD_MEDALS) {
        const earned = count >= medal.threshold;
        const figure = element('figure', '', 'nx-bird-medal-cell');
        const slot = element(earned ? 'button' : 'div', '', 'nx-bird-medal-slot');
        slot.append(medalEmblem(id, medal, earned));
        if (earned) {
          slot.type = 'button';
          slot.setAttribute('aria-expanded', 'false');
          slot.setAttribute('aria-label', SPECIES[id].name + ' ' + medal.name + 'を拡大');
          slot.addEventListener('click', () => {
            const toggleOff = selected === slot;
            selected?.setAttribute('aria-expanded', 'false');
            selected = toggleOff ? null : slot;
            preview.hidden = toggleOff;
            preview.replaceChildren();
            if (!toggleOff) {
              slot.setAttribute('aria-expanded', 'true');
              preview.append(
                medalEmblem(id, medal, true),
                element('strong', SPECIES[id].name + ' · ' + medal.name),
                element('span', '週間 ' + medal.threshold + '回観察'),
              );
            }
          });
        }
        const caption = element('figcaption');
        caption.append(element('span', medal.name), element('span', medal.threshold + '回'));
        figure.append(slot, caption);
        figure.setAttribute('aria-label', medal.name + ' ' + (earned ? '獲得済み' : '未獲得'));
        medals.append(figure);
      }
      const next = result.species[id].next;
      row.append(
        medals,
        preview,
        element(
          'p',
          next ? '次の勲章まであと ' + (next.threshold - count) + '回' : '全勲章獲得済み',
        ),
      );
      content.append(row);
    }
  }
  selector.addEventListener('change', renderWeek);
  renderWeek();
  return panel;
}

const openAwards = setupAwards(element, sightings, SPECIES);
function openLifeCounter() {
  const counter = document.getElementById('lifeCounter');
  if (!counter) {
    window.alert('人生の時間地図を読み込んでいます。少し待ってからもう一度お試しください。');
    return;
  }
  counter.tabIndex = -1;
  counter.focus({ preventScroll: true });
  counter.scrollIntoView({ block: 'start' });
}

const dailyButtons = element('div', '', 'nx-home-daily-buttons');
dailyButtons.setAttribute('role', 'group');
dailyButtons.setAttribute('aria-label', '日々の記録');
for (const [icon, label, action, existing] of [
  ['🐦', '野鳥観察記録', openBirdJournal],
  [null, '日々の発見', null, document.getElementById('nx-discovery-open')],
  ['🌳', 'ひびの森', () => window.dispatchEvent(new Event('nexus-open-grove'))],
  ['⏳', '人生の時間地図', openLifeCounter],
  ['🏅', '勲章・実績', openAwards],
  ['📖', '日々の綴り', openLibraryRoom],
]) {
  if (existing) {
    existing.className = 'primary';
    existing.setAttribute('aria-label', label);
    dailyButtons.append(existing);
    continue;
  }
  const item = element('button', label);
  item.type = 'button';
  const symbol = element('span', icon);
  symbol.setAttribute('aria-hidden', 'true');
  item.prepend(symbol);
  if (action) {
    item.className = action === openBirdJournal ? 'primary nx-home-bird-journal' : 'primary';
    if (action !== openLifeCounter) item.setAttribute('aria-haspopup', 'dialog');
    item.addEventListener('click', action);
  } else {
    item.disabled = true;
    item.title = '準備中';
  }
  dailyButtons.append(item);
}
document.getElementById('homePane')?.prepend(dailyButtons);

async function openBirdJournal() {
  const scope = currentScope();
  if (!scope) return;
  const dialog = element('dialog', '', 'nx-bird-journal');
  dialog.setAttribute('aria-label', '野鳥観察記録');
  const heading = element('h2', '野鳥観察記録');
  const status = element('p', '読み込み中…');
  const list = element('div');
  const option = element('label', '');
  const checkbox = element('input');
  checkbox.type = 'checkbox';
  checkbox.checked = !disabled();
  option.append(checkbox, ' 隠れた野鳥の演出を表示する');
  checkbox.addEventListener('change', () => {
    try {
      localStorage.setItem(OFF_KEY, checkbox.checked ? '0' : '1');
      if (!checkbox.checked) clearBirds();
      else activate();
    } catch {
      checkbox.checked = false;
    }
  });
  const bonus = element('button');
  bonus.type = 'button';
  const updateBonus = () => {
    const enabled = bonusEnabled();
    bonus.setAttribute('aria-pressed', String(enabled));
    bonus.textContent = '★ ごほうびモード ' + (enabled ? 'ON' : 'OFF');
  };
  updateBonus();
  bonus.addEventListener('click', () => {
    localStorage.setItem(bonusKey, bonusEnabled() ? '0' : '1');
    updateBonus();
  });
  const close = element('button', '閉じる');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  dialog.append(
    heading,
    status,
    option,
    bonus,
    element(
      'p',
      '野鳥さがし · HOMEのほか、毎日2つのツールに1羽ずつ。見出しのそばを探そう！ ごほうびONで星を獲得。累計5羽ごとに星が3倍！',
    ),
    list,
    close,
  );
  dialog.addEventListener('close', activate);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
  try {
    await synchronizeSightings(scope);
    const rows = await sightings(scope);
    if (!dialog.open || currentScope() !== scope) return dialog.close();
    status.textContent =
      '累計 ' +
      rows.length +
      (scope === 'guest' ? '回（この端末の観察記録）' : '回（アカウント同期対象・端末に保存）');
    const targets = modes && !disabled() ? dailyHunt(scope) : [];
    if (targets.length) {
      const found = targets.filter((target) => rows.some((row) => row.id === target.id)).length;
      list.append(
        element(
          'strong',
          found === 2 ? '今日の野鳥さがし達成！ 2 / 2羽' : '今日の野鳥さがし · ' + found + ' / 2羽',
        ),
      );
    }
    list.append(dailyChart(rows));
    const medals = renderMedalCollection(rows);
    list.append(expandable('勲章コレクション', medals), medals);
    const score = element(
      'p',
      'これまでの観察を星に換算 · ★ ' + (rows.length + 2 * Math.floor(rows.length / 5)),
    );
    score.hidden = !bonusEnabled();
    bonus.addEventListener('click', () => {
      score.hidden = !bonusEnabled();
    });
    list.append(score);
    list.append(
      element(
        'p',
        '発見種 ' +
          Object.keys(SPECIES).filter((id) => rows.some((row) => row.species === id)).length +
          '/' +
          Object.keys(SPECIES).length +
          ' · レアモーション ' +
          rows.filter((row) => specialMotion(row.id)).length +
          '回（ゲーム内）',
      ),
    );
    const date = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    for (const [id, species] of Object.entries(SPECIES)) {
      const found = rows.filter((row) => row.species === id).sort((a, b) => a.foundAt - b.foundAt);
      const item = element('article', '', 'nx-bird-journal-row');
      const canvas = element('canvas');
      canvas.width = 32;
      canvas.height = 28;
      drawBird(canvas, id);
      if (!found.length) canvas.classList.add('nx-bird-undiscovered');
      item.append(
        canvas,
        element(
          'div',
          found.length
            ? species.name +
                ' · ' +
                species.rarity +
                ' · ' +
                species.motion +
                ' · ' +
                found.length +
                '回\n初発見：' +
                date.format(found[0].foundAt) +
                '\n最終発見：' +
                date.format(found.at(-1).foundAt)
            : '？？？ 未発見 · ' + species.rarity,
        ),
      );
      if (found.length) {
        const { detail, stopGif } = renderBirdGuide(id);
        const toggle = expandable(species.name + 'の詳しい解説', detail, stopGif);
        item.append(toggle);
        list.append(item, detail);
      } else {
        list.append(item);
      }
    }
    const earned = rewards(rows.length);
    if (earned.some(([threshold]) => threshold === 20))
      list.append(rewardFeather(rows.length >= 50));
    list.append(element('p', '獲得報酬：' + (earned.map(([, name]) => name).join('、') || 'なし')));
  } catch {
    status.textContent = '観察記録を読み込めませんでした。';
  }
}

const startAnchors = [
  () => document.querySelector('header.nexus-command-center'),
  () => document.querySelector('.nx-weather-reading'),
  () => document.querySelector('#cloudPanel .cloud-top'),
  () => document.getElementById('homeReview'),
  () => document.getElementById('homeWorldChanges'),
  () => document.getElementById('worldIntelligenceHome'),
];
const flock = new Map();
const pending = new Set();
let seenScope;
let redrawPending = false;
let scopeGeneration = 0;

function removeBird(bird) {
  bird.layoutObserver.disconnect();
  bird.button.remove();
  bird.toast?.remove();
  clearInterval(bird.animation);
  flock.delete(bird.slot);
}

function clearBirds() {
  scopeGeneration++;
  for (const bird of flock.values()) removeBird(bird);
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function findFreeSpot(anchor, bird) {
  if (!anchor?.isConnected || !anchor.getClientRects().length) return null;
  const bounds = anchor.getBoundingClientRect();
  if (bounds.bottom < 0 || bounds.top >= innerHeight) return null;
  // Only the top row, never the hero/navigation or a question's body.
  const heading = anchor.matches('.titlebar, .answer-head, h2');
  const margin = heading ? Math.max(0, (SIZE - bounds.height) / 2) : 0;
  const bottom = Math.min(
    bounds.bottom + margin,
    bounds.top + (anchor.matches('#homeReview, details') ? 100 : 52),
  );
  const summary = anchor.matches('details') ? anchor.querySelector(':scope > summary') : null;
  const start = summary
    ? summary.getBoundingClientRect().bottom + 4
    : bounds.top + (heading ? -margin : anchor.matches('.theme-picker-head') ? 0 : 3);
  const top = Math.max(start, 0);
  const left = Math.max(bounds.left + 6, 0);
  const right = Math.min(bounds.right - 6, innerWidth);
  if (bottom - top < SIZE || right - left < SIZE) return null;
  const occupied = [];
  for (const { button } of flock.values()) {
    if (button !== bird && !button.hidden) occupied.push(button.getBoundingClientRect());
  }
  for (const item of anchor.querySelectorAll(
    'button, input, select, a, textarea, img, svg, canvas, summary',
  )) {
    if (
      item === bird ||
      bird?.contains(item) ||
      (item.matches('summary') && anchor.matches('details'))
    )
      continue;
    if (item.getClientRects().length) occupied.push(item.getBoundingClientRect());
  }
  const walk = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const text = walk.currentNode;
    if (
      !text.textContent.trim() ||
      bird?.contains(text) ||
      text.parentElement.closest('script, style, [hidden]')
    )
      continue;
    range.selectNodeContents(text);
    occupied.push(...range.getClientRects());
  }
  const y = top + (bottom - top - SIZE) / 2;
  const preferred = anchor.matches('header, .cloud-top') ? (left + right - SIZE) / 2 : right - SIZE;
  for (let offset = 0; offset <= right - left; offset += 12) {
    for (const x of offset ? [preferred - offset, preferred + offset] : [preferred]) {
      if (x < left || x + SIZE > right || y + SIZE > innerHeight) continue;
      const candidate = { left: x - 3, top: y - 2, right: x + SIZE + 3, bottom: y + SIZE + 2 };
      if (occupied.some((box) => overlaps(candidate, box))) continue;
      // A visually empty rectangle can still be covered by a sticky header or another panel.
      // Accept only an unobstructed anchor (or the bird already occupying this spot).
      const hit = document.elementFromPoint(x + SIZE / 2, y + SIZE / 2);
      if (
        margin &&
        [y + 1, y + SIZE - 1].some((edge) =>
          [x + 1, x + SIZE / 2, x + SIZE - 1].some((px) => {
            const node = document.elementFromPoint(px, edge);
            return (
              node !== bird &&
              !bird?.contains(node) &&
              node !== anchor.parentElement &&
              !anchor.contains(node)
            );
          }),
        )
      )
        continue;
      if (hit && (anchor.contains(hit) || hit === bird || bird?.contains(hit))) return { x, y };
    }
  }
  return null;
}

const modes = document.getElementById('studyModes');
function selectedTool() {
  return modes?.querySelector('[data-module][aria-pressed="true"]')?.dataset.module;
}

// Keep the two hiding places and encounter IDs stable across reloads and tabs.
function dailyHunt(scope) {
  const day = Math.floor((Date.now() + 9 * 3600000) / 86400000);
  const key = 'nexus.hiddenBirds.hunt:' + scope;
  const tools = Array.from(
    modes.querySelectorAll('[data-module]:not([data-module="home"])'),
    (node) => node.dataset.module,
  );
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.day === day && saved.birds?.length === 2) return saved.birds;
    if (tools.length < 2) return [];
    const birds = Array.from({ length: 2 }, () => ({
      tool: tools.splice(Math.floor(Math.random() * tools.length), 1)[0],
      id: crypto.randomUUID(),
      species: chooseSpecies(Math.random()),
    }));
    localStorage.setItem(key, JSON.stringify({ day, birds }));
    return birds;
  } catch {
    return [];
  }
}

function toolAnchors() {
  const heads = Array.from(
    document.querySelectorAll('main .titlebar, main .answer-head, main .card > h2:first-child'),
  ).filter((node) => node.getClientRects().length && !node.closest('dialog, [inert], [hidden]'));
  return heads.length ? heads : [document.querySelector('header.nexus-command-center')];
}

function place(active) {
  const { button } = active;
  const scope = currentScope();
  if (!scope || scope !== active.scope || disabled()) return removeBird(active);
  const dialog = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
  const homeVisible = document.body.classList.contains('home-mode');
  const canShow =
    (active.tool ? active.tool === selectedTool() : homeVisible) &&
    (!dialog || dialog.contains(active.anchor)) &&
    !document.hidden &&
    document.getElementById('storageStartup')?.hidden;
  let position = canShow ? findFreeSpot(active.anchor, button) : null;
  let canRelocate = true;
  // Once found, a perch scrolls away with its heading instead of following the player.
  if (active.tool && active.perched && active.anchor.getClientRects().length) {
    const bounds = active.anchor.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight) canRelocate = false;
  }
  if (canShow && canRelocate && !position && (active.start || active.tool)) {
    const alternatives = active.tool ? toolAnchors() : startAnchors.map((get) => get());
    for (const anchor of alternatives) {
      position = findFreeSpot(anchor, button);
      if (!position) continue;
      active.anchor = anchor;
      active.layoutObserver.observe(anchor);
      break;
    }
  }
  button.hidden = !position;
  if (position) {
    active.perched = true;
    button.style.left = position.x + 'px';
    button.style.top = position.y + 'px';
    // The fixed layer itself must be the element receiving the tap; never cover other UI.
    const hit = document.elementFromPoint(position.x + SIZE / 2, position.y + SIZE / 2);
    if (hit !== button && !button.contains(hit)) {
      button.hidden = true;
      clearInterval(active.animation);
      active.animation = undefined;
      return;
    }
    if (active.frame && !active.finished && active.animation === undefined) {
      active.frame();
      active.animation = setInterval(active.frame, 150);
    }
  } else {
    clearInterval(active.animation);
    active.animation = undefined;
  }
}

function schedulePlace() {
  if (redrawPending || !flock.size) return;
  redrawPending = true;
  requestAnimationFrame(() => {
    redrawPending = false;
    for (const bird of flock.values()) place(bird);
  });
}

async function encounterAt(slot, anchors, chance, hunt) {
  const scope = currentScope();
  const token = scopeGeneration + ':' + slot;
  if (
    flock.has(slot) ||
    pending.has(token) ||
    !scope ||
    disabled() ||
    (!hunt && !document.body.classList.contains('home-mode'))
  )
    return;
  const draw = hunt ? { id: hunt.id, species: hunt.species } : savedDraw(scope, slot, chance);
  if (!draw || !Object.hasOwn(SPECIES, draw.species) || !/^[A-Za-z0-9_-]{1,100}$/.test(draw.id))
    return;
  pending.add(token);
  const generation = scopeGeneration;
  try {
    if ((await sightings(scope)).some((row) => row.id === draw.id)) return;
    if (
      currentScope() !== scope ||
      generation !== scopeGeneration ||
      disabled() ||
      (hunt && selectedTool() !== hunt.tool)
    )
      return;
    const viable = anchors.filter((anchor) => findFreeSpot(anchor));
    const startSlot = slot === 'start';
    if (!viable.length && !startSlot && !hunt) return;
    if (slot === 'appearance' && !themePicker?.open) return;
    const index =
      hunt && viable.length
        ? draw.id.charCodeAt(0) % viable.length
        : Math.floor(Math.random() * viable.length);
    const anchor = viable[index] || anchors.find(Boolean);
    if (!anchor || (anchor.matches('details') && !anchor.open)) return;
    const button = element('button', '', 'nx-hidden-bird');
    button.type = 'button';
    button.setAttribute('aria-label', SPECIES[draw.species].name + 'を観察する');
    const canvas = element('canvas');
    canvas.width = 32;
    canvas.height = 28;
    canvas.setAttribute('aria-hidden', 'true');
    button.append(canvas);
    (anchor.closest('dialog') || document.body).append(button);
    const layoutObserver = new ResizeObserver(schedulePlace);
    const active = {
      tool: hunt?.tool,
      scope,
      anchor,
      button,
      slot,
      start: startSlot,
      layoutObserver,
    };
    flock.set(slot, active);
    for (const target of [
      anchor,
      document.querySelector('header.nexus-command-center'),
      document.getElementById('homePane'),
    ]) {
      if (target) layoutObserver.observe(target);
    }
    place(active);
    const start = performance.now();
    let last = -1;
    const special = specialMotion(draw.id);
    function frame() {
      if (flock.get(slot) !== active || !button.isConnected || document.hidden || button.hidden)
        return;
      const tick = Math.floor((performance.now() - start) / (special ? 110 : 150));
      const index = tick % (special ? 24 : 16);
      canvas.style.transform =
        !reduceMotion.matches && Math.floor(tick / 16) % 2 ? 'scaleX(-1)' : '';
      const phase = reduceMotion.matches || index >= (special ? 16 : 8) ? 0 : index % 8;
      if (phase !== last) {
        drawBird(canvas, draw.species, phase);
        last = phase;
      }
    }
    drawBird(canvas, draw.species);
    active.frame = frame;
    place(active);
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        const added = await record(scope, draw);
        if (added) {
          window.dispatchEvent(new Event('nexus-award-check'));
          void synchronizeSightings(scope);
        }
        if (flock.get(slot) !== active || currentScope() !== scope) return;
        if (!added) return removeBird(active);
        clearInterval(active.animation);
        active.animation = undefined;
        active.finished = true;
        // Weekly notifications reuse existing sightings, without affecting the committed reward.
        let weeklyAward = null;
        try {
          weeklyAward = birdWeeklyAward(await sightings(scope), draw.id);
        } catch {
          // The observation and existing rewards are already committed.
        }
        if (flock.get(slot) !== active || currentScope() !== scope) return;
        const award = rewards(added).find(([threshold]) => threshold === added);
        const stars = bonusEnabled() ? (added % 5 === 0 ? 3 : 1) : 0;
        const message = element('span', stars ? '★'.repeat(stars) : '+1', 'nx-bird-plus');
        button.append(message);
        button.setAttribute('aria-label', '+1 ' + (award?.[1] || SPECIES[draw.species].name));
        const live = element(
          'div',
          SPECIES[draw.species].name +
            ' +1 · 累計 ' +
            added +
            '回' +
            (stars ? ' · ★ +' + stars : '') +
            (special ? ' · レアモーション発見！' : '') +
            (award ? ' · ' + award[1] + ' 獲得！' : '') +
            (weeklyAward ? ' · 週間' + weeklyAward.name + ' 獲得！' : ''),
          'nx-bird-toast',
        );
        if (award?.[0] === 20 || award?.[0] === 50) live.prepend(rewardFeather(award[0] === 50));
        if (award?.[0] === 50) live.classList.add('nx-bird-celebrate');
        live.setAttribute('role', 'status');
        active.toast = live;
        const parent = button.closest('dialog') || document.body;
        let stack = parent.querySelector(':scope > .nx-bird-stack');
        if (!stack) {
          stack = element('div', '', 'nx-bird-stack');
          parent.append(stack);
        }
        stack.append(live);
        setTimeout(() => {
          live.remove();
          if (flock.get(slot) === active) removeBird(active);
        }, 1600);
      } catch {
        button.disabled = false;
      }
    });
  } catch {
    // Storage is unavailable: quietly leave the established HOME UI alone.
  } finally {
    pending.delete(token);
  }
}

function activate() {
  const scope = currentScope();
  if (scope !== seenScope) {
    seenScope = scope;
    clearBirds();
  }
  if (!scope || !document.getElementById('storageStartup')?.hidden) return;
  const anchors = startAnchors.map((get) => get());
  encounterAt('start', anchors, START_CHANCE);
  const tool = selectedTool();
  if (tool && tool !== 'home' && !disabled()) {
    const hunt = dailyHunt(scope).find((bird) => bird.tool === tool);
    for (const bird of flock.values()) {
      if (bird.tool && bird.slot !== hunt?.id) removeBird(bird);
    }
    if (hunt) encounterAt(hunt.id, toolAnchors(), 1, hunt);
  }
  schedulePlace();
}

window.addEventListener('nexus-discovery-context', () => {
  activate();
  void synchronizeSightings(currentScope());
});
window.addEventListener('resize', schedulePlace);
window.addEventListener('scroll', schedulePlace, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    for (const bird of flock.values()) {
      clearInterval(bird.animation);
      bird.animation = undefined;
    }
  } else {
    activate();
  }
});
document.addEventListener(
  'toggle',
  (event) => {
    const details = event.target;
    if (
      !(details instanceof HTMLDetailsElement) ||
      !details.closest('#homePane, #cloudSettings .nexus-about')
    )
      return;
    if (!details.open) {
      for (const bird of flock.values()) if (bird.anchor === details) removeBird(bird);
      return;
    }
    // Each named disclosure receives at most one roll per tab session.
    const slot = details.id || details.querySelector('summary')?.textContent.trim().slice(0, 64);
    if (slot) encounterAt('details:' + slot, [details], OPEN_CHANCE);
  },
  true,
);
if (modes)
  new MutationObserver(activate).observe(modes, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-pressed'],
  });
const startup = document.getElementById('storageStartup');
if (startup)
  new MutationObserver(activate).observe(startup, {
    attributes: true,
    attributeFilter: ['hidden'],
  });
new MutationObserver(() => {
  activate();
  schedulePlace();
}).observe(document.body, {
  attributes: true,
  attributeFilter: ['class'],
});
activate();
void synchronizeSightings(currentScope());

const themePicker = document.getElementById('themePicker');
if (themePicker) {
  new MutationObserver(() => {
    const head = themePicker.querySelector('.theme-picker-head');
    if (themePicker.open && head) encounterAt('appearance', [head], OPEN_CHANCE);
    else if (flock.has('appearance')) removeBird(flock.get('appearance'));
    schedulePlace();
  }).observe(themePicker, { attributes: true, attributeFilter: ['open'] });
}

function openLibraryRoom() {
  const scope = currentScope();
  const dialog = element('dialog', '', 'nx-library-room');
  dialog.setAttribute('aria-label', '日々の綴り');
  const frame = element('iframe');
  frame.title = '木もれ日の図書館';
  const exit = (edit) => {
    dialog.close();
    if (edit) document.getElementById('modeDiary')?.click();
  };
  const guard = setInterval(() => {
    if (currentScope() !== scope) exit(false);
  }, 400);
  dialog.onclose = () => {
    clearInterval(guard);
    dialog.remove();
  };
  frame.onload = async () => {
    const counts = scope
      ? await sightings(scope)
          .then((rows) => {
            const days = {};
            for (const row of rows) {
              const date = diary418Today(new Date(row.foundAt));
              days[date] = (days[date] || 0) + 1;
            }
            return days;
          })
          .catch(() => null)
      : null;
    if (!dialog.open || currentScope() !== scope) return exit(false);
    if (!frame.contentWindow.openLibrary) return exit(true);
    const entries = Object.values(diary418Data().items)
      .filter((row) => !row.deleted)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((row) => [
        row.date,
        row.summary?.one || '日記',
        '自己評価（10段階）',
        row.summary?.full || row.summary?.ten?.join('\n') || '',
        row.self || {},
      ]);
    frame.contentWindow.openLibrary(
      entries,
      counts,
      Object.entries(diary418Metrics).map(([key, [label]]) => [key, label]),
      exit,
    );
  };
  frame.src = new URL('./library.html', import.meta.url).href;
  dialog.append(frame);
  document.body.append(dialog);
  dialog.showModal();
}
