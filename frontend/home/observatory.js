/* HOME presentation reuses the startup weather feed and the saved world comparison. */
(() => {
  const nav = document.getElementById('studyModes');
  const home = document.getElementById('homePane');
  const weather = document.getElementById('startupWeather');
  const changes = document.getElementById('homeChanges');
  if (!nav || !home || document.getElementById('nx-observatory')) return;

  const scene = document.createElement('div');
  scene.id = 'nx-observatory';
  scene.innerHTML = `<img class="nx-labo" src="assets/startup/labo.webp" alt="" decoding="async">
    <div class="nx-greeting"><b>ラボ</b><strong></strong><span></span><small></small></div>
    <div class="nx-clock"><span></span><strong></strong><small></small></div>`;
  nav.before(scene);
  const date = scene.querySelector('.nx-clock span');
  const clock = scene.querySelector('.nx-clock strong');
  const reading = scene.querySelector('.nx-clock small');
  const greeting = scene.querySelector('.nx-greeting strong');
  const forecast = scene.querySelector('.nx-greeting span');
  const world = scene.querySelector('.nx-greeting small');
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
    if (home.hidden || document.hidden) return;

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
    greeting.textContent = greetings[phase];
    forecast.textContent =
      hasForecast && data.forecastSummary
        ? '気象庁・大阪の予報：' + data.forecastSummary
        : '大阪の予報：未確認';
    world.textContent = worldComment(day);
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
  update();
})();
