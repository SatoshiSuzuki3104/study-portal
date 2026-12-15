/* Presentation only. The existing JMA panel owns all weather data. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const startup = document.getElementById('storageStartup');
  const current = document.querySelector('#startupWeather [data-weather-current]');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const art = window.NexusCharacterArt;
  const scene = document.createElement('div');
  scene.id = 'nx-observatory';
  scene.innerHTML = `<div class="nx-labo" aria-hidden="true"></div>
    <div class="nx-greeting"><b>ラボ</b><span></span></div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('strong');
  const reading = scene.querySelector('small');
  const greeting = scene.querySelector('.nx-greeting span');
  if (art) {
    const name = scene.querySelector('.nx-greeting b');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = name.textContent;
    trigger.setAttribute('aria-label', 'ラボと公式キャラクターの表情を見る');
    trigger.setAttribute('aria-haspopup', 'dialog');
    name.replaceChildren(trigger);
    trigger.addEventListener('click', () => {
      const dialog = document.createElement('dialog');
      dialog.id = 'nx-character-gallery';
      dialog.setAttribute('aria-labelledby', 'nx-character-title');
      dialog.innerHTML = `<h2 id="nx-character-title">公式キャラクターの表情</h2>
        <label>キャラクター <select data-character autofocus></select></label>
        <label>表情 <select data-expression></select></label>
        <div class="nx-character-preview" aria-hidden="true"></div>
        <p role="status"></p>
        <form method="dialog"><button type="submit">閉じる</button></form>`;
      const character = dialog.querySelector('[data-character]');
      const expression = dialog.querySelector('[data-expression]');
      const preview = dialog.querySelector('.nx-character-preview');
      const status = dialog.querySelector('[role="status"]');
      for (const { id, name } of art.characters) character.add(new Option(name, id));
      character.value = 'labo';

      function showExpression() {
        art.render(preview, character.value, expression.value, (text) => {
          status.textContent = text;
        });
      }

      function showCharacter() {
        const selected = art.characters.find(({ id }) => id === character.value);
        expression.replaceChildren(
          ...Object.entries(art.expressions).map(([key, label]) => {
            const suffix = selected.images[key] ? '' : '（未制作）';
            return new Option(label + suffix, key);
          }),
        );
        showExpression();
      }

      character.addEventListener('change', showCharacter);
      expression.addEventListener('change', showExpression);
      dialog.addEventListener(
        'close',
        () => {
          dialog.remove();
          trigger.focus({ preventScroll: true });
        },
        { once: true },
      );
      document.body.append(dialog);
      dialog.showModal();
      showCharacter();
    });
  }
  const portrait = scene.querySelector('.nx-labo');
  const pad = (value) => String(value).padStart(2, '0');
  let timer;

  function update() {
    clearTimeout(timer);
    if (home.hidden || document.hidden) return;
    if (art && (!startup || startup.hidden) && !portrait.dataset.requested) {
      portrait.dataset.requested = 'true';
      art.render(portrait, 'labo', 'portrait');
    }
    const now = Date.now();
    const jst = new Date(now + 9 * 3600000);
    const hour = jst.getUTCHours();
    const day = '日月火水木金土'[jst.getUTCDay()];
    date.textContent = `${jst.getUTCFullYear()}/${pad(jst.getUTCMonth() + 1)}/${pad(jst.getUTCDate())} (${day})`;
    clock.textContent = pad(hour) + ':' + pad(jst.getUTCMinutes());
    const match = current?.textContent.match(/現在\s*(-?[\d.]+)\s*℃/);
    reading.textContent = match ? '大阪 ' + match[1] + ' ℃' : '日本標準時';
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
      ][jst.getUTCDay()];
    timer = setTimeout(update, 60000 - (now % 60000));
  }
  const observer = new MutationObserver(update);
  const visibility = { attributes: true, attributeFilter: ['hidden'] };
  observer.observe(home, visibility);
  if (startup) observer.observe(startup, visibility);
  if (current) observer.observe(current, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', update);
  update();
})();
