// Date-indexed public information. Government holidays and Wikipedia references are distinguished.
const HOLIDAY_SOURCE = 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html';
const LICENSE = 'https://creativecommons.org/licenses/by-sa/4.0/';
const CACHE_KEY = 'nexus.home.today.v1';
const ATTEMPT_KEY = 'nexus.home.today.attempt.v1';
const HOLIDAYS = {
  2026: {
    '01-01': '元日',
    '01-12': '成人の日',
    '02-11': '建国記念の日',
    '02-23': '天皇誕生日',
    '03-20': '春分の日',
    '04-29': '昭和の日',
    '05-03': '憲法記念日',
    '05-04': 'みどりの日',
    '05-05': 'こどもの日',
    '05-06': '振替休日',
    '07-20': '海の日',
    '08-11': '山の日',
    '09-21': '敬老の日',
    '09-22': '国民の休日',
    '09-23': '秋分の日',
    '10-12': 'スポーツの日',
    '11-03': '文化の日',
    '11-23': '勤労感謝の日',
  },
  2027: {
    '01-01': '元日',
    '01-11': '成人の日',
    '02-11': '建国記念の日',
    '02-23': '天皇誕生日',
    '03-21': '春分の日',
    '03-22': '振替休日',
    '04-29': '昭和の日',
    '05-03': '憲法記念日',
    '05-04': 'みどりの日',
    '05-05': 'こどもの日',
    '07-19': '海の日',
    '08-11': '山の日',
    '09-20': '敬老の日',
    '09-23': '秋分の日',
    '10-11': 'スポーツの日',
    '11-03': '文化の日',
    '11-23': '勤労感謝の日',
  },
};

