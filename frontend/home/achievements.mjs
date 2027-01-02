import { createLedgerRepository, jstDate, timeByDay } from '../study/roadmap-core.mjs';
import { readSteps } from './pedometer.mjs?v=4-phone-delta';

const counts = [
  1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 2000,
];
const days = [1, 2, 3, 5, 7, 10, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000];
const ranks = ['銅', '銀', '金', '白金', '翠玉', '蒼玉', '紅玉', '金剛石', '虹彩', '神話', '伝説'];
const format = (value) => value.toLocaleString('ja-JP');
const unique = (values) => new Set(values).size;
function longest(dates) {
  let best = 0,
    run = 0,
    last;
  for (const date of [...new Set(dates)].sort()) {
    const today = Date.parse(date);
    run = today - last === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    last = today;
  }
  return best;
}

const CHALLENGE_TIERS = [7, 9, 10];

// Exhibition dimensions are fixed across devices; each occupied cell is exclusive.
export const EXHIBITION_COLUMNS = 8;
export const EXHIBITION_ROWS = 6;
export const rarityPoints = (rank) => 2 ** rank;

export function medalFootprint(rank) {
  if (rank >= 10) return [3, 3];
  if (rank >= 9) return [3, 2];
  if (rank >= 7) return [2, 2];
  if (rank >= 4) return [2, 1];
  return [1, 1];
}

export function placeExhibit(layout, owned, id, x, y) {
  const medal = owned.get(id);
  if (!medal || !Number.isInteger(x) || !Number.isInteger(y)) return null;
  const [width, height] = medalFootprint(medal.rank);
  if (x < 0 || y < 0 || x + width > EXHIBITION_COLUMNS || y + height > EXHIBITION_ROWS) return null;
  const others = layout.filter((entry) => entry.id !== id);
  for (const entry of others) {
    const other = owned.get(entry.id);
    if (!other) return null;
    const [w, h] = medalFootprint(other.rank);
    if (x < entry.x + w && x + width > entry.x && y < entry.y + h && y + height > entry.y)
      return null;
  }
  return [...others, { id, x, y }];
}

export function normalizeExhibit(raw, owned) {
  let result = [];
  if (!Array.isArray(raw)) return result;
  for (const entry of raw) {
    if (!entry || result.some((row) => row.id === entry.id)) continue;
    const next = placeExhibit(result, owned, entry.id, entry.x, entry.y);
    if (next) result = next;
  }
  return result;
}

export function recommendedExhibit(owned) {
  let layout = [];
  const ranked = [...owned.values()].sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
  for (const medal of ranked) {
    for (let cell = 0; cell < EXHIBITION_COLUMNS * EXHIBITION_ROWS; cell++) {
      const next = placeExhibit(
        layout,
        owned,
        medal.id,
        cell % EXHIBITION_COLUMNS,
        Math.floor(cell / EXHIBITION_COLUMNS),
      );
      if (next) {
        layout = next;
        break;
      }
    }
  }
  return layout;
}

export function exhibitTotal(layout, owned) {
  return layout.reduce((sum, entry) => sum + rarityPoints(owned.get(entry.id).rank), 0);
}

