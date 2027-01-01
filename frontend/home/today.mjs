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

// Precision-first topic rules: specific terms plus a meaningful event, not the page order.
const TOPICS = [
  [
    '宇宙・天文',
    /天文|惑星|小惑星|彗星|恒星|銀河|超新星|宇宙|衛星|探査機|望遠鏡|月面|ブラックホール/,
    'space',
  ],
  ['物理学・化学', /物理|化学|量子|元素|分子|原子|放射線|核融合|核分裂|レーザー|周期表/, 'science'],
  [
    '生物学・自然科学',
    /生物学|遺伝|DNA|ゲノム|細胞|進化|化石|恐竜|地質|微生物|生態|標本|科学/,
    'nature',
  ],
  [
    '医学・医療',
    /医学|医療|ワクチン|治療|手術|抗生物質|ペニシリン|臓器移植|病原体|感染症|病院/,
    'health',
  ],
  [
    '電気・エネルギー',
    /電気|電力|発電|送電|電池|蓄電|電磁|交流|直流|変電|原子炉|太陽光|風力|エネルギー/,
    'energy',
  ],
  [
    '発明・技術革新',
    /発明|技術革新|特許|実用化|蒸気機関|エンジン|電話|無線|印刷機|ロボット|半導体|トランジスタ/,
    'tech',
  ],
  [
    '建築・土木・インフラ',
    /建築|土木|インフラ|上下水道|水道|下水|ダム|トンネル|橋梁|架橋|道路|都市計画|耐震/,
    'infra',
  ],
  [
    'コンピューター・AI',
    /コンピュータ|人工知能|(?:^|[^A-Za-z])AI(?:[^A-Za-z]|$)|インターネット|プログラム|ソフトウェア|電子計算機|マイクロプロセッサ/,
    'tech',
  ],
  [
    '地理・探検・新発見',
    /探検|南極|北極|大陸|地図|航海|遠征|島を発見|登頂|地理|新大陸|海底探査/,
    'earth',
  ],
  [
    '自然災害・環境',
    /地震|津波|噴火|台風|洪水|気候|環境|公害|温暖化|自然災害|地滑り|絶滅危惧|自然保護/,
    'earth',
  ],
  [
    '交通・鉄道・航空',
    /鉄道|新幹線|地下鉄|航空|飛行機|飛行船|空港|列車|自動車|旅客機|高速道路|航路|初飛行/,
    'travel',
  ],
  [
    '建造物・施設の完成',
    /建造物|建築物|高層ビル|タワー|施設|博物館|美術館|図書館|水族館|植物園|研究所|大橋|灯台|競技場|ビル|駅舎/,
    'infra',
  ],
  [
    '料理・食文化',
    /料理|食文化|食品|食材|調理|レシピ|食事|即席麺|ラーメン|カレー|寿司|パン|菓子|醸造|発酵/,
    'food',
  ],
  [
    '動物・植物',
    /動物|植物|野鳥|鳥類|哺乳類|爬虫類|魚類|昆虫|クジラ|パンダ|桜|動物園|新種|品種/,
    'nature',
  ],
  ['祝日・記念日', /記念日|祝日|国際デー|世界.+の日|国際.+の日|の日(?:（|$)/, 'calendar'],
  [
    '珍事件・面白い雑学',
    /珍事件|珍現象|珍しい|世界記録|ギネス|史上初|世界初|史上最|世界最/,
    'spark',
  ],
  [
    '経済・産業',
    /経済|産業|工業|製造|通貨|紙幣|貨幣|証券取引所|金融|貿易|中央銀行|量産|市場|新製品/,
    'economy',
  ],
  [
    '法律・政治・行政',
    /法律|法案|法令|憲法|条例|条約|行政|地方自治|制度改革|選挙制度|国民投票|省庁|施行|法改正/,
    'civic',
  ],
];
const EVENT_SIGNAL =
  /発見|発明|開発|実験|試験|観測|解明|発表|完成|竣工|開通|開業|開館|開設|創設|設立|開場|就航|飛行|打ち上げ|着陸|到達|登頂|発生|噴火|襲来|導入|制定|公布|施行|採択|成立|発効|発売|販売開始|製造開始|稼働|運転開始|供用開始|初めて|史上初|世界初|世界記録|認定|保護|指定/;
