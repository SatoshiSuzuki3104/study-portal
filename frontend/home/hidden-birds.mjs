// Original pixel sprites for HOME's optional, account-scoped bird sightings (#842).
import {
  SPECIES,
  chooseSpecies,
  drawBird,
  specialMotion,
  BIRD_GUIDE,
  BIRD_MEDALS,
  birdMedalWeeks,
  birdWeeklyAward,
} from './hidden-bird-art.mjs?v=2';
const START_CHANCE = 0.35;
const OPEN_CHANCE = 0.15;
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
    let added = false;
    request.onsuccess = () => {
      if (request.result || currentScope() !== scope) return;
      store.add({ ...encounter, scope, foundAt: Date.now() });
      added = true;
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

function rewards(count) {
  return [
    [1, '記念の羽根'],
    [5, '野鳥の観察者'],
    [20, '銀の羽根'],
    [50, '森の小さな友達'],
  ].filter(([threshold]) => count >= threshold);
}

function externalLink(url, label) {
  const link = element('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function expandable(label, content) {
  const button = element('button', label, 'nx-bird-guide-toggle');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  content.hidden = true;
  button.addEventListener('click', () => {
    content.hidden = !content.hidden;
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
  detail.append(element('p', 'GIF準備中。実物の動作と再配布条件を確認後に掲載します。'));
  if (info.footage) {
    detail.append(
      externalLink(info.footage[0], '実写映像候補を見る（外部）'),
      element('p', info.footage[1] + ' · ' + info.footage[2]),
    );
  }
  return detail;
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
      format.format(week.end - 1);
    const option = element('option', label);
    option.value = String(week.start);
    selector.append(option);
  }
  const content = element('div', '', 'nx-bird-medal-content');
  panel.append(
    element('h3', '週間野鳥勲章'),
    element(
      'p',
      '毎週月曜日 0:00（日本時間）から新しい勲章を獲得できます。過去の勲章は保持されます。',
    ),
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
      for (const medal of BIRD_MEDALS) {
        const earned = count >= medal.threshold;
        const figure = element('figure', '', 'nx-bird-medal-cell');
        const emblem = element(
          'div',
          '',
          'nx-bird-medal ' + (earned ? 'nx-medal-' + medal.style : 'nx-medal-locked'),
        );
        const canvas = element('canvas');
        canvas.width = 32;
        canvas.height = 28;
        canvas.setAttribute('aria-hidden', 'true');
        if (earned) drawBird(canvas, id);
        emblem.append(canvas);
        figure.append(emblem, element('figcaption', medal.name + ' ' + medal.threshold + '回'));
        figure.setAttribute('aria-label', medal.name + ' ' + (earned ? '獲得済み' : '未獲得'));
        medals.append(figure);
      }
      const next = result.species[id].next;
      row.append(
        medals,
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

const collection = element('button', '野鳥観察記録', 'small nx-bird-collection');
collection.type = 'button';
document.getElementById('designStudioFooter')?.append(collection);
collection.addEventListener('click', async () => {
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
      if (!checkbox.checked) removeBird();
    } catch {
      checkbox.checked = false;
    }
  });
  const close = element('button', '閉じる');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  dialog.append(heading, status, list, option, close);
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
    const medals = renderMedalCollection(rows);
    list.append(expandable('勲章コレクション', medals), medals);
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
        const detail = renderBirdGuide(id);
        const toggle = expandable(species.name + 'の詳しい解説', detail);
        item.append(toggle);
        list.append(item, detail);
      } else {
        list.append(item);
      }
    }
    list.append(
      element(
        'p',
        '獲得報酬：' +
          (rewards(rows.length)
            .map(([, name]) => name)
            .join('、') || 'なし'),
      ),
    );
  } catch {
    status.textContent = '観察記録を読み込めませんでした。';
  }
});