function challengeMedals(metrics) {
  // Each condition is backed by an existing ledger value, not clicks or guessed data.
  const themes = [
    [
      'time',
      '時を刻む賢者',
      '⌛',
      [
        ['minutes', [30000, 120000, 600000]],
        ['studyDays', [180, 500, 1500]],
      ],
    ],
    [
      'knowledge',
      '知識の大陸',
      '📚',
      [
        ['topics', [1500, 5000, 20000]],
        ['focus25', [150, 365, 1000]],
      ],
    ],
    [
      'fields',
      '万学の航海者',
      '🧭',
      [
        ['qualifications', [3, 5, 10]],
        ['topics', [500, 2000, 10000]],
      ],
    ],
    [
      'months',
      '歳月の灯',
      '🏮',
      [
        ['months', [12, 36, 60]],
        ['studyDays', [150, 500, 1000]],
      ],
    ],
    [
      'seasons',
      '四季の探究者',
      '🍁',
      [
        ['seasons', [30, 90, 250]],
        ['studyDays', [120, 360, 1000]],
      ],
    ],
    [
      'forest',
      '千年樹の守護者',
      '🌳',
      [
        ['trees', [100, 500, 2000]],
        ['minutes', [18000, 60000, 180000]],
      ],
    ],
    [
      'craft',
      '森の錬金術師',
      '⚒️',
      [
        ['harvest', [300, 1000, 5000]],
        ['process', [150, 500, 2000]],
        ['recipes', [15, 30, 60]],
      ],
    ],
    [
      'wings',
      '翼の蒐集家',
      '🦅',
      [
        ['variety', [7, 7, 7]],
        ['birds', [150, 500, 2000]],
        ['birdDays', [60, 180, 500]],
      ],
    ],
    [
      'journey',
      '地平線の旅人',
      '🏔️',
      [
        ['steps', [1000000, 5000000, 20000000]],
        ['walk1', [180, 500, 1500]],
      ],
    ],
    [
      'nexus',
      'NEXUSの開拓者',
      '👑',
      [
        ['minutes', [18000, 90000, 300000]],
        ['topics', [1000, 3000, 10000]],
        ['birdDays', [60, 180, 365]],
        ['trees', [50, 300, 1000]],
        ['recipes', [10, 20, 50]],
        ['active', [60, 180, 365]],
      ],
    ],
  ];
  return themes.flatMap(([id, name, icon, rules]) =>
    CHALLENGE_TIERS.map((rank, tier) => {
      const conditions = rules.map(([key, targets]) => ({
        ...metrics.get(key),
        target: targets[tier],
      }));
      const known = conditions.every((condition) => Number.isFinite(condition.value));
      const value = known
        ? Math.floor(100 * Math.min(...conditions.map((c) => Math.min(1, c.value / c.target))))
        : undefined;
      return {
        id: 'challenge-' + id + '-' + rank,
        group: '長期挑戦',
        name,
        icon,
        rank,
        value,
        target: 100,
        unit: '%',
        conditions,
        goal: '全' + conditions.length + '条件を達成',
        praise: '積み重ねた時間と記録が、ひとつの勲章になったね。',
      };
    }),
  );
}

