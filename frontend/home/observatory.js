/* Presentation only. The existing JMA panel owns all weather data. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const current = document.querySelector('#startupWeather [data-weather-current]');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  // Match the JST rotation and frame order in nexus-startup-art.js.
  const guides = [
    { name: 'アスト', comment: '今夜の空には、どんな星が見えるかな？', lift: 5, tilt: -2 },
    { name: 'テラ', comment: '地図を広げて、地形と観測値を見比べてみよう。', lift: 2, tilt: 3 },
    { name: 'メテオ', comment: '雲の形から、空の変化を探してみよう。', lift: 7, tilt: -3 },
    {
      name: 'ラボ',
      comment: '昨日と今日のデータ、何が変わったか調べてみよう。',
      lift: 3,
      tilt: -4,
    },
    {
      name: 'リオ',
      comment: '雨のあとの川はどう変わるかな？ 水位を追ってみよう。',
      lift: 3,
      tilt: 4,
    },
    {
      name: 'インフラくん',
      comment: '身近な橋にも学びのヒント。今日は仕組みに注目しよう。',
      lift: 2,
      tilt: 1,
    },
  ];
  const dayLength = 86400000;
  const motionPreference = '(prefers-reduced-motion: reduce)';
  const scene = document.createElement('div');
  scene.id = 'nx-observatory';
  scene.innerHTML = `<div class="nx-guide" aria-hidden="true"><div class="nx-guide-face"></div></div>
    <div class="nx-greeting"><b></b><span></span></div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const face = scene.querySelector('.nx-guide-face');
  const speaker = scene.querySelector('.nx-greeting b');
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('strong');
  const reading = scene.querySelector('small');
  const greeting = scene.querySelector('.nx-greeting span');
  const pad = (value) => String(value).padStart(2, '0');
  let timer;
  let animation;
  let lastReaction;

  function showReaction(jst, temperature) {
    const slot = Math.floor(jst.getTime() / dayLength) % guides.length;
    const guide = guides[slot];
    const hour = jst.getUTCHours();
    const night = hour < 5 || hour >= 18;
    const hello = night ? 'こんばんは。' : hour < 11 ? 'おはよう！' : 'こんにちは！';
    const comment =
      guide.name === 'メテオ' && temperature !== undefined
        ? '大阪の観測値が届いたよ。予報と見比べてみよう。'
        : guide.comment;
    const intensity = night && guide.name !== 'アスト' ? 'soft' : 'bright';
    const emotion = intensity === 'soft' ? 'calm' : 'curious';
    const expression = guide.name === 'ラボ' && night ? 'neutral' : 'smile';
    const message = hello + '\n' + comment;
    const reaction = `${slot}:${expression}:${intensity}:${message}`;
    if (reaction === lastReaction) return;
    lastReaction = reaction;

    speaker.textContent = guide.name;
    greeting.textContent = message;
    scene.dataset.emotion = emotion;
    scene.dataset.intensity = intensity;
    face.dataset.expression = expression;
    face.style.setProperty('--nx-guide-frame', `${slot * 20}%`);

    animation?.cancel();
    if (matchMedia(motionPreference).matches) return;
    const strength = intensity === 'soft' ? 0.5 : 1;
    animation = face.animate(
      [
        { transform: 'none', easing: 'ease-out' },
        {
          transform: `translateY(${-guide.lift * strength}px) rotate(${guide.tilt * strength}deg)`,
          offset: 0.38,
          easing: 'ease-in-out',
        },
        { transform: 'none' },
      ],
      { duration: intensity === 'soft' ? 650 : 520 },
    );
  }

  function update() {
    clearTimeout(timer);
    if (home.hidden || document.hidden) {
      animation?.cancel();
      return;
    }
    const now = Date.now();
    const jst = new Date(now + 9 * 3600000);
    const hour = jst.getUTCHours();
    const day = '日月火水木金土'[jst.getUTCDay()];
    date.textContent = `${jst.getUTCFullYear()}/${pad(jst.getUTCMonth() + 1)}/${pad(jst.getUTCDate())} (${day})`;
    clock.textContent = pad(hour) + ':' + pad(jst.getUTCMinutes());
    const match = current?.textContent.match(/現在\s*(-?[\d.]+)\s*℃/);
    reading.textContent = match ? '大阪 ' + match[1] + ' ℃' : '日本標準時';
    showReaction(jst, match?.[1]);
    timer = setTimeout(update, 60000 - (now % 60000));
  }
  const observer = new MutationObserver(update);
  observer.observe(home, { attributes: true, attributeFilter: ['hidden'] });
  if (current) observer.observe(current, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', update);
  matchMedia(motionPreference).addEventListener('change', (event) => {
    if (event.matches) animation?.cancel();
  });
  update();
})();
