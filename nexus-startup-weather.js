/* Public JMA forecasts and AMeDAS observations for the startup screen. */
(() => {
  const panel = document.getElementById('startupWeather');
  if (!panel) return;
  const JMA = 'https://www.jma.go.jp/bosai/';
  const OSAKA_PREFECTURE = '270000';
  const OSAKA_STATION = '62078'; // Osaka AMeDAS, also used by jma_temperature_live.py.
  const MINUTE = 60000;
  const DAY = 24 * 60 * MINUTE;
  const OBSERVATION_AGE = 40 * MINUTE;
  const JST = 'Asia/Tokyo';
  const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: JST });
  const clock = new Intl.DateTimeFormat('ja-JP', {
    timeZone: JST,
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const icons = { 1: '☀️', 2: '☁️', 3: '☔', 4: '❄️' };
  const hours = ['00–06', '06–12', '12–18', '18–24'];
  const missing = '未提供';

  function number(value) {
    return /^-?\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value)) ? Number(value) : null;
  }

  function percent(value) {
    const parsed = number(value);
    return parsed !== null && parsed >= 0 && parsed <= 100 ? parsed : null;
  }

  function isFresh(timestamp, now, age) {
    return now >= timestamp && now - timestamp < age;
  }

  function entries(report, code, field, day) {
    if (!Array.isArray(report?.timeSeries)) return [];
    for (const series of report.timeSeries) {
      if (!Array.isArray(series?.areas) || !Array.isArray(series.timeDefines)) continue;
      const area = series.areas.find((candidate) => candidate?.area?.code === code);
      if (!Array.isArray(area?.[field])) continue;
      return series.timeDefines.flatMap((time, index) => {
        const timestamp = Date.parse(time);
        return Number.isFinite(timestamp) && calendar.format(timestamp) === day
          ? [{ time: clock.format(timestamp).slice(-5), value: area[field][index] }]
          : [];
      });
    }
    return [];
  }

  function forecastForDay(short, weekly, day) {
    const get = (field, code = OSAKA_PREFECTURE) => entries(short, code, field, day);
    const week = (field, code = OSAKA_PREFECTURE) => entries(weekly, code, field, day)[0]?.value;
    const timedTemp = (time) =>
      number(get('temps', OSAKA_STATION).find((entry) => entry.time === time)?.value);
    const periods = get('pops');
    const pops = hours.map((hour) =>
      percent(periods.find((entry) => entry.time === hour.slice(0, 2) + ':00')?.value),
    );
    const code = get('weatherCodes')[0]?.value ?? week('weatherCodes');
    const summary = get('weathers')[0]?.value;
    const weather = /^\d{3}$/.test(code) ? String(code)[0] : '';
    return {
      date: day,
      weather,
      icon: icons[weather],
      summary: typeof summary === 'string' ? summary.trim() : '',
      // JMA publishes the daily low at 00:00 and high at 09:00 in the short forecast.
      high: timedTemp('09:00') ?? number(week('tempsMax', OSAKA_STATION)),
      low: timedTemp('00:00') ?? number(week('tempsMin', OSAKA_STATION)),
      pops,
      dailyPop: percent(week('pops')),
    };
  }

  function parseForecast(raw, now) {
    if (!Array.isArray(raw)) return null;
    const [short, weekly] = raw;
    const issued = Date.parse(short?.reportDatetime);
    if (!isFresh(issued, now, DAY)) return null;
    // The card shows one issuance. Combine forecasts only for the same issuance.
    const matchingWeek = Date.parse(weekly?.reportDatetime) === issued ? weekly : null;
    return {
      issued,
      days: [0, DAY].map((offset) =>
        forecastForDay(short, matchingWeek, calendar.format(now + offset)),
      ),
    };
  }

  async function request(url, bodyType) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(JMA + url, {
        signal: controller.signal,
        credentials: 'omit',
        priority: 'low',
      });
      if (!response.ok) throw new Error('JMA request failed');
      return await response[bodyType]();
    } finally {
      clearTimeout(timeout);
    }
  }

  async function requestObservation() {
    const base = 'amedas/data/';
    const latest = (await request(base + 'latest_time.txt', 'text')).trim();
    const match = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)\+09:00$/.exec(latest);
    if (!match || !isFresh(Date.parse(latest), Date.now(), OBSERVATION_AGE)) return null;
    const [, year, month, day, hour, minute, second] = match;
    const date = year + month + day;
    const block = String(Math.floor(Number(hour) / 3) * 3).padStart(2, '0');
    const readings = await request(base + `point/${OSAKA_STATION}/${date}_${block}.json`, 'json');
    const temp = readings?.[date + hour + minute + second]?.temp;
    // Quality 0 is a normal observation. Other flags and nulls are unavailable.
    return temp?.[1] === 0 && Number.isFinite(temp[0])
      ? { temperature: temp[0], observed: Date.parse(latest) }
      : null;
  }

  function readCache(key, ttl) {
    try {
      const entry = JSON.parse(localStorage.getItem(key));
      if (isFresh(entry?.saved, Date.now(), ttl)) return entry.data;
    } catch {
      // Storage may be disabled or cleared independently of app data.
    }
    return null;
  }

  async function load(kind, ttl, parse, retrieve, render) {
    const key = 'nexus-startup-weather-v1-' + kind;
    const cached = parse(readCache(key, ttl), Date.now());
    if (cached) {
      render(cached);
      return;
    }
    try {
      const data = await retrieve();
      const now = Date.now();
      const result = parse(data, now);
      if (result) {
        try {
          localStorage.setItem(key, JSON.stringify({ saved: now, data }));
        } catch {
          // A storage error does not discard the newly fetched weather.
        }
      }
      render(result);
    } catch {
      render(null);
    }
  }

  function temperature(value) {
    return value == null ? missing : value + ' ℃';
  }

  function showForecast(forecast) {
    // Publish the same validated issuance for the HOME presentation.
    const today = forecast?.days[0];
    panel.dataset.forecastDate = today?.date ?? '';
    panel.dataset.forecastWeather = today?.weather ?? '';
    panel.dataset.forecastSummary = today?.summary ?? '';
    panel.dataset.forecastIssued = forecast?.issued ?? '';
    panel.dataset.forecastUntil = forecast ? forecast.issued + DAY : '';
    const source = panel.querySelector('[data-weather-issued]');
    source.textContent = forecast
      ? clock.format(forecast.issued) + ' 発表'
      : '予報を取得できません';
    const now = Date.now();
    panel.querySelectorAll('[data-weather-day]').forEach((card, index) => {
      const day = forecast?.days[index];
      const label = index === 0 ? '今日' : '明日';
      card.querySelector('strong').textContent =
        label +
        ' ' +
        calendar
          .format(now + index * DAY)
          .slice(5)
          .replace('-', '/');
      card.querySelector('[data-weather-icon]').textContent = day?.icon ?? '–';
      card.querySelector('[data-weather-summary]').textContent = day?.summary || missing;
      card.querySelector('[data-weather-temperatures]').textContent =
        '最高 ' + temperature(day?.high) + ' ／ 最低 ' + temperature(day?.low);
      const pop = card.querySelector('[data-weather-pop]');
      if (day?.pops.some((value) => value !== null)) {
        const slots = day.pops.map((value, index) => {
          const slot = document.createElement('span');
          slot.textContent = hours[index] + '時 ' + (value === null ? '–' : value + '%');
          return slot;
        });
        pop.replaceChildren('降水確率 ', ...slots);
      } else {
        pop.textContent =
          day?.dailyPop != null ? '日降水確率 ' + day.dailyPop + '%' : '降水確率 ' + missing;
      }
    });
  }

  void load(
    'forecast',
    15 * MINUTE,
    parseForecast,
    () => request('forecast/data/forecast/' + OSAKA_PREFECTURE + '.json', 'json'),
    showForecast,
  );
  void load(
    'observation',
    5 * MINUTE,
    (data, now) =>
      Number.isFinite(data?.temperature) && isFresh(data.observed, now, OBSERVATION_AGE)
        ? data
        : null,
    requestObservation,
    (data) => {
      panel.dataset.observedAt = data?.observed ?? '';
      panel.dataset.observedTemperature = data?.temperature ?? '';
      panel.dataset.observationUntil = data ? data.observed + OBSERVATION_AGE : '';
      panel.querySelector('[data-weather-current]').textContent = data
        ? '現在 ' + temperature(data.temperature) + '（' + clock.format(data.observed) + ' 観測）'
        : '現在気温 取得できません';
    },
  );
})();