const startAnchors = [
  () => document.querySelector('header.nexus-command-center'),
  () => document.querySelector('.nx-weather-reading'),
  () => document.querySelector('#cloudPanel .cloud-top'),
  () => document.getElementById('homeReview'),
];
let active;
let pending = false;
let seenScope;
let animation;
let redrawPending = false;
let scopeGeneration = 0;
let layoutObserver;

function removeBird() {
  layoutObserver?.disconnect();
  layoutObserver = undefined;
  active?.button.remove();
  active = null;
  clearInterval(animation);
  animation = undefined;
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function findFreeSpot(anchor, bird) {
  if (!anchor?.isConnected || !anchor.getClientRects().length) return null;
  const bounds = anchor.getBoundingClientRect();
  // Only the top row, never the hero/navigation or a question's body.
  const bottom = Math.min(
    bounds.bottom,
    bounds.top + (anchor.matches('#homeReview, details') ? 100 : 52),
  );
  const summary = anchor.matches('details') ? anchor.querySelector(':scope > summary') : null;
  const start = summary
    ? summary.getBoundingClientRect().bottom + 4
    : bounds.top + (anchor.matches('.theme-picker-head') ? 0 : 3);
  const top = Math.max(start, 0);
  const left = Math.max(bounds.left + 6, 0);
  const right = Math.min(bounds.right - 6, innerWidth);
  if (bottom - top < SIZE || right - left < SIZE) return null;
  const occupied = [];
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
      if (hit && (anchor.contains(hit) || hit === bird || bird?.contains(hit))) return { x, y };
    }
  }
  return null;
}

function place() {
  if (!active) return;
  const { button } = active;
  const scope = currentScope();
  if (!scope || scope !== active.scope || disabled()) return removeBird();
  const dialog = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
  const homeVisible = document.body.classList.contains('home-mode');
  const canShow =
    homeVisible &&
    (!dialog || dialog.contains(active.anchor)) &&
    !document.hidden &&
    document.getElementById('storageStartup')?.hidden;
  let position = canShow ? findFreeSpot(active.anchor, button) : null;
  // A start encounter may have other valid locations after a late HOME layout change.
  if (canShow && !position && active.start) {
    for (const get of startAnchors) {
      const anchor = get();
      position = findFreeSpot(anchor, button);
      if (!position) continue;
      active.anchor = anchor;
      layoutObserver?.observe(anchor);
      break;
    }
  }
  button.hidden = !position;
  if (position) {
    button.style.left = position.x + 'px';
    button.style.top = position.y + 'px';
    // The fixed layer itself must be the element receiving the tap; never cover other UI.
    const hit = document.elementFromPoint(position.x + SIZE / 2, position.y + SIZE / 2);
    if (hit !== button && !button.contains(hit)) {
      button.hidden = true;
      clearInterval(animation);
      animation = undefined;
      return;
    }
    if (active.frame && !active.finished && animation === undefined) {
      active.frame();
      animation = setInterval(active.frame, 150);
    }
  } else {
    clearInterval(animation);
    animation = undefined;
  }
}

function schedulePlace() {
  if (redrawPending || !active) return;
  redrawPending = true;
  requestAnimationFrame(() => {
    redrawPending = false;
    place();
  });
}