export function todayDate(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}
export function holidayFor(date) {
  return HOLIDAYS[date.slice(0, 4)]?.[date.slice(5)] ?? null;
}
function dayTitle(date) {
  return Number(date.slice(5, 7)) + '月' + Number(date.slice(8)) + '日';
}
export function parseDatePage(wikitext) {
  const sections = { history: [], science: [], birthdays: [], anniversaries: [] };
  let section = '';
  for (const line of wikitext.split(/\r?\n/)) {
    const heading = /^==\s*([^=]+?)\s*==\s*$/.exec(line);
    if (heading) {
      section = /できごと|出来事/.test(heading[1])
        ? 'history'
        : /誕生日/.test(heading[1])
          ? 'birthdays'
          : /記念日|年中行事/.test(heading[1])
            ? 'anniversaries'
            : '';
      continue;
    }
    if (!section || !/^\*\s+/.test(line)) continue;
    const value = line
      .replace(/^\*\s+/, '')
      .replace(/<ref\b[^>]*>[\s\S]*?<\/ref\s*>|<ref\b[^>]*\/\s*>/gi, '')
      .replace(/\[\[(?:[^\]|]+\|)?([^\]|]+)\]\]/g, '$1')
      .replace(/'{2,5}/g, '')
      .replace(/<!--.*?-->/g, '')
      .trim();
    // Refuse uncertain/complex markup rather than publish malformed text.
    if (/[{}<>\[\]]/.test(value) || value.length < 5 || value.length > 180) continue;
    if (sections[section].length < 3) sections[section].push(value);
    if (
      section === 'history' &&
      /科学|宇宙|電気|発明|物理|化学|工学|観測|天文|技術|発見/.test(value) &&
      sections.science.length < 2
    )
      sections.science.push(value);
  }
  return sections;
}
export function dateRequest(date) {
  const url = new URL('https://ja.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'parse',
    page: dayTitle(date),
    prop: 'wikitext|revid',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  return url.href;
}
function sourceLink(url, label) {
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
function start() {
  const station = document.querySelector('#homePane .home-station');
  if (!station || document.getElementById('homeTodayFacts')) return;
  const card = document.createElement('section');
  card.className = 'card';
  card.id = 'homeTodayFacts';
  card.innerHTML =
    '<h2>今日は何の日？</h2><p data-holiday></p><div data-facts></div><p data-info class="muted" role="status"></p><button data-retry type="button" class="small">参考情報を再取得</button>';
  station.prepend(card);
  const find = (name) => card.querySelector('[data-' + name + ']');
  let activeDate = '';
  let inFlight = false;
  let lastAttempt = '';
  function render(date, entry) {
    if (date !== todayDate()) return;
    const holiday = holidayFor(date);
    const holidayText = dayTitle(date) + (holiday ? ' ・ ' + holiday : '');
    find('holiday').replaceChildren(document.createTextNode(holidayText));
    if (holiday) find('holiday').append(' ／ ', sourceLink(HOLIDAY_SOURCE, '内閣府'));
    const output = find('facts');
    output.replaceChildren();
    const sections = entry?.sections;
    for (const [key, label] of [
      ['anniversaries', '記念日・年中行事'],
      ['history', '歴史'],
      ['science', '科学・技術（語句抽出）'],
      ['birthdays', '誕生日'],
    ]) {
      if (!Array.isArray(sections?.[key]) || !sections[key].length) continue;
      const heading = document.createElement('h3');
      heading.textContent = label;
      const list = document.createElement('ul');
      for (const item of sections[key].slice(0, 3)) {
        if (typeof item !== 'string' || item.length > 180) continue;
        const li = document.createElement('li');
        li.textContent = item;
        list.append(li);
      }
      output.append(heading, list);
    }
    const revision = Number(entry?.revision);
    const url =
      Number.isSafeInteger(revision) && revision > 0
        ? 'https://ja.wikipedia.org/w/index.php?oldid=' + revision
        : 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(dayTitle(date));
    const foot = document.createElement('p');
    foot.className = 'muted';
    foot.append(
      sourceLink(url, 'Wikipedia 当日ページ'),
      ' ／ 参考情報（原典未照合・整形抜粋）・',
      sourceLink(LICENSE, 'CC BY-SA 4.0'),
    );
    output.append(foot);
    find('info').textContent =
      sections && Object.values(sections).some((items) => items.length)
        ? ''
        : '日付別の参考情報を取得できていません。';
  }
  function read(date) {
    try {
      const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
      return entry?.date === date &&
        entry.sections &&
        ['history', 'science', 'birthdays', 'anniversaries'].every(
          (key) =>
            Array.isArray(entry.sections[key]) &&
            entry.sections[key].every((item) => typeof item === 'string' && item.length <= 180),
        )
        ? entry
        : null;
    } catch (_) {
      return null;
    }
  }
  async function refresh(force = false) {
    const date = todayDate();
    if (activeDate !== date) {
      activeDate = date;
      render(date, read(date));
    }
    let attempted = false;
    try {
      attempted = localStorage.getItem(ATTEMPT_KEY) === date;
    } catch (_) {
      /* in-memory guard */
    }
    if (!force && (read(date) || lastAttempt === date || attempted)) return;
    if (!navigator.onLine || inFlight) return;
    lastAttempt = date;
    try {
      localStorage.setItem(ATTEMPT_KEY, date);
    } catch (_) {
      /* in-memory guard */
    }
    inFlight = true;
    find('retry').disabled = true;
    find('info').textContent = '参考情報を取得中…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(dateRequest(date), {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw Error('fetch failed');
      const data = await response.json();
      if (typeof data.parse?.wikitext !== 'string' || data.parse.wikitext.length > 1500000)
        throw Error('invalid response');
      const entry = {
        date,
        revision: data.parse.revid,
        sections: parseDatePage(data.parse.wikitext),
      };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
      } catch (_) {
        /* display even when cache unavailable */
      }
      render(date, entry);
    } catch (_) {
      if (date === todayDate())
        find('info').textContent = '参考情報を取得できません。後から再取得してください。';
    } finally {
      clearTimeout(timer);
      inFlight = false;
      find('retry').disabled = false;
    }
  }
  find('retry').addEventListener('click', () => void refresh(true));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
  window.addEventListener('online', () => void refresh());
  void refresh();
}
if (typeof document !== 'undefined') start();