const MILESTONE = /世界初|史上初|初めて|初の|発見|発明|解明|実用化|世界記録|制定|完成|開通|着陸/;
const LOW_INTEREST =
  /即位|退位|戴冠|教皇|法王|皇帝|王位継承|生誕|死去|没年|歳旦祭|修正会|命日|忌日|テロ|銃撃|襲撃|虐殺/;

export function classifyFact(value, section = 'history') {
  if (
    typeof value !== 'string' ||
    value.length < 5 ||
    value.length > 180 ||
    /[{}<>\[\]]/.test(value)
  )
    return null;
  const normalized = value.normalize('NFKC');
  if (LOW_INTEREST.test(normalized)) return null;
  const anniversary = section === 'anniversaries';
  if (!anniversary && !EVENT_SIGNAL.test(normalized)) return null;
  const matches = TOPICS.filter(
    ([label, pattern]) => pattern.test(normalized) && (anniversary || label !== '祝日・記念日'),
  );
  const broad = ['発明・技術革新', '祝日・記念日', '珍事件・面白い雑学'];
  const match = matches.find(([label]) => !broad.includes(label)) ?? matches[0];
  if (!match) return null;
  if (match[0] === '祝日・記念日' && !/記念日|国際デー|世界.+の日|国際.+の日/.test(normalized))
    return null;
  const [label, , icon] = match;
  // Prefer specific subjects and more significant milestones to generic anniversaries.
  const score = (label === '祝日・記念日' ? 2 : 4) + (MILESTONE.test(normalized) ? 3 : 0);
  return { text: value, label, icon, score, anniversary };
}

