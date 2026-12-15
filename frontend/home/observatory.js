/* Presentation only. The existing JMA panel owns all weather data. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const current = document.querySelector('#startupWeather [data-weather-current]');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const scene = document.createElement('div');
  scene.id = 'nx-observatory';
  scene.innerHTML = `<img class="nx-labo" src="assets/startup/labo.webp" alt="" decoding="async">
    <div class="nx-observer" aria-hidden="true" hidden><i></i></div>
    <div class="nx-greeting">
      <div class="nx-line" role="status" aria-atomic="true">
        <b>ラボ</b><span class="nx-line-text"></span><small class="nx-rare-conversation" hidden>レア会話</small>
      </div>
      <div class="nx-conversation-controls">
        <button type="button" class="nx-conversation-next" hidden>会話を聞く</button>
        <button type="button" class="nx-conversation-close" hidden>閉じる</button>
      </div>
    </div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('.nx-clock strong');
  const reading = scene.querySelector('.nx-clock small');
  const speaker = scene.querySelector('.nx-line b');
  const greeting = scene.querySelector('.nx-line-text');
  const labo = scene.querySelector('.nx-labo');
  const portrait = scene.querySelector('.nx-observer');
  const next = scene.querySelector('.nx-conversation-next');
  const close = scene.querySelector('.nx-conversation-close');
  const rare = scene.querySelector('.nx-rare-conversation');
  const pad = (value) => String(value).padStart(2, '0');
  const storageKey = 'nexus.home.conversations.v1';
  const rareChance = 0.06;
  let cast;
  let pools;
  let history = {};
  try {
    history = JSON.parse(sessionStorage.getItem(storageKey)) || {};
  } catch {
    // Keep conversation history in memory if storage is unavailable.
  }
  let conversation;
  let turn = 0;
  let timer;

  function startConversation() {
    const isRare = !history.lastWasRare && Math.random() < rareChance;
    const group = isRare ? 'rare' : 'normal';
    const pool = pools[group];
    let seen = Array.isArray(history[group]) ? history[group] : [];
    let available = pool.filter(({ id }) => !seen.includes(id));
    if (!available.length) {
      // Start a fresh cycle while excluding the last conversation in this pool.
      available = pool.filter(({ id }) => id !== seen.at(-1));
      seen = [];
    }
    conversation = available[Math.floor(Math.random() * available.length)];
    history = { ...history, [group]: [...seen, conversation.id], lastWasRare: isRare };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(history));
    } catch {
      // The current tab can still avoid repeats until the page is reloaded.
    }
    turn = 0;
  }

  next.addEventListener('click', () => {
    if (!pools || home.hidden || document.hidden) return;
    if (!conversation || turn === conversation.turns.length - 1) {
      startConversation();
    } else {
      turn += 1;
    }
    const [character, expression, line] = conversation.turns[turn];
    const { name, position } = cast[character];
    portrait.style.setProperty('--nx-observer-position', position + '%');
    portrait.dataset.expression = expression;
    portrait.hidden = false;
    labo.hidden = true;
    speaker.textContent = name;
    greeting.textContent = line;
    rare.hidden = !conversation.rare;
    close.hidden = false;
    next.textContent = turn === conversation.turns.length - 1 ? '別の会話' : '次の発言';
  });

  close.addEventListener('click', () => {
    conversation = undefined;
    portrait.hidden = true;
    labo.hidden = false;
    rare.hidden = true;
    close.hidden = true;
    speaker.textContent = 'ラボ';
    next.textContent = '会話を聞く';
    update();
    next.focus({ preventScroll: true });
  });

  function update() {
    clearTimeout(timer);
    if (home.hidden || document.hidden) return;
    const now = Date.now();
    const jst = new Date(now + 9 * 3600000);
    const hour = jst.getUTCHours();
    const day = '日月火水木金土'[jst.getUTCDay()];
    date.textContent = `${jst.getUTCFullYear()}/${pad(jst.getUTCMonth() + 1)}/${pad(jst.getUTCDate())} (${day})`;
    clock.textContent = pad(hour) + ':' + pad(jst.getUTCMinutes());
    const match = current?.textContent.match(/現在\s*(-?[\d.]+)\s*℃/);
    reading.textContent = match ? '大阪 ' + match[1] + ' ℃' : '日本標準時';
    if (!conversation) showGreeting(hour, jst.getUTCDay());
    timer = setTimeout(update, 60000 - (now % 60000));
  }

  function showGreeting(hour, weekday) {
    const hello =
      hour < 5 || hour >= 18 ? 'こんばんは。' : hour < 11 ? 'おはよう！' : 'こんにちは！';
    greeting.textContent =
      hello +
      '\n' +
      [
        '今日の空を見てみよう。\n雲の形に注目してね。',
        '今週はどんな発見があるかな？\n気になる指標を見てみよう。',
        '大阪の天気を見てみよう。\n明日との違いはあるかな？',
        '観測データを見てみよう。\n昨日との違いを探してね。',
        '気になるニュースはある？\n今日の話題を見てみよう。',
        '今週の学びを振り返ろう。\n何がいちばん印象に残った？',
        '少し遠くに目を向けて、\n世界の天気を比べてみよう。',
      ][weekday];
  }
  const observer = new MutationObserver(update);
  observer.observe(home, { attributes: true, attributeFilter: ['hidden'] });
  if (current) observer.observe(current, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', update);
  update();
  import('./conversations.mjs?v=1').then(
    ({ conversations, observers }) => {
      cast = observers;
      pools = {
        normal: conversations.filter(({ rare }) => !rare),
        rare: conversations.filter(({ rare }) => rare),
      };
      next.hidden = false;
    },
    () => {
      // Keep the daily greeting available if the conversation asset cannot load.
    },
  );
})();
