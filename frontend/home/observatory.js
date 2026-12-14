/* Presentation only. The existing JMA panel owns all weather data. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const current = document.querySelector('#startupWeather [data-weather-current]');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const scene = document.createElement('div');
  scene.id = 'nx-observatory';
  scene.innerHTML = `<img class="nx-labo" src="assets/startup/labo.webp" alt="" decoding="async">
    <div class="nx-greeting"><b>ラボ</b><span></span></div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('strong');
  const reading = scene.querySelector('small');
  const greeting = scene.querySelector('.nx-greeting span');
  const pad = (value) => String(value).padStart(2, '0');
  let timer;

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
  observer.observe(home, { attributes: true, attributeFilter: ['hidden'] });
  if (current) observer.observe(current, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', update);
  update();
})();