async function encounterAt(slot, anchors, chance) {
  const scope = currentScope();
  if (active || pending || !scope || disabled() || !document.body.classList.contains('home-mode'))
    return;
  const draw = savedDraw(scope, slot, chance);
  if (!draw || !Object.hasOwn(SPECIES, draw.species) || !/^[A-Za-z0-9_-]{1,100}$/.test(draw.id))
    return;
  pending = true;
  const generation = scopeGeneration;
  try {
    if ((await sightings(scope)).some((row) => row.id === draw.id)) return;
    if (currentScope() !== scope || generation !== scopeGeneration || active) return;
    const viable = anchors.filter((anchor) => findFreeSpot(anchor));
    if (!viable.length) return;
    const anchor = viable[Math.floor(Math.random() * viable.length)];
    const button = element('button', '', 'nx-hidden-bird');
    button.type = 'button';
    button.setAttribute('aria-label', SPECIES[draw.species].name + 'を観察する');
    const canvas = element('canvas');
    canvas.width = 32;
    canvas.height = 28;
    canvas.setAttribute('aria-hidden', 'true');
    button.append(canvas);
    (anchor.closest('dialog') || document.body).append(button);
    active = { scope, anchor, button, start: slot === 'start' };
    layoutObserver = new ResizeObserver(schedulePlace);
    for (const target of [
      anchor,
      document.querySelector('header.nexus-command-center'),
      document.getElementById('homePane'),
    ]) {
      if (target) layoutObserver.observe(target);
    }
    place();
    const start = performance.now();
    let last = -1;
    const special = specialMotion(draw.id);
    function frame() {
      if (active?.button !== button || !button.isConnected || document.hidden || button.hidden)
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
    place();
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        const added = await record(scope, draw);
        if (added) void synchronizeSightings(scope);
        if (active?.button !== button || currentScope() !== scope) return;
        if (!added) return removeBird();
        const rows = await sightings(scope);
        if (active?.button !== button || currentScope() !== scope) return;
        clearInterval(animation);
        animation = undefined;
        active.finished = true;
        const award = rewards(rows.length).find(([threshold]) => threshold === rows.length);
        const weeklyAward = birdWeeklyAward(rows, draw.id);
        const message = element('span', '+1', 'nx-bird-plus');
        button.append(message);
        button.setAttribute('aria-label', '+1 ' + (award?.[1] || SPECIES[draw.species].name));
        const live = element(
          'div',
          SPECIES[draw.species].name +
            ' +1 · 累計 ' +
            rows.length +
            '回' +
            (special ? ' · レアモーション発見！' : '') +
            (award ? ' · ' + award[1] + ' 獲得！' : '') +
            (weeklyAward ? ' · 週間' + weeklyAward.name + ' 獲得！' : ''),
          'nx-bird-toast',
        );
        live.setAttribute('role', 'status');
        (button.closest('dialog') || document.body).append(live);
        setTimeout(() => {
          live.remove();
          if (active?.button === button) removeBird();
        }, 1600);
      } catch {
        button.disabled = false;
      }
    });
  } catch {
    // Storage is unavailable: quietly leave the established HOME UI alone.
  } finally {
    pending = false;
  }
}

function activate() {
  const scope = currentScope();
  if (scope !== seenScope) {
    seenScope = scope;
    scopeGeneration++;
    removeBird();
  }
  if (!scope || !document.getElementById('storageStartup')?.hidden) return;
  encounterAt(
    'start',
    startAnchors.map((get) => get()),
    START_CHANCE,
  );
}

window.addEventListener('nexus-discovery-context', () => {
  activate();
  void synchronizeSightings(currentScope());
});
window.addEventListener('resize', schedulePlace);
window.addEventListener('scroll', schedulePlace, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInterval(animation);
    animation = undefined;
  } else {
    schedulePlace();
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
      if (active?.anchor === details) removeBird();
      return;
    }
    // Each named disclosure receives at most one roll per tab session.
    const slot = details.id || details.querySelector('summary')?.textContent.trim().slice(0, 64);
    if (slot) encounterAt('details:' + slot, [details], OPEN_CHANCE);
  },
  true,
);
const startup = document.getElementById('storageStartup');
if (startup)
  new MutationObserver(activate).observe(startup, {
    attributes: true,
    attributeFilter: ['hidden'],
  });
new MutationObserver(() => {
  if (document.body.classList.contains('home-mode') && !active) activate();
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
    else if (active?.anchor === head) removeBird();
    schedulePlace();
  }).observe(themePicker, { attributes: true, attributeFilter: ['open'] });
}
