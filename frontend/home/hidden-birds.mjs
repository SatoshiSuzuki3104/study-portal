// Original pixel sprites for HOME's optional, device-local bird sightings (#842).
const SPECIES = {
  woodcock: { name: 'アメリカヤマシギ' },
  tit: { name: 'シマエナガ' },
};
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

// Pixel coordinates, not scaled/vector silhouettes: feet and torsos move on different phases.
function drawBird(canvas, species, phase = 0) {
  const ctx = canvas.getContext('2d');
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, 32, 28);
  const dark = '#392d30';
  if (species === 'woodcock') {
    const step = [0, 1, 1, 0, 0, -1, -1, 0][phase % 8];
    const foot = phase % 8 >= 4 ? 1 : -1;
    rect('#916b50', 10 + foot, 21, 2, 5);
    rect(dark, 9 + foot, 25, 4, 1);
    rect('#76513b', 16 - foot, 21, 2, 5);
    rect(dark, 15 - foot, 25, 4, 1);
    ctx.save();
    ctx.translate(step, phase % 4 === 2 ? -1 : 0);
    rect(dark, 3, 13, 5, 4);
    rect(dark, 5, 10, 17, 9);
    rect(dark, 7, 8, 14, 13);
    rect(dark, 10, 7, 9, 15);
    rect('#a16842', 6, 11, 15, 7);
    rect('#c69461', 8, 9, 12, 11);
    rect('#edc18b', 9, 18, 11, 3);
    rect('#85563f', 6, 11, 4, 6);
    rect('#724635', 10, 11, 9, 5);
    rect('#d29b67', 11, 10, 7, 2);
    rect('#b27c52', 12, 13, 6, 2);
    rect('#e0aa75', 9, 16, 5, 2);
    rect(dark, 18, 5, 6, 10);
    rect(dark, 19, 4, 4, 1);
    rect(dark, 24, 7, 1, 5);
    rect('#bd8350', 19, 5, 5, 9);
    rect('#f1c991', 20, 8, 4, 4);
    rect('#66432c', 19, 7, 5, 1);
    rect(dark, 23, 9, 2, 2);
    rect('#fff3c8', 23, 9, 1, 1);
    rect('#79544a', 24, 12, 3, 2);
    rect('#a98269', 27, 13, 2, 1);
    rect('#a98269', 29, 14, 2, 1);
    rect(dark, 30, 15, 1, 1);
    ctx.restore();
  } else {
    const hop = [0, 0, -2, -4, -2, 0, 0, 0][phase % 8];
    rect('#74575a', 16, 23 + hop, 2, 3);
    rect('#74575a', 21, 23 + hop, 2, 3);
    ctx.save();
    ctx.translate(0, hop);
    rect(dark, 1, 12, 13, 3);
    rect('#797686', 3, 12, 9, 1);
    rect(dark, 10, 8, 17, 14);
    rect(dark, 14, 5, 10, 3);
    rect(dark, 13, 22, 11, 2);
    rect('#c8c8d0', 11, 9, 15, 13);
    rect('#fffdf5', 14, 6, 10, 16);
    rect('#fffdf5', 12, 10, 14, 9);
    rect('#9a8c97', 11, 15, 6, 4);
    rect('#ddd2cf', 12, 18, 6, 3);
    rect('#f4e2da', 19, 20, 5, 2);
    rect(dark, 23, 10, 2, phase % 8 === 6 ? 1 : 2);
    rect(dark, 27, 13, 2, 1);
    ctx.restore();
  }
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
        ? { id: crypto.randomUUID(), species: Math.random() < 0.65 ? 'woodcock' : 'tit' }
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
    const rows = await sightings(scope);
    if (!dialog.open || currentScope() !== scope) return dialog.close();
    status.textContent = '累計 ' + rows.length + '回（この端末の観察記録）';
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
                found.length +
                '回\n初発見：' +
                date.format(found[0].foundAt) +
                '\n最終発見：' +
                date.format(found.at(-1).foundAt)
            : '？？？ 未発見',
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
];
let active;
let pending = false;
let seenScope;
let animation;
let redrawPending = false;
let scopeGeneration = 0;

function removeBird() {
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
      if (!occupied.some((box) => overlaps(candidate, box))) return { x, y };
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
  const position = canShow ? findFreeSpot(active.anchor, button) : null;
  button.hidden = !position;
  if (position) {
    button.style.left = position.x + 'px';
    button.style.top = position.y + 'px';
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
  if (!draw || !SPECIES[draw.species]) return;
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
    active = { scope, anchor, button };
    place();
    const start = performance.now();
    let last = -1;
    function frame() {
      if (active?.button !== button || !button.isConnected || document.hidden || button.hidden)
        return;
      const tick = Math.floor((performance.now() - start) / 150);
      const index = tick % 16;
      canvas.style.transform =
        !reduceMotion.matches && Math.floor(tick / 16) % 2 ? 'scaleX(-1)' : '';
      const phase = reduceMotion.matches || index >= 8 ? 0 : index;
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
        if (active?.button !== button || currentScope() !== scope) return;
        if (!added) return removeBird();
        const rows = await sightings(scope);
        if (active?.button !== button || currentScope() !== scope) return;
        clearInterval(animation);
        animation = undefined;
        active.finished = true;
        const award = rewards(rows.length).find(([threshold]) => threshold === rows.length);
        const message = element('span', '+1', 'nx-bird-plus');
        button.append(message);
        button.setAttribute('aria-label', '+1 ' + (award?.[1] || SPECIES[draw.species].name));
        const live = element(
          'div',
          SPECIES[draw.species].name +
            ' +1 · 累計 ' +
            rows.length +
            '回' +
            (award ? ' · ' + award[1] + ' 獲得！' : ''),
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

window.addEventListener('nexus-discovery-context', activate);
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

const themePicker = document.getElementById('themePicker');
if (themePicker) {
  new MutationObserver(() => {
    const head = themePicker.querySelector('.theme-picker-head');
    if (themePicker.open && head) encounterAt('appearance', [head], OPEN_CHANCE);
    else if (active?.anchor === head) removeBird();
    schedulePlace();
  }).observe(themePicker, { attributes: true, attributeFilter: ['open'] });
}
