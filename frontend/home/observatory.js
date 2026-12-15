/* HOME presentation reuses the startup weather feed and the saved world comparison. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const weather = document.getElementById('startupWeather');
  const changes = document.getElementById('homeChanges');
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
    <div class="nx-greeting"><b></b><strong></strong><span></span><small></small><small></small></div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const face = scene.querySelector('.nx-guide-face');
  const speaker = scene.querySelector('.nx-greeting b');
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('.nx-clock strong');
  const reading = scene.querySelector('.nx-clock small');
  const greeting = scene.querySelector('.nx-greeting strong');
  const guideComment = scene.querySelector('.nx-greeting span');
  const [forecast, world] = scene.querySelectorAll('.nx-greeting small');
  const minute = 60000;
  const pad = (value) => String(value).padStart(2, '0');
  const jstClock = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const jstObservationTime = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const seasonNames = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  const greetings = {
    night: 'こんばんは。',
    morning: 'おはよう！',
    day: 'こんにちは！',
    evening: 'こんばんは。',
  };
  const weatherTones = { 1: 'clear', 2: 'cloud', 3: 'rain', 4: 'snow' };
  const snapshotKey = 'nexus.home.changes';
  let timer;
  let animation;
  let lastReaction;

  function showReaction(jst, phase, hasObservation, comparison) {
    const slot = Math.floor(jst.getTime() / dayLength) % guides.length;
    const guide = guides[slot];
    const night = phase === 'night';
    let comment = guide.comment;
    if (guide.name === 'メテオ' && hasObservation) {
      comment = '大阪の観測値が届いたよ。予報と見比べてみよう。';
    }
    if (guide.name === 'アスト' && !night && phase !== 'evening') {
      comment = '今夜の星空に向けて、星図で方角を調べてみよう。';
    }
    const intensity = night && guide.name !== 'アスト' ? 'soft' : 'bright';
    const emotion = intensity === 'soft' ? 'calm' : 'curious';
    const expression = guide.name === 'ラボ' && night ? 'neutral' : 'smile';
    const reaction = `${slot}:${phase}:${comment}:${comparison}`;
    if (reaction === lastReaction) return;
    lastReaction = reaction;

    speaker.textContent = guide.name;
    greeting.textContent = greetings[phase];
    guideComment.textContent = comment;
    world.textContent = comparison;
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

  function worldComment(day) {
    let snapshot;
    try {
      snapshot = JSON.parse(localStorage.getItem(snapshotKey));
    } catch (_) {}
    if (snapshot?.schema !== 2 || snapshot.date !== day || !Array.isArray(snapshot.items))
      return '世界観測：今日の比較は未確認';
    if (!snapshot.items.length) return '世界観測：今日の保存分に急変項目なし';

    const item = snapshot.items.find(
      (item) =>
        /^\d{4}-\d{2}-\d{2}$/.test(item?.comparisonDate) &&
        item.comparisonDate < day &&
        [
          item.metricId,
          item.metricName,
          item.location,
          item.dataType,
          item.currentValue,
          item.baselineValue,
          item.source,
          item.text,
        ].every((value) => typeof value === 'string' && value.trim()),
    );
    return item
      ? `世界観測の保存分：${item.metricName}（${item.location}・${item.dataType}）${item.text} · ${item.comparisonDate}比 · ${item.source}`
      : '世界観測：今日の比較は未確認';
  }

  function update() {
    clearTimeout(timer);
    if (home.hidden || document.hidden) {
      animation?.cancel();
      return;
    }

    const now = Date.now();
    const jst = new Date(now + 9 * 60 * minute);
    const hour = jst.getUTCHours();
    const month = jst.getUTCMonth() + 1;
    const day = `${jst.getUTCFullYear()}-${pad(month)}-${pad(jst.getUTCDate())}`;
    const weekday = '日月火水木金土'[jst.getUTCDay()];
    const phase =
      hour < 5 || hour >= 19 ? 'night' : hour < 10 ? 'morning' : hour < 17 ? 'day' : 'evening';
    const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((month % 12) / 3)];
    const data = weather?.dataset;
    const hasForecast =
      data?.forecastDate === day &&
      data.forecastSummary &&
      now >= Number(data.forecastIssued) &&
      now < Number(data.forecastUntil);
    const observed = Number(data?.observedAt);
    const hasObservation = now >= observed && now < Number(data?.observationUntil);
    scene.dataset.phase = phase;
    scene.dataset.season = season;
    scene.dataset.weather = hasForecast
      ? (weatherTones[data.forecastWeather] ?? 'unknown')
      : 'unknown';
    date.textContent = `${day.replaceAll('-', '/')} (${weekday}) · ${seasonNames[season]} · JST`;
    clock.textContent = jstClock.format(now);
    reading.textContent = hasObservation
      ? `大阪 ${data.observedTemperature} ℃（${jstObservationTime.format(observed)} 観測）`
      : '大阪の現在気温：未確認';
    forecast.textContent = hasForecast
      ? '気象庁・大阪の予報：' + data.forecastSummary
      : '大阪の予報：未確認';
    showReaction(jst, phase, hasObservation, worldComment(day));
    timer = setTimeout(update, minute - (now % minute));
  }

  const observer = new MutationObserver(update);
  observer.observe(home, { attributes: true, attributeFilter: ['hidden'] });
  if (weather) observer.observe(weather, { attributes: true });
  if (changes) observer.observe(changes, { childList: true });
  window.addEventListener('storage', (event) => {
    if (event.key === snapshotKey || event.key === null) update();
  });
  document.addEventListener('visibilitychange', update);
  matchMedia(motionPreference).addEventListener('change', (event) => {
    if (event.matches) animation?.cancel();
  });
  update();
})();
