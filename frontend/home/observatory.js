/* HOME presentation reuses the startup weather feed and the saved world comparison. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const startup = document.getElementById('storageStartup');
  const weather = document.getElementById('startupWeather');
  const changes = document.getElementById('homeChanges');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const art = window.NexusCharacterArt;
  if (!art) return;
  const guides = {
    asto: { comment: '今夜の空には、どんな星が見えるかな？', lift: 5, tilt: -2 },
    terra: { comment: '地図を広げて、地形と観測値を見比べてみよう。', lift: 2, tilt: 3 },
    meteo: { comment: '雲の形から、空の変化を探してみよう。', lift: 7, tilt: -3 },
    labo: {
      comment: '昨日と今日のデータ、何が変わったか調べてみよう。',
      lift: 3,
      tilt: -4,
    },
    rio: {
      comment: '雨のあとの川はどう変わるかな？ 水位を追ってみよう。',
      lift: 3,
      tilt: 4,
    },
    infra: {
      comment: '身近な橋にも学びのヒント。今日は仕組みに注目しよう。',
      lift: 2,
      tilt: 1,
    },
  };
  const motionPreference = '(prefers-reduced-motion: reduce)';
  const scene = document.createElement('section');
  scene.id = 'nx-observatory';
  scene.setAttribute('aria-labelledby', 'nx-observatory-title');
  scene.innerHTML = `<div class="nx-observatory-stage">
      <div class="nx-observatory-copy">
        <h2 id="nx-observatory-title">観測研究所</h2>
        <div class="nx-greeting"><b></b><strong></strong><span></span></div>
      </div>
      <div class="nx-observatory-guide">
        <button class="nx-guide" type="button" aria-haspopup="dialog" aria-label="キャラクター紹介 — 公式キャラクターの表情を見る" aria-describedby="nx-guide-quote">
          <span class="nx-guide-face" aria-hidden="true"></span>
          <span id="nx-guide-quote" class="nx-guide-quote"></span>
          <span class="nx-guide-label">キャラクター紹介 <span aria-hidden="true">↗</span></span>
        </button>
      </div>
    </div>
    <dl class="nx-observatory-readouts">
      <div class="nx-clock"><dt>現在時刻</dt><dd><strong></strong><span></span></dd></div>
      <div class="nx-weather-reading"><dt>大阪の天気</dt><dd><strong></strong><small></small></dd></div>
      <div class="nx-world-reading"><dt>世界観測</dt><dd><strong></strong><small hidden></small></dd></div>
    </dl>`;
  nav.before(scene);
  const face = scene.querySelector('.nx-guide-face');
  const guideQuote = scene.querySelector('.nx-guide-quote');
  const speaker = scene.querySelector('.nx-greeting b');
  const trigger = scene.querySelector('.nx-guide');
  trigger.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.id = 'nx-character-gallery';
    dialog.setAttribute('aria-labelledby', 'nx-character-title');
    dialog.innerHTML = `<h2 id="nx-character-title">公式キャラクターの表情</h2>
      <label>キャラクター <select data-character autofocus></select></label>
      <label>表情 <select data-expression></select></label>
      <p data-profile></p>
      <div class="nx-character-preview" aria-hidden="true"></div>
      <p role="status"></p>
      <form method="dialog"><button type="submit">閉じる</button></form>`;
    const character = dialog.querySelector('[data-character]');
    const expression = dialog.querySelector('[data-expression]');
    const preview = dialog.querySelector('.nx-character-preview');
    const status = dialog.querySelector('[role="status"]');
    for (const { id, name } of art.characters) character.add(new Option(name, id));
    character.value = art.dailyCharacter(Date.now()).id;

    function showExpression() {
      art.render(preview, character.value, expression.value, (text) => {
        status.textContent = text;
      });
    }

    function showCharacter() {
      const selected = art.characters.find(({ id }) => id === character.value);
      const role = selected.id === 'labo' ? '観測研究所の案内役。' : '';
      dialog.querySelector('[data-profile]').textContent = role + '「' + selected.quote + '」';
      expression.replaceChildren(
        ...Object.entries(art.expressions).map(([key, label]) => {
          const suffix = selected.images[key] ? '' : '（未制作）';
          return new Option(label + suffix, key);
        }),
      );
      expression.value = 'neutral';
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
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('.nx-clock strong');
  const reading = scene.querySelector('.nx-weather-reading strong');
  const greeting = scene.querySelector('.nx-greeting strong');
  const guideComment = scene.querySelector('.nx-greeting span');
  const forecast = scene.querySelector('.nx-weather-reading small');
  const world = scene.querySelector('.nx-world-reading strong');
  const worldSource = scene.querySelector('.nx-world-reading small');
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

  function showReaction(now, phase, hasObservation) {
    const character = art.dailyCharacter(now);
    const guide = guides[character.id];
    const night = phase === 'night';
    let comment = guide.comment;
    if (character.id === 'meteo' && hasObservation) {
      comment = '大阪の観測値が届いたよ。予報と見比べてみよう。';
    }
    if (character.id === 'asto' && !night && phase !== 'evening') {
      comment = '今夜の星空に向けて、星図で方角を調べてみよう。';
    }
    const intensity = night && character.id !== 'asto' ? 'soft' : 'bright';
    const emotion = intensity === 'soft' ? 'calm' : 'curious';
    const reaction = `${character.id}:${phase}:${comment}`;
    if (reaction === lastReaction) return;
    if (face.dataset.character !== character.id) {
      face.dataset.character = character.id;
      art.render(face, character.id, 'portrait');
      guideQuote.textContent = `「${character.quote}」`;
    }
    lastReaction = reaction;

    speaker.textContent = character.name;
    greeting.textContent = greetings[phase];
    guideComment.textContent = comment;
    scene.dataset.emotion = emotion;
    scene.dataset.intensity = intensity;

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
      return ['今日の比較は未確認', ''];
    if (!snapshot.items.length) return ['今日の保存分に急変項目なし', ''];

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
      ? [
          `${item.metricName} ${item.text}`,
          `保存分 · ${item.location}・${item.dataType} · ${item.comparisonDate}比 · ${item.source}`,
        ]
      : ['今日の比較は未確認', ''];
  }

  function update() {
    clearTimeout(timer);
    if (home.hidden) document.getElementById('nx-character-gallery')?.close();
    if (home.hidden || document.hidden || (startup && !startup.hidden)) {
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
      ? `${data.observedTemperature} ℃（${jstObservationTime.format(observed)} 観測）`
      : '現在気温は未確認';
    forecast.textContent = hasForecast ? '気象庁の予報 · ' + data.forecastSummary : '予報は未確認';
    const [summary, source] = worldComment(day);
    world.textContent = summary;
    worldSource.textContent = source;
    worldSource.hidden = !source;
    showReaction(now, phase, hasObservation);
    timer = setTimeout(update, minute - (now % minute));
  }

  const observer = new MutationObserver(update);
  observer.observe(home, { attributes: true, attributeFilter: ['hidden'] });
  if (startup) observer.observe(startup, { attributes: true, attributeFilter: ['hidden'] });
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