export function medals({
  ledger = {},
  steps = {},
  birds = [],
  completed,
  species = {},
  now = Date.now(),
}) {
  const result = [];
  const metrics = new Map();
  let group, icon;
  function series(id, name, label, unit, value, praise, targets = counts) {
    metrics.set(id, { label, unit, value });
    targets.forEach((target, index) => {
      const rank = Math.floor((index * 10) / targets.length);
      result.push({
        id: id + '-' + target,
        group,
        icon,
        name,
        rank,
        value,
        target,
        praise,
        goal: label + ' ' + format(target) + unit,
        unit,
      });
    });
  }
  const sessions = (ledger.sessions || []).filter(
    (s) => !s.review && s.start < s.end && s.end <= now && Number.isFinite(s.start),
  );
  const study = timeByDay(sessions);
  const dates = [...study.keys()].sort();
  const minutes = [...study.values()].map((ms) => ms / 60000);
  group = '学習';
  icon = '📚';
  series(
    'minutes',
    '時を編む人',
    '累計学習',
    '分',
    Math.floor(minutes.reduce((a, b) => a + b, 0)),
    '自分のために時間をつくれたね。',
    [
      1, 5, 10, 15, 25, 30, 60, 120, 300, 600, 1500, 3000, 6000, 12000, 18000, 30000, 60000, 120000,
      300000, 600000,
    ],
  );
  series(
    'sessions',
    '集中の足あと',
    '学習記録',
    '回',
    sessions.length,
    '取り組んだ時間を記録に残せたね。',
  );
  series('topics', '知識の芽', '学習完了', '件', completed, '理解したことが、またひとつ増えたね。');
  series(
    'studyDays',
    '机に向かう人',
    '学習した日',
    '日',
    dates.length,
    '今日までの一日一日が積み重なったね。',
    days,
  );
  series(
    'streak',
    'つながる灯り',
    '連続学習',
    '日',
    longest(dates),
    '学ぶリズムができてきたね。',
    days.slice(1),
  );
  for (const n of [5, 25, 60])
    series(
      'focus' + n,
      '集中の庭・' + n + '分',
      '一日合計' + n + '分以上学習',
      '日',
      minutes.filter((v) => v >= n).length,
      '自分のペースで学びを深めたね。',
      days,
    );
  series(
    'weekend',
    '休日の探究者',
    '土日に学習',
    '日',
    dates.filter((d) => [0, 6].includes(new Date(d).getUTCDay())).length,
    '週末にも学びの時間を見つけたね。',
    days,
  );
  series(
    'restart',
    'おかえりなさい',
    '7日以上休んで学習を再開',
    '回',
    dates.filter((d, i) => i && Date.parse(d) - Date.parse(dates[i - 1]) >= 8 * 86400000).length,
    'また始められたことが、今日の大きな一歩だよ。',
    [1, 2, 3, 5, 10],
  );
  for (const [id, date, title] of [
    ['year', '01-01', '新年の一歩'],
    ['eve', '12-31', '一年の締めくくり'],
    ['leap', '02-29', '四年に一度の栞'],
  ])
    series(
      id,
      title,
      date.replace('-', '月') + '日に学習',
      '回',
      dates.filter((d) => d.endsWith(date)).length,
      '特別な日に学びの記録を残したね。',
      [1],
    );
  group = '歩数';
  icon = '👣';
  const walk = Object.entries(steps).filter(([date, row]) => date <= jstDate(now) && row.steps > 0);
  series(
    'steps',
    '遥かな道',
    '累計',
    '歩',
    walk.reduce((sum, [, row]) => sum + row.steps, 0),
    'その一歩一歩が、ここまでの道をつくったね。',
    [
      1, 100, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 300000, 500000, 750000,
      1000000, 2000000, 3000000, 5000000, 10000000, 20000000,
    ],
  );
  series(
    'walkRun',
    '散歩のリズム',
    '連続で歩いた日',
    '日',
    longest(walk.map(([d]) => d)),
    '歩いた日がつながったね。',
    days.slice(1),
  );
  for (const n of [1, 1000, 3000, 5000, 10000])
    series(
      'walk' + n,
      '旅のしるし・' + format(n) + '歩',
      '一日' + format(n) + '歩以上',
      '日',
      walk.filter(([, r]) => r.steps >= n).length,
      '歩いた日をちゃんと残せたね。',
      days,
    );
  group = '野鳥';
  icon = '🐦';
  const seen = birds.filter(
    (b) => Object.hasOwn(species, b.species) && Number.isFinite(b.foundAt) && b.foundAt <= now,
  );
  series('birds', '空の観察者', '野鳥発見', '回', seen.length, '小さな訪問者によく気づいたね。');
  series(
    'birdDays',
    '鳥を待つ窓辺',
    '観察した日',
    '日',
    unique(seen.map((b) => jstDate(b.foundAt))),
    '空の仲間との思い出が増えたね。',
    days,
  );
  series(
    'variety',
    '翼の図鑑',
    '発見した野鳥',
    '種',
    unique(seen.map((b) => b.species)),
    '新しい翼に出会えたね。',
    Object.keys(species).map((_, i) => i + 1),
  );
  for (const [id, bird] of Object.entries(species))
    series(
      'bird-' + id,
      bird.name + 'の友だち',
      bird.name + 'を観察',
      '回',
      seen.filter((b) => b.species === id).length,
      'この子に会えた瞬間を大切にしよう。',
      [1, 2, 3, 5, 10, 20, 30, 50, 75, 100],
    );
  group = '森';
  icon = '🌳';
  const forest = ledger.grove?.ecosystem;
  series(
    'trees',
    '森の育て親',
    '育てた木',
    '本',
    forest?.earnedTrees ?? 0,
    '学びの時間が森に育ったね。',
  );
  for (const [type, name, label, praise] of [
    ['harvest', '実りのかご', '収穫', '育てた森から実りを受け取ったね。'],
    ['process', '森の職人', '加工', '素材に新しい使い道を見つけたね。'],
    ['cook', '木もれび食堂', '料理', '森の素材で一皿仕上げたね。'],
  ]) {
    const events = (forest?.events || []).filter((e) => e.type === type && e.at <= now);
    series(type, name, label, '回', events.length, praise);
    if (type === 'cook')
      series(
        'recipes',
        '味の探検家',
        '作ったレシピ',
        '種類',
        unique(events.map((e) => e.recipeId).filter(Boolean)),
        'またひとつ、得意料理が増えたね。',
        [1, 2, 3, 5, 7, 10, 15, 20, 25, 30],
      );
  }
  group = '運動';
  icon = '🏃';
  const workouts = (ledger.groveLog?.workouts || []).filter(
    (w) => Number.isFinite(w.at) && w.at <= now,
  );
  series(
    'exercise',
    'からだの応援団',
    '運動記録',
    '回',
    workouts.length,
    '体を動かしたことを記録できたね。',
  );
  series(
    'active',
    '元気のカレンダー',
    '運動した日',
    '日',
    unique(workouts.map((w) => jstDate(w.at))),
    '自分の体を大切にできたね。',
    days,
  );
  const monthDays = new Map();
  const seasonDays = [0, 0, 0, 0];
  for (const date of dates) {
    const month = date.slice(0, 7);
    monthDays.set(month, (monthDays.get(month) || 0) + 1);
    seasonDays[Math.floor((Number(date.slice(5, 7)) % 12) / 3)]++;
  }
  const qualificationIds = new Set(sessions.map((s) => s.qualification).filter(Boolean));
  metrics.set('qualifications', {
    label: '各10時間以上学習した資格',
    unit: '種類',
    value: [...qualificationIds].filter(
      (id) => [...timeByDay(sessions, id).values()].reduce((sum, ms) => sum + ms, 0) >= 36000000,
    ).length,
  });
  metrics.set('months', {
    label: '月5日以上学習した月',
    unit: 'か月',
    value: [...monthDays.values()].filter((count) => count >= 5).length,
  });
  metrics.set('seasons', {
    label: '春夏秋冬それぞれの累計学習日数',
    unit: '日',
    value: Math.min(...seasonDays),
  });
  return [...result, ...challengeMedals(metrics)];
}

