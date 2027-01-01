// Original pixel sprites for HOME's optional, account-scoped bird sightings (#842).
import { SPECIES, chooseSpecies, drawBird, specialMotion } from './hidden-bird-art.mjs?v=1';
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
    if (!bonusEnabled()) {
      for (const bird of flock.values()) if (bird.slot.startsWith('bonus:')) removeBird(bird);
    }
  });
  const close = element('button', '閉じる');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  dialog.append(
    heading,
    status,
    option,
    bonus,
    element('p', 'ONで仲間がさらに2羽登場。タップで星を獲得し、累計5羽ごとに星が3倍！'),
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
    list.append(dailyChart(rows));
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
      list.append(item);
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
      if (hit && (anchor.contains(hit) || hit === bird || bird?.contains(hit))) return { x, y };
    }
  }
  return null;
}

function place(active) {
  const { button } = active;
  const scope = currentScope();
  if (!scope || scope !== active.scope || disabled()) return removeBird(active);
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
      active.layoutObserver.observe(anchor);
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

async function encounterAt(slot, anchors, chance) {
  const scope = currentScope();
  const token = scopeGeneration + ':' + slot;
  if (
    flock.has(slot) ||
    pending.has(token) ||
    !scope ||
    disabled() ||
    !document.body.classList.contains('home-mode')
  )
    return;
  const draw = savedDraw(scope, slot, chance);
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
      (slot.startsWith('bonus:') && !bonusEnabled())
    )
      return;
    const viable = anchors.filter((anchor) => findFreeSpot(anchor));
    const startSlot = slot === 'start' || slot.startsWith('bonus:');
    if (!viable.length && !startSlot) return;
    if (slot === 'appearance' && !themePicker?.open) return;
    const anchor = viable[Math.floor(Math.random() * viable.length)] || anchors.find(Boolean);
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
    const active = { scope, anchor, button, slot, start: startSlot, layoutObserver };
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
        if (added) void synchronizeSightings(scope);
        if (flock.get(slot) !== active || currentScope() !== scope) return;
        if (!added) return removeBird(active);
        clearInterval(active.animation);
        active.animation = undefined;
        active.finished = true;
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
            (award ? ' · ' + award[1] + ' 獲得！' : ''),
          'nx-bird-toast',
        );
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
  if (!disabled() && bonusEnabled()) {
    for (const slot of ['bonus:1', 'bonus:2']) encounterAt(slot, anchors, 1);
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
      for (const bird of flock.values()) if (bird.anchor === details) removeBird(bird);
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
  if (document.body.classList.contains('home-mode')) activate();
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
