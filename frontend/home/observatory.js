/* Presentation only. The existing JMA panel owns all weather data. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const current = document.querySelector('#startupWeather [data-weather-current]');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const scene = document.createElement('section');
  scene.id = 'nx-observatory';
  scene.setAttribute('aria-labelledby', 'nx-observatory-title');
  scene.innerHTML = `<div class="nx-observatory-copy">
      <h2 id="nx-observatory-title">観測研究所</h2>
      <div class="nx-clock"><span></span><strong></strong><small></small></div>
      <p class="nx-greeting"><b>ラボ</b><span></span></p>
    </div>
    <button class="nx-labo-trigger" type="button" aria-haspopup="dialog" aria-controls="nx-labo-profile">
      <img class="nx-labo" src="assets/startup/labo.webp" width="420" height="480" alt="" decoding="async">
      <span>ラボの紹介</span>
    </button>
    <dialog id="nx-labo-profile" aria-labelledby="nx-labo-title">
      <div class="answer-head">
        <h2 id="nx-labo-title">ラボ</h2>
        <form method="dialog"><button type="submit" class="small" autofocus>閉じる</button></form>
      </div>
      <img src="assets/startup/labo.webp" width="420" height="480" alt="" decoding="async" loading="lazy">
      <p>観測研究所の案内役。</p>
    </dialog>`;
  nav.before(scene);
  const profile = scene.querySelector('dialog');
  const profileTrigger = scene.querySelector('.nx-labo-trigger');
  profileTrigger.addEventListener('click', () => {
    profileTrigger.focus({ preventScroll: true });
    profile.showModal();
  });
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('.nx-clock strong');
  const reading = scene.querySelector('.nx-clock small');
  const greeting = scene.querySelector('.nx-greeting span');
  const pad = (value) => String(value).padStart(2, '0');
  let timer;

  function update() {
    clearTimeout(timer);
    if (home.hidden) profile.close();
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