export function setupAwards(element, sightings, species) {
  const storage = createLedgerRepository(window.indexedDB);
  const context = () => window.portalDiscoveryContext?.();
  const gallery = element('dialog', '', 'nx-awards');
  gallery.setAttribute('aria-label', '勲章・実績');
  const detail = element('dialog', '', 'nx-awards nx-award-detail');
  detail.setAttribute('aria-label', '勲章の詳細');
  const toast = element('div', '', 'nx-award-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('popover', 'manual');
  toast.hidden = true;
  document.body.append(gallery, detail, toast);
  let owner,
    items = [],
    earned = {},
    filter = '獲得済み',
    view = 'list',
    editing = false,
    selectedId = '',
    exhibitMessage = '',
    timer,
    delay,
    revision = 0,
    warning = '';
  function button(label, handler) {
    const b = element('button', label);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }
  function badge(m) {
    const mark = element('span', m.icon, 'nx-medallion');
    mark.dataset.rank = m.rank;
    mark.setAttribute('aria-hidden', 'true');
    return mark;
  }
  function hide() {
    clearTimeout(timer);
    if (toast.matches(':popover-open')) toast.hidePopover();
    toast.hidden = true;
    toast.replaceChildren();
  }
  function announce(fresh) {
    hide();
    const m = fresh[0];
    const copy = element('div');
    copy.append(
      element(
        'small',
        '勲章獲得！' + (fresh.length > 1 ? ' ほか' + (fresh.length - 1) + '個' : ''),
      ),
      element('strong', m.name + ' 〔' + ranks[m.rank] + '〕'),
      element('div', m.goal),
      element('div', m.praise),
    );
    toast.append(badge(m), copy, button('閉じる', hide));
    toast.hidden = false;
    toast.showPopover?.();
    timer = setTimeout(hide, 6500);
  }
  const timestamp = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
  const ownedMedals = () =>
    items
      .filter((m) => Object.hasOwn(earned, m.id))
      .sort((a, b) => b.rank - a.rank || earned[b.id] - earned[a.id]);
  const exhibitKey = () => 'nexus.achievements.exhibit.v1:' + encodeURIComponent(owner);
  function dateLabel(m) {
    return earned[m.id] ? timestamp.format(earned[m.id]) + ' JST' : '未獲得';
  }
  function showDetail(m) {
    const mark = badge(m);
    const owned = Object.hasOwn(earned, m.id);
    detail.dataset.rank = m.rank;
    detail.classList.toggle('locked', !owned);
    const title = element('h2', m.name);
    const header = element('header', '', 'nx-award-heading');
    header.append(
      title,
      button('閉じる', () => detail.close()),
    );
    const conditions = element('div', '', 'nx-award-conditions');
    for (const condition of m.conditions || [
      { label: m.goal, value: m.value, target: m.target, unit: m.unit },
    ]) {
      const row = element('div', '', 'nx-award-condition');
      row.append(
        element('strong', m.conditions ? condition.label : m.goal),
        element(
          'span',
          Number.isFinite(condition.value)
            ? format(condition.value) + ' / ' + format(condition.target) + condition.unit
            : '記録を確認中',
        ),
      );
      if (Number.isFinite(condition.value)) {
        const progress = element('progress');
        progress.max = condition.target;
        progress.value = Math.max(0, Math.min(condition.value, condition.target));
        progress.setAttribute('aria-label', condition.label);
        row.append(progress);
      }
      conditions.append(row);
    }
    detail.replaceChildren(
      header,
      mark,
      element('strong', ranks[m.rank] + ' · ' + m.group),
      element('p', owned ? '獲得確認日時：' + dateLabel(m) : '未獲得'),
      element('p', '授与機関：NEXUS　／　対象期間：全期間'),
      element('p', '希少度ポイント：' + format(rarityPoints(m.rank))),
      conditions,
    );
    if (owned) {
      detail.append(
        element('p', m.praise),
        button('展示室で配置する', () => {
          detail.close();
          view = 'exhibit';
          editing = true;
          selectedId = m.id;
          draw();
        }),
      );
    }
    if (!detail.open) detail.showModal();
  }
  function heading(title, actions) {
    const header = element('header', '', 'nx-award-heading');
    const controls = element('div', '', 'nx-award-actions');
    controls.append(
      ...actions,
      button('閉じる', () => gallery.close()),
    );
    header.append(element('strong', title), controls);
    return header;
  }
  function drawList(owned) {
    gallery.setAttribute('aria-label', '勲章・実績');
    const header = heading('勲章・実績　' + owned.length + ' / ' + items.length, [
      button('勲章展示室', () => {
        view = 'exhibit';
        editing = false;
        draw();
      }),
    ]);
    const bar = element('div', '', 'nx-award-tabs');
    const grid = element('div', '', 'nx-award-grid');
    function select(label) {
      filter = label;
      for (const tab of bar.children)
        tab.setAttribute('aria-pressed', String(tab.textContent === label));
      const rows =
        label === '獲得済み'
          ? owned
          : label === 'もうすぐ'
            ? items
                .filter((m) => !earned[m.id] && m.value > 0)
                .sort((a, b) => b.value / b.target - a.value / a.target)
                .slice(0, 12)
            : items.filter((m) => m.group === label).sort((a, b) => b.rank - a.rank);
      grid.replaceChildren();
      if (!rows.length) grid.append(element('p', '学習や散歩、野鳥との出会いを記録してみよう。'));
      for (const m of rows) {
        const date = earned[m.id];
        const card = button('', () => showDetail(m));
        card.className = 'nx-award-card';
        card.dataset.rank = m.rank;
        card.setAttribute('aria-label', m.name + ' · ' + ranks[m.rank] + ' · ' + m.goal);
        card.append(
          badge(m),
          element('small', ranks[m.rank] + ' · ' + m.group),
          element('strong', m.name),
          element('span', m.goal),
        );
        if (date) card.append(element('small', '獲得 ' + dateLabel(m)));
        else {
          card.classList.add('locked');
          if (Number.isFinite(m.value)) {
            const progress = element('progress');
            progress.max = m.target;
            progress.value = Math.max(0, Math.min(m.value, m.target));
            progress.setAttribute('aria-label', m.goal);
            card.append(progress, element('small', '現在 ' + format(m.value) + m.unit));
          } else card.append(element('small', '記録を確認中'));
        }
        grid.append(card);
      }
      grid.scrollTop = 0;
    }
    for (const label of ['獲得済み', 'もうすぐ', ...new Set(items.map((m) => m.group))])
      bar.append(button(label, () => select(label)));
    select(filter);
    const total = owned.reduce((sum, m) => sum + rarityPoints(m.rank), 0);
    gallery.replaceChildren(
      header,
      element(
        'p',
        'TOTAL ' + format(total) + ' P · 獲得済み ' + owned.length + '個',
        'nx-award-list-total',
      ),
      element('small', warning || '獲得日時はこの端末で初めて確認した日時（日本時間）です。'),
      bar,
      grid,
    );
  }
  function drawExhibit(owned) {
    gallery.setAttribute('aria-label', '勲章展示室');
    const byId = new Map(owned.map((m) => [m.id, m]));
    let layout;
    let savedLayout = null;
    let storageWarning = '';
    try {
      savedLayout = localStorage.getItem(exhibitKey());
      layout =
        savedLayout === null
          ? recommendedExhibit(byId)
          : normalizeExhibit(JSON.parse(savedLayout), byId);
    } catch {
      layout = [];
      storageWarning = '展示配置を読み込めません。保存設定をご確認ください。';
    }
    if (!byId.has(selectedId)) selectedId = '';
    const status = element('p', storageWarning || exhibitMessage, 'nx-exhibit-status');
    status.setAttribute('role', 'status');
    function save(next, message) {
      if (owner !== context()?.scope) return;
      try {
        if (localStorage.getItem(exhibitKey()) !== savedLayout) {
          exhibitMessage = '別の画面で配置が変更されました。もう一度選択してください。';
          draw();
          return;
        }
        localStorage.setItem(exhibitKey(), JSON.stringify(next));
        exhibitMessage = message;
        draw();
      } catch {
        status.textContent = '展示配置を保存できません。現在の保存内容は変更していません。';
      }
    }
    const header = heading('勲章展示室', [
      button('一覧に戻る', () => {
        view = 'list';
        draw();
      }),
      button(editing ? '配置を終了' : '配置を編集', () => {
        editing = !editing;
        selectedId = '';
        exhibitMessage = '';
        draw();
      }),
    ]);
    const total = exhibitTotal(layout, byId);
    const allTotal = owned.reduce((sum, m) => sum + rarityPoints(m.rank), 0);
    const used = layout.reduce((sum, e) => {
      const [w, h] = medalFootprint(byId.get(e.id).rank);
      return sum + w * h;
    }, 0);
    const rare = layout.filter((e) => byId.get(e.id).rank >= 7).length;
    const hall = element('section', '', 'nx-exhibit-hall');
    hall.dataset.glow = total >= 2048 ? '3' : total >= 512 ? '2' : total >= 128 ? '1' : '0';
    const stats = element('div', '', 'nx-exhibit-stats');
    const score = element('div', '', 'nx-exhibit-score');
    score.append(element('small', '展示 TOTAL'), element('strong', format(total) + ' P'));
    const count = element('div', '', 'nx-exhibit-count');
    count.append(
      element('span', '展示 ' + layout.length + '個 / 高希少度 ' + rare + '個'),
      element('span', '使用枠 ' + used + ' / ' + EXHIBITION_COLUMNS * EXHIBITION_ROWS),
      element('small', '全獲得 TOTAL ' + format(allTotal) + ' P'),
    );
    stats.append(score, count);
    const board = element('div', '', 'nx-exhibit-board');
    board.setAttribute('aria-label', '8列6行の展示枠');
    const tiles = layout.filter((entry) => !(editing && entry.id === selectedId));
    const occupied = new Set();
    for (const entry of tiles) {
      const [w, h] = medalFootprint(byId.get(entry.id).rank);
      for (let yy = entry.y; yy < entry.y + h; yy++)
        for (let xx = entry.x; xx < entry.x + w; xx++) occupied.add(yy * EXHIBITION_COLUMNS + xx);
    }
    for (let i = 0; i < EXHIBITION_COLUMNS * EXHIBITION_ROWS; i++) {
      if (occupied.has(i)) continue;
      const x = i % EXHIBITION_COLUMNS;
      const y = Math.floor(i / EXHIBITION_COLUMNS);
      const possible = selectedId && placeExhibit(layout, byId, selectedId, x, y);
      const cell =
        editing && selectedId
          ? button('', () => {
              const next = placeExhibit(layout, byId, selectedId, x, y);
              if (!next) {
                status.textContent = 'この位置は枠外または他の勲章と重なるため配置できません。';
                return;
              }
              selectedId = '';
              save(next, '配置を保存しました。');
            })
          : element('div');
      cell.className = 'nx-exhibit-cell';
      if (possible) cell.classList.add('available');
      cell.style.gridColumn = String(x + 1);
      cell.style.gridRow = String(y + 1);
      if (cell.tagName === 'BUTTON') {
        cell.setAttribute('aria-label', y + 1 + '行 ' + (x + 1) + '列に配置');
        cell.disabled = !possible;
      } else cell.setAttribute('aria-hidden', 'true');
      board.append(cell);
    }
    for (const entry of tiles) {
      const m = byId.get(entry.id);
      const [w, h] = medalFootprint(m.rank);
      const tile = button('', () => {
        if (editing) {
          selectedId = m.id;
          draw();
        } else showDetail(m);
      });
      tile.className = 'nx-exhibit-tile';
      tile.dataset.rank = m.rank;
      tile.style.gridColumn = entry.x + 1 + ' / span ' + w;
      tile.style.gridRow = entry.y + 1 + ' / span ' + h;
      tile.setAttribute('aria-label', m.name + ' · ' + ranks[m.rank] + ' · ' + m.goal);
      tile.title = m.name + ' · ' + ranks[m.rank];
      tile.append(badge(m));
      board.append(tile);
    }
    hall.append(stats, board);
    const body = element('div', '', 'nx-exhibit-body');
    if (editing) {
      const controls = element('div', '', 'nx-exhibit-controls');
      const picker = element('select');
      picker.setAttribute('aria-label', '配置する獲得済み勲章');
      const blank = element('option', '勲章を選ぶ');
      blank.value = '';
      picker.append(blank);
      for (const m of owned) {
        const [w, h] = medalFootprint(m.rank);
        const option = element(
          'option',
          ranks[m.rank] +
            ' · ' +
            m.name +
            ' (' +
            m.goal +
            ') · ' +
            w +
            '×' +
            h +
            (layout.some((e) => e.id === m.id) ? ' · 展示中' : ''),
        );
        option.value = m.id;
        picker.append(option);
      }
      picker.value = selectedId;
      picker.addEventListener('change', () => {
        selectedId = picker.value;
        exhibitMessage = '';
        draw();
        gallery.querySelector('.nx-exhibit-controls select')?.focus();
      });
      controls.append(picker);
      if (selectedId && layout.some((e) => e.id === selectedId)) {
        controls.append(
          button('展示から外す', () => {
            const next = layout.filter((e) => e.id !== selectedId);
            selectedId = '';
            save(next, '展示から外しました。勲章の獲得記録は残ります。');
          }),
        );
      }
      controls.append(
        button('おすすめ配置', () => {
          selectedId = '';
          save(recommendedExhibit(byId), 'おすすめ配置を保存しました。');
        }),
      );
      if (selectedId) {
        const m = byId.get(selectedId);
        const [w, h] = medalFootprint(m.rank);
        controls.append(
          element('small', m.name + ' · ' + w + '×' + h + '枠。光る空き枠を選んで配置。'),
        );
        controls.append(
          button('選択解除', () => {
            selectedId = '';
            draw();
          }),
        );
      } else
        controls.append(
          element('small', '勲章を選んで空き枠に配置。展示中の勲章を選ぶと移動できます。'),
        );
      body.append(controls);
    } else
      body.append(
        element('small', '勲章をタップして拡大。希少度が高いほど展示 TOTAL と輝きが増します。'),
      );
    body.append(hall, status);
    if (!owned.length) body.append(element('p', '獲得した勲章をここに飾れます。'));
    body.append(element('small', '展示配置はこの端末・アカウント別に保存されます。'));
    gallery.replaceChildren(header, body);
  }
  function draw() {
    const owned = ownedMedals();
    if (view === 'exhibit') drawExhibit(owned);
    else drawList(owned);
  }
  async function refresh() {
    const ticket = ++revision;
    const scope = context()?.scope;
    if (owner !== scope) {
      owner = scope;
      items = [];
      earned = {};
      filter = '獲得済み';
      view = 'list';
      editing = false;
      selectedId = '';
      exhibitMessage = '';
      detail.close();
      detail.replaceChildren();
      hide();
      gallery.close();
      gallery.replaceChildren();
    }
    if (!scope) return;
    const [study, bird, walk] = await Promise.allSettled([
      storage.read(scope),
      sightings(scope),
      Promise.resolve().then(() => readSteps(scope)),
    ]);
    const live = context();
    if (ticket !== revision || scope !== live?.scope) return;
    warning = [study, bird, walk].some((r) => r.status === 'rejected')
      ? '一部の記録を確認できませんでした。'
      : '';
    const next = medals({
      ledger: study.value,
      birds: bird.value,
      steps: walk.value,
      completed: live.completed,
      species,
    });
    const key = 'nexus.achievements.v1:' + encodeURIComponent(scope);
    function commit() {
      if (ticket !== revision || context()?.scope !== scope) return;
      items = next;
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
        if (
          !saved ||
          Array.isArray(saved) ||
          typeof saved !== 'object' ||
          Object.values(saved).some(
            (t) => !Number.isSafeInteger(t) || t <= 0 || t > 8640000000000000,
          )
        )
          throw Error();
        const fresh = items
          .filter((m) => !saved[m.id] && m.value >= m.target)
          .sort((a, b) => b.rank - a.rank || b.target - a.target);
        if (fresh.length) {
          const time = Date.now();
          for (const m of fresh) saved[m.id] = time;
          localStorage.setItem(key, JSON.stringify(saved));
        }
        earned = saved;
        if (fresh.length && !gallery.open) announce(fresh);
      } catch {
        warning = '勲章を保存できません。端末の保存設定をご確認ください。';
      }
      if (gallery.open) draw();
    }
    if (navigator.locks) await navigator.locks.request(key, commit);
    else commit();
  }
  function schedule() {
    clearTimeout(delay);
    if (owner !== context()?.scope) void refresh();
    else delay = setTimeout(refresh, 350);
  }
  for (const name of ['nexus-discovery-context', 'nexus-award-check', 'pageshow'])
    window.addEventListener(name, schedule);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule();
  });
  window.addEventListener('storage', (event) => {
    if (gallery.open && view === 'exhibit' && event.key === exhibitKey()) draw();
  });
  schedule();
  return async () => {
    hide();
    await refresh();
    if (!owner || owner !== context()?.scope) return;
    hide();
    view = 'list';
    editing = false;
    selectedId = '';
    exhibitMessage = '';
    draw();
    if (!gallery.open) gallery.showModal();
  };
}
