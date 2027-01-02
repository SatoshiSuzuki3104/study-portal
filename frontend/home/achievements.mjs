import { createLedgerRepository, jstDate, timeByDay } from '../study/roadmap-core.mjs';
import { readSteps } from './pedometer.mjs?v=4-phone-delta';

const counts = [
  1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 2000,
];
const days = [1, 2, 3, 5, 7, 10, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000];
const ranks = ['銅', '銀', '金', '白金', '翠玉', '蒼玉', '紅玉', '金剛石', '虹彩', '神話'];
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

export function medals({
  ledger = {},
  steps = {},
  birds = [],
  completed,
  species = {},
  now = Date.now(),
}) {
  const result = [];
  let group, icon;
  function series(id, name, label, unit, value, praise, targets = counts) {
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
  return result;
}

export function setupAwards(element, sightings, species) {
  const storage = createLedgerRepository(window.indexedDB);
  const context = () => window.portalDiscoveryContext?.();
  const gallery = element('dialog', '', 'nx-awards');
  gallery.setAttribute('aria-label', '勲章・実績');
  const toast = element('div', '', 'nx-award-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('popover', 'manual');
  toast.hidden = true;
  document.body.append(gallery, toast);
  let owner,
    items = [],
    earned = {},
    filter = '獲得済み',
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
  function draw() {
    const owned = items
      .filter((m) => earned[m.id])
      .sort((a, b) => earned[b.id] - earned[a.id] || b.rank - a.rank);
    const header = element('header');
    header.append(
      element('strong', '勲章・実績　' + owned.length + ' / ' + items.length),
      button('閉じる', () => gallery.close()),
    );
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
            : items.filter((m) => m.group === label);
      grid.replaceChildren();
      if (!rows.length) grid.append(element('p', '学習や散歩、野鳥との出会いを記録してみよう。'));
      for (const m of rows) {
        const date = earned[m.id];
        const card = element('article', '', 'nx-award-card');
        card.append(
          badge(m),
          element('small', ranks[m.rank] + ' · ' + m.group),
          element('strong', m.name),
          element('div', m.goal),
        );
        if (date) card.append(element('div', m.praise), element('small', '獲得 ' + jstDate(date)));
        else {
          card.classList.add('locked');
          if (Number.isFinite(m.value)) {
            const progress = element('progress');
            progress.max = m.target;
            progress.value = m.value;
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
    gallery.replaceChildren(
      header,
      element('small', warning || '獲得日はこの端末で確認した日（日本時間）です。'),
      bar,
      grid,
    );
  }
  async function refresh() {
    const ticket = ++revision;
    const scope = context()?.scope;
    if (owner !== scope) {
      owner = scope;
      items = [];
      earned = {};
      filter = '獲得済み';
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
  schedule();
  return async () => {
    hide();
    await refresh();
    if (!owner || owner !== context()?.scope) return;
    hide();
    draw();
    gallery.showModal();
  };
}