export function selectFacts(sections, holiday = null) {
  const facts = [];
  const seen = new Set();
  for (const section of ['history', 'anniversaries']) {
    for (const value of sections?.[section] ?? []) {
      const fact = classifyFact(value, section);
      if (!fact) continue;
      const key = value.normalize('NFKC').replace(/[\s　。．、,]/g, '');
      // Holiday is already shown in the authoritative calendar banner.
      if (holiday && section === 'anniversaries' && value.startsWith(holiday)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      facts.push(fact);
    }
  }
  facts.sort((a, b) => b.score - a.score);
  // Avoid a single subject dominating the initial shortlist.
  const shortlist = [];
  const remaining = [];
  const counts = new Map();
  for (const fact of facts) {
    const count = counts.get(fact.label) ?? 0;
    if (count < 2) {
      shortlist.push(fact);
      counts.set(fact.label, count + 1);
    } else {
      remaining.push(fact);
    }
  }
  return [...shortlist, ...remaining].slice(0, 12);
}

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
    // Keep a bounded public-text cache; scan past the first entries.
    if (sections[section].length < 3 || (section !== 'birthdays' && classifyFact(value, section)))
      sections[section].push(value);
    if (
      section === 'history' &&
      /科学|宇宙|電気|発明|物理|化学|工学|観測|天文|技術|発見/.test(value) &&
      sections.science.length < 2
    )
      sections.science.push(value);
  }
  // Keep the most relevant entries if an unusually long page exceeds the cache limit.
  for (const key of ['history', 'anniversaries']) {
    const first = sections[key].slice(0, 3);
    const rest = sections[key].slice(3);
    rest.sort((a, b) => classifyFact(b, key).score - classifyFact(a, key).score);
    sections[key] = [...first, ...rest.slice(0, 197)];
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
const ICONS = {
  calendar:
    '<rect x="5" y="8" width="30" height="27" rx="5" fill="#f5ede0"/><path d="M5 14h30v-3a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3z" fill="#d76555"/><path d="M12 5v7M28 5v7" stroke="#495468" stroke-width="3" stroke-linecap="round"/><path d="m15 24 4 4 8-9" fill="none" stroke="#3c937d" stroke-width="3" stroke-linecap="round"/>',
  newyear:
    '<circle cx="20" cy="13" r="9" fill="#dc7259"/><path d="M2 34 18 10l22 24Z" fill="#648fa9"/><path d="m11 22 7-12 11 12-5-2-5 3-4-3Z" fill="#fff7e7"/><path d="M4 35h32" stroke="#d2a65d" stroke-width="3" stroke-linecap="round"/>',
  sea: '<circle cx="28" cy="11" r="6" fill="#f0be64"/><path d="M3 24q8-10 17 0t17 0v8H3Z" fill="#5da6c3"/><path d="M3 31q8-9 17 0t17 0" fill="none" stroke="#286b99" stroke-width="4" stroke-linecap="round"/>',
  mountain:
    '<path d="m2 34 14-24 10 16 5-9 8 17Z" fill="#5c9d83"/><path d="m10 20 6-10 6 10-6-3Z" fill="#e7eee9"/><circle cx="30" cy="8" r="5" fill="#e5af60"/>',
  nature:
    '<path d="M20 34V19" stroke="#67523c" stroke-width="3" stroke-linecap="round"/><path d="M20 24C6 25 5 10 7 8c11 0 15 6 13 16ZM20 21C20 8 33 4 35 7c1 12-5 17-15 14Z" fill="#70ad79"/>',
  children:
    '<path d="M8 6v30" stroke="#66584c" stroke-width="3"/><path d="M10 8h25l-6 7 6 7H10Z" fill="#d16f5d"/><circle cx="15" cy="15" r="2.5" fill="#fff6de"/><path d="M10 25h18l-4 5 4 5H10Z" fill="#71a5c9"/>',
  book: '<path d="M20 11q-7-6-16-4v25q9-2 16 4 7-6 16-4V7q-9-2-16 4Z" fill="#d4a765"/><path d="M20 11v25M8 15l8 3m-8 3 8 3m8-6 8-3m-8 9 8-3" fill="none" stroke="#fff3da" stroke-width="2" stroke-linecap="round"/>',
  spring:
    '<path d="M20 33v-7" stroke="#78a578" stroke-width="3"/><g fill="#d68b9b"><ellipse cx="20" cy="11" rx="6" ry="9"/><ellipse cx="29" cy="18" rx="8" ry="6"/><ellipse cx="25" cy="27" rx="6" ry="8"/><ellipse cx="12" cy="24" rx="7" ry="6"/><ellipse cx="11" cy="14" rx="7" ry="6"/></g><circle cx="20" cy="19" r="5" fill="#eec673"/>',
  autumn:
    '<path d="M20 36V21" stroke="#826044" stroke-width="2"/><path d="M20 3l5 10 9-4-3 10 7 5-15 7-3-7-3 7-15-7 7-5-3-10 9 4Z" fill="#c98043"/>',
  flag: '<path d="M8 5v30" stroke="#657287" stroke-width="3" stroke-linecap="round"/><rect x="10" y="7" width="25" height="18" rx="2" fill="#f8f5e9"/><circle cx="22.5" cy="16" r="5.5" fill="#ce6758"/>',
  adult:
    '<path d="m4 15 16-8 16 8-16 8Z" fill="#678ca8"/><path d="M10 19v9q10 8 20 0v-9" fill="#536d88"/><path d="M35 15v12" stroke="#d6a75c" stroke-width="2"/>',
  heart:
    '<path d="M20 33 5 18C-1 6 12 3 20 13 28 3 41 6 35 18Z" fill="#cb7984"/><path d="m13 20 4 4 9-10" fill="none" stroke="#fff5e9" stroke-width="2.5" stroke-linecap="round"/>',
  sport:
    '<circle cx="23" cy="8" r="4" fill="#d7985d"/><path d="m20 14 6 7 9-3m-14-4-8 9-9 1m17-10-2 12-8 9m8-9 10 8" fill="none" stroke="#609d87" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  work: '<rect x="6" y="14" width="28" height="20" rx="4" fill="#c3905c"/><path d="M14 14V9h12v5" fill="none" stroke="#657287" stroke-width="3"/><path d="M6 23h28" stroke="#f3d2a7" stroke-width="3"/><rect x="17" y="21" width="6" height="5" rx="1" fill="#657287"/>',
  rest: '<path d="M4 25h32v9H4Z" fill="#7fa6bc"/><path d="M7 9v24M34 21v12" stroke="#52677c" stroke-width="4" stroke-linecap="round"/><rect x="10" y="16" width="10" height="8" rx="3" fill="#e6e9e1"/><path d="M20 16h12v10H20Z" fill="#89b4a2"/>',
};
export function calendarIcon(holiday, date) {
  const special = {
    元日: 'newyear',
    成人の日: 'adult',
    建国記念の日: 'flag',
    天皇誕生日: 'flag',
    昭和の日: 'flag',
    敬老の日: 'heart',
    スポーツの日: 'sport',
    勤労感謝の日: 'work',
    海の日: 'sea',
    山の日: 'mountain',
    みどりの日: 'nature',
    こどもの日: 'children',
    文化の日: 'book',
    憲法記念日: 'book',
    春分の日: 'spring',
    秋分の日: 'autumn',
    振替休日: 'rest',
    国民の休日: 'rest',
  };
  if (holiday) return special[holiday] ?? 'calendar';
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  return weekday === 0 || weekday === 6 ? 'rest' : 'calendar';
}
function calendarArt(icon) {
  const badge = document.createElement('span');
  badge.className = 'nx-today-art';
  badge.setAttribute('aria-hidden', 'true');
  badge.innerHTML = '<svg viewBox="0 0 40 40" focusable="false">' + ICONS[icon] + '</svg>';
  return badge;
}
const TOPIC_SYMBOL = {
  space: '✦',
  science: '⚗',
  nature: '❋',
  health: '+',
  energy: 'ϟ',
  tech: '⌘',
  infra: '▥',
  earth: '◎',
  travel: '↗',
  food: '♨',
  calendar: '▦',
  spark: '✧',
  economy: '↗',
  civic: '§',
};
// Keep layout and icon artwork in the existing cached module so HOME/SW shared files need no edit.
const TODAY_STYLE = `
#homeTodayFacts { min-width: 0; overflow-wrap: anywhere; }
#homeTodayFacts .nx-today-banner { display:flex; align-items:center; gap:12px; padding:12px; border:1px solid var(--line,#cbd3dc); border-radius:12px; background:var(--field,#f5f7fa); margin:0 0 12px; }
#homeTodayFacts .nx-today-banner[data-special="true"] { background:color-mix(in srgb,var(--chart-warm,#d99b2e) 14%,var(--panel,#fff)); border-color:var(--chart-warm,#d99b2e); }
#homeTodayFacts .nx-today-art { flex:0 0 52px; width:52px;height:52px;padding:6px; border-radius:12px; background:color-mix(in srgb,var(--accent,#087b6d) 12%,var(--panel,#fff)); }
#homeTodayFacts .nx-today-art svg { display:block;width:100%;height:100%; }
#homeTodayFacts .nx-today-banner strong { display:block;font-size:19px;line-height:1.4; }
#homeTodayFacts .nx-today-banner small { display:block;font-size:12px; }
#homeTodayFacts .nx-today-list { display:grid;gap:8px;margin:0;padding:0;list-style:none; }
#homeTodayFacts .nx-today-item { display:grid;grid-template-columns:30px minmax(0,1fr); gap:9px; padding:9px 10px;border:1px solid var(--line,#cbd3dc); border-radius:9px; background:var(--field,#f5f7fa); }
#homeTodayFacts .nx-today-symbol { display:grid;place-items:center;align-self:start; width:30px;height:30px;border-radius:8px; background:var(--active-bg,#e4efed);color:var(--accent,#087b6d);font-size:20px;font-weight:600; }
#homeTodayFacts .nx-today-meta { color:var(--accent,#087b6d);font-size:11px;font-weight:700;margin-bottom:3px; }
#homeTodayFacts .nx-today-text { line-height:1.6;font-size:13px; }
#homeTodayFacts .nx-today-more { margin-top:8px;font-size:12px; }
#homeTodayFacts .nx-today-more summary { margin-bottom:8px; cursor:pointer; }
#homeTodayFacts .nx-today-footer { display:flex;flex-wrap:wrap;align-items:center;gap:6px; }
#homeTodayFacts .nx-today-footer p { flex:1 1 160px;margin:0; }
`;

function start() {
  const station = document.querySelector('#homePane .home-station');
  if (!station || document.getElementById('homeTodayFacts')) return;
  const card = document.createElement('section');
  card.className = 'card';
  card.id = 'homeTodayFacts';
  card.innerHTML =
    '<h2>今日は何の日？</h2><div data-holiday class="nx-today-banner"></div><div data-facts></div><p data-info class="muted" role="status"></p><div class="nx-today-footer"><p data-source class="muted"></p><button data-retry type="button" class="small">参考情報を再取得</button></div>';
  const style = document.createElement('style');
  style.textContent = TODAY_STYLE;
  card.append(style);
  station.prepend(card);
  const find = (name) => card.querySelector('[data-' + name + ']');
  let activeDate = '';
  let inFlight = false;
  let lastAttempt = '';
  function render(date, entry) {
    if (date !== todayDate()) return;
    const holiday = holidayFor(date);
    const dateBox = find('holiday');
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    dateBox.dataset.special = String(Boolean(holiday || weekend));
    const dateText = document.createElement('div');
    const day = document.createElement('small');
    day.textContent =
      holiday || weekend
        ? dayTitle(date) + '（' + '日月火水木金土'[weekday] + '）'
        : '日月火水木金土'[weekday] + '曜日';
    const title = document.createElement('strong');
    title.textContent = holiday || (weekend ? '週末' : dayTitle(date));
    dateText.append(day, title);
    if (holiday) dateText.append(sourceLink(HOLIDAY_SOURCE, '内閣府 · 祝日・休日'));
    dateBox.replaceChildren(calendarArt(calendarIcon(holiday, date)), dateText);
    const output = find('facts');
    output.replaceChildren();
    const sections = entry?.sections;
    const facts = selectFacts(sections, holiday);
    function factList(items) {
      const list = document.createElement('ul');
      list.className = 'nx-today-list';
      for (const fact of items) {
        const item = document.createElement('li');
        item.className = 'nx-today-item';
        const symbol = document.createElement('span');
        symbol.className = 'nx-today-symbol';
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = TOPIC_SYMBOL[fact.icon];
        const body = document.createElement('div');
        const meta = document.createElement('div');
        meta.className = 'nx-today-meta';
        const year = /^((?:紀元前)?[0-9０-９]{1,5}年)\s*[-–—－]\s*/.exec(fact.text);
        meta.textContent = fact.label + (year ? ' · ' + year[1] : '');
        const text = document.createElement('div');
        text.className = 'nx-today-text';
        text.textContent = year ? fact.text.slice(year[0].length) : fact.text;
        body.append(meta, text);
        item.append(symbol, body);
        list.append(item);
      }
      return list;
    }
    if (facts.length) {
      output.append(factList(facts.slice(0, 4)));
      if (facts.length > 4) {
        const more = document.createElement('details');
        more.className = 'nx-today-more';
        const summary = document.createElement('summary');
        summary.textContent = 'ほかの話題を見る（' + (facts.length - 4) + '件）';
        more.append(summary, factList(facts.slice(4)));
        output.append(more);
      }
    }
    const revision = Number(entry?.revision);
    const url =
      Number.isSafeInteger(revision) && revision > 0
        ? 'https://ja.wikipedia.org/w/index.php?oldid=' + revision
        : 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(dayTitle(date));
    const foot = find('source');
    foot.replaceChildren(
      sourceLink(url, 'Wikipedia 当日ページ'),
      ' ／ 参考情報（原典未照合・整形抜粋）・',
      sourceLink(LICENSE, 'CC BY-SA 4.0'),
    );
    find('info').textContent = !sections
      ? '日付別の参考情報を取得できていません。'
      : !entry.selectionVersion
        ? '以前の取得内容から選別しました。全候補を選別するには再取得してください。'
        : facts.length
          ? ''
          : '今日の選別条件に合う参考情報はありません。';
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
        selectionVersion: 1,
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
