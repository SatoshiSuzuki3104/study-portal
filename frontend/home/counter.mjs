import { jstDate, validDay } from './pedometer.mjs?v=4-phone-delta';

const DAY = 86400000;
const PRESETS = [
  ['家族と食卓を囲む', 3, 6, 20],
  ['友人と出かける', 4, 12, 10],
  ['旅に出る', 2, 3, 30],
  ['お花見をする', 1, 2, 40],
  ['本を読む', 12, 24, 30],
  ['資格の過去問を解く', 100, 150, 1],
  ['野鳥を観察する', 12, 24, 10],
  ['ゲームを楽しむ', 52, 104, 5],
  ['家族と電話する', 12, 24, 10],
  ['ゆっくり散歩する', 52, 104, 10],
];

function anniversary(day, year) {
  const date = year + day.slice(4);
  return validDay(date) ? date : year + '-02-28';
}

export function estimate(today, end, rate, unit = '年') {
  const days = Math.max(0, (Date.parse(end) - Date.parse(today)) / DAY);
  if (!days) return { days: 0, count: 0 };
  if (unit === '週') return { days, count: Math.floor((days * rate) / 7) };
  if (unit === '月') rate *= 12;
  const year = Number(today.slice(0, 4));
  const previous = year - Number(anniversary(end, year) > today);
  const start = Date.parse(anniversary(end, previous));
  const next = Date.parse(anniversary(end, previous + 1));
  const years =
    Number(end.slice(0, 4)) - previous - 1 + (next - Date.parse(today)) / (next - start);
  return { days, count: Math.floor(years * rate + 1e-9) };
}

export function monday(day) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}
export function byAge(logs) {
  const groups = new Map();
  for (const { age, times } of logs) {
    const group = groups.get(age) ?? { age, weeks: 0, total: 0 };
    group.weeks++;
    group.total += times;
    groups.set(age, group);
  }
  let previous = null;
  return [...groups.values()]
    .sort((a, b) => a.age - b.age)
    .map(({ age, weeks, total }) => {
      const mean = total / weeks;
      const change = previous === null ? null : mean - previous;
      previous = mean;
      return { age, weeks, mean, change };
    });
}
function inRange(value, max) {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

function validLogs(logs, today) {
  if (!Array.isArray(logs)) return false;
  const weeks = new Set();
  for (const row of logs) {
    if (
      !validDay(row?.week) ||
      row.week > today ||
      monday(row.week) !== row.week ||
      weeks.has(row.week) ||
      !inRange(row.age, 130) ||
      !inRange(row.times, 5000) ||
      (row.totalMinutes !== undefined &&
        (!inRange(row.totalMinutes, 10080) || (row.times === 0 && row.totalMinutes !== 0))) ||
      (row.sessionMinutes !== undefined &&
        (!inRange(row.sessionMinutes, 1440) || row.sessionMinutes === 0))
    )
      return false;
    weeks.add(row.week);
  }
  return true;
}

export function validCounters(items, today = jstDate()) {
  return (
    validDay(today) &&
    Array.isArray(items) &&
    items.every(
      (item) =>
        typeof item?.title === 'string' &&
        validDay(item.end) &&
        ['週', '月', '年'].includes(item.unit) &&
        typeof item.other === 'string' &&
        [item.minutes, item.duration].every((v) => inRange(v, 1440) && v > 0) &&
        validLogs(item.logs, today) &&
        inRange(item.rate, 5000) &&
        inRange(item.goal, 5000),
    )
  );
}

// Stable keys let the account merger reconcile different counters and weeks independently.
export function packCounters(items) {
  if (!validCounters(items)) throw Error();
  const result = {};
  for (const { id, logs, ...settings } of items) {
    if (!/^counter:[a-f0-9-]{36}$/.test(id) || Object.hasOwn(result, id)) throw Error();
    result[id] = { settings, weeks: Object.fromEntries(logs.map((row) => [row.week, row])) };
  }
  return result;
}

export function unpackCounters(snapshot) {
  const result = Object.entries(snapshot).map(([id, { settings, weeks }]) => {
    if (!weeks || typeof weeks !== 'object' || Array.isArray(weeks)) throw Error();
    const logs = Object.keys(weeks)
      .sort()
      .map((week) => {
        if (weeks[week]?.week !== week) throw Error();
        return weeks[week];
      });
    return { ...settings, id, logs };
  });
  packCounters(result);
  return result;
}

function weekMinutes(log, item) {
  return log.totalMinutes ?? log.times * (log.sessionMinutes ?? item.minutes);
}

export function timeByAge(item) {
  const estimates = new Set();
  const legacy = new Set();
  const durations = item.logs.map((row) => {
    if (row.totalMinutes === undefined && row.times) {
      estimates.add(row.age);
      if (row.sessionMinutes === undefined) legacy.add(row.age);
    }
    return {
      age: row.age,
      times: weekMinutes(row, item),
    };
  });
  return byAge(durations).map(({ age, weeks, mean }) => ({
    age,
    weeks,
    minutes: mean,
    estimated: estimates.has(age),
    legacy: legacy.has(age),
  }));
}

function durationLabel(minutes) {
  const absolute = Math.abs(minutes);
  if (absolute > 0 && absolute < 1) return '1分未満';
  const rounded = Math.round(absolute);
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return (hours ? hours + '時間' : '') + (remainder || !hours ? remainder + '分' : '');
}

function renderTimeChart(host, items) {
  const series = items.map((item) => ({ title: item.title, values: timeByAge(item) }));
  const ages = [...new Set(series.flatMap((row) => row.values.map((v) => v.age)))].sort(
    (a, b) => a - b,
  );
  host.innerHTML = `<h3>年齢別の時間の使い方</h3><div class="ageChoice"></div><div class="ageBars" aria-live="polite"></div>`;
  const bars = host.querySelector('.ageBars');
  const add = (parent, tag, value, cls = '') => {
    const node = document.createElement(tag);
    node.textContent = value;
    node.className = cls;
    parent.append(node);
    return node;
  };
  if (!ages.length) {
    add(
      bars,
      'p',
      '「週の実績を記録」から年齢と回数を入力すると、活動ごとの週平均時間がここに表示されます。',
    );
    return;
  }
  const choice = host.querySelector('.ageChoice');
  function picker(label, index) {
    const select = add(add(choice, 'label', label), 'select', '');
    for (const age of ages) select.add(new Option(age + '歳', String(age)));
    select.selectedIndex = index;
    select.onchange = plot;
    return select;
  }
  const from = picker('比較元', Math.max(0, ages.length - 2));
  const to = picker('比較先', ages.length - 1);
  function plot() {
    bars.replaceChildren();
    const single = from.value === to.value;
    const rows = series
      .map(({ title, values }) => {
        const a = values.find((v) => v.age === Number(from.value));
        const b = values.find((v) => v.age === Number(to.value));
        const delta = a && b ? b.minutes - a.minutes : null;
        return { title, a, b, delta, value: single ? (b?.minutes ?? null) : delta };
      })
      .filter((row) => row.a || row.b)
      .sort((x, y) => Math.abs(y.value ?? 0) - Math.abs(x.value ?? 0));
    const max = Math.max(...rows.map((row) => Math.abs(row.value ?? 0)), 1);
    add(
      bars,
      'p',
      single
        ? '週平均時間' + (ages.length === 1 ? ' ・ 別の年齢も記録すると増減を比較できます。' : '')
        : '週平均の変化　← 減少　｜　増加 →',
    );
    const detail = (point) =>
      point
        ? (point.estimated ? '約' : '') + durationLabel(point.minutes) + '（' + point.weeks + '週）'
        : '記録なし';
    for (const { title, a, b, value } of rows) {
      const line = add(bars, 'div', '', 'ageRow');
      const key = add(line, 'div', '', 'ageKey');
      add(key, 'b', title);
      const prefix = single ? '' : value > 0 ? '＋' : value < 0 ? '−' : '';
      add(
        key,
        'b',
        value === null
          ? '比較不可'
          : !single && value === 0
            ? '変化なし'
            : prefix + durationLabel(value),
      );
      const track = add(line, 'div', '', single ? 'ageTrack solo' : 'ageTrack');
      track.setAttribute('aria-hidden', 'true');
      if (value) {
        const bar = add(track, 'span', '', value < 0 ? 'less' : 'more');
        bar.style.width = (Math.abs(value) / max) * (single ? 100 : 50) + '%';
      }
      add(line, 'div', single ? detail(b) : detail(a) + ' → ' + detail(b), 'ageCaption');
    }
    add(
      bars,
      'p',
      '記録した週だけで計算。0回の週は含みます。「約」は回数からの推定を含む値です。' +
        (rows.some((row) => row.a?.legacy || row.b?.legacy)
          ? '旧記録は現在の1回分の設定で換算しています。'
          : ''),
      'ageCaption',
    );
  }
  plot();
}

// PubMed identifiers, plain-language findings and independent reflection prompts.
const TIME_STUDIES = [
  [
    '34498892',
    '自由な時間が増えれば、ずっと幸せ？',
    '米国の大規模調査では、自由時間が短い人も長い人も、幸福感が低い傾向がありました。全員に共通する理想の時間は決められません。',
    '予定を入れない時間を、今日はどこに残す？',
    '昨日の自由時間で、もう一度過ごしたいのはどの場面？',
  ],
  [
    '26479070',
    '振り返るだけで目標に近づく？',
    '138件の実験をまとめると、進み具合を確認するよう促された人は、平均的に目標を達成しやすくなりました。',
    '先週できたことを一つ、回数で振り返ろう。',
    '続けたいことを、次はいつできそう？',
  ],
  [
    '22972905',
    '誰かのために使うと、時間に余裕を感じる？',
    '4つの実験で、人のために時間を使うと、時間にゆとりがあると感じる場合がありました。実際の持ち時間が増えたわけではありません。',
    '最近会えていない人に、ひと言送るなら誰？',
    '誰かに教えてあげたい、小さな発見はある？',
  ],
  [
    '28739889',
    '時間を買うと、その日はどう変わる？',
    '買い物の実験では、物を買った日より、時間を節約するサービスにお金を使った日のほうが、幸福感が高くなりました。',
    '家事を一つ簡単にできたら、空いた時間を何に使う？',
    'いつもの用事を一度で済ませる工夫はある？',
  ],
  [
    '22886132',
    '壮大な景色の前で、時間の感覚は変わる？',
    '圧倒されるような感動を扱った実験では、使える時間を多く感じるという結果が報告されました。',
    '帰り道、空や街の景色を立ち止まって眺めてみよう。',
    '最後に時間を忘れて見入ったものは何？',
  ],
  [
    '25147143',
    '楽しみは、出かける前から始まっている？',
    '購入後の体験を待つ時間は、品物の到着を待つ時間より楽しい傾向がありました。購入を伴う場面を調べた研究です。',
    '次の休みに楽しみたいことを一つ決めよう。',
    '誰かと行きたい場所を、今一つ思い浮かべてみよう。',
  ],
  [
    '29800816',
    '休み時間まで効率を気にしていない？',
    '時間と幸福についてのレビューは、時間を大切にすることの利点と、何でも金額に換算する心理的負担を論じています。',
    '成果を気にせず楽しみたいことは何？',
    '今日、急がなくてもよいことを一つ選ぼう。',
  ],
];

export function dailyTime(items, today, offset = 0) {
  const day = Date.parse(today) / DAY;
  const [id, title, finding, first, second] = TIME_STUDIES[(day + offset) % TIME_STUDIES.length];
  const prompt = Math.floor(day / TIME_STUDIES.length) % 2 ? second : first;
  const week = monday(today);
  const active = items.filter((item) => item.end > today);
  const item = active[(day + offset) % Math.max(1, active.length)];
  const values = [14, 7, 0].map((back) => {
    const key = jstDate(Date.parse(week), -back);
    const log = item?.logs.find((row) => row.week === key);
    return log
      ? {
          minutes: weekMinutes(log, item),
          estimated: log.totalMinutes === undefined,
        }
      : null;
  });
  return { id, title, finding, prompt, item, values };
}

function showDaily(host, items, today, openLog) {
  host.innerHTML = `<small></small><h3></h3><p data-question></p>
  <details><summary>研究で分かったこと</summary><p></p><a target="_blank" rel="noopener noreferrer">論文の要旨を読む ↗</a></details>
  <div data-trend><b></b><p></p><button type="button" class="small secondary">今週の記録を開く</button></div>
  <p>毎日どれだけ時間を取れそう？</p><div data-choices></div><p aria-live="polite"></p>
  <button type="button" class="small secondary" data-next>別の問いを見る</button>`;
  const get = (selector) => host.querySelector(selector);
  let offset = 0;
  let selected = 15;
  let activity;
  function previewMinutes() {
    const label =
      '毎日' +
      selected +
      '分なら、7日で' +
      durationLabel(selected * 7) +
      '、365日で' +
      durationLabel(selected * 365) +
      '。';
    get('[aria-live]').textContent = activity
      ? label +
        ' 1週間分を「' +
        activity.title +
        '」に使うと、1回' +
        activity.minutes +
        '分で' +
        Math.floor((selected * 7) / activity.minutes) +
        '回分、残り' +
        ((selected * 7) % activity.minutes) +
        '分。'
      : label;
  }
  function update() {
    const { id, title, finding, prompt, item, values } = dailyTime(items, today, offset);
    activity = item;
    previewMinutes();
    get('small').textContent = today.slice(5).replace('-', ' / ') + '　時間の使い方';
    get('h3').textContent = title;
    get('[data-question]').textContent = prompt;
    get('details p').textContent = finding;
    get('a').href = 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/';
    get('details').open = false;
    get('[data-trend]').hidden = !item;
    if (item) {
      const [older, last, current] = values;
      const describe = (v) => (v ? (v.estimated ? '約' : '') + durationLabel(v.minutes) : '未記録');
      get('b').textContent = item.title;
      let label = '先週 ' + describe(last) + ' ／ 今週ここまで ' + describe(current);
      if (older && last) {
        const diff = last.minutes - older.minutes;
        label +=
          '。先週は前の週と比べて' +
          (older.estimated || last.estimated ? '推定で' : '') +
          (diff ? durationLabel(diff) + (diff > 0 ? '増' : '減') : '同じ');
      }
      get('[data-trend] p').textContent = label;
      get('[data-trend] button').onclick = () => openLog(items.indexOf(item));
    }
  }
  get('[data-next]').onclick = () => {
    offset++;
    update();
  };
  const choices = get('[data-choices]');
  for (const minutes of [5, 15, 30, 60]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'small secondary';
    button.textContent = minutes + '分';
    button.onclick = () => {
      for (const option of choices.children)
        option.setAttribute('aria-pressed', String(option === button));
      selected = minutes;
      previewMinutes();
    };
    choices.append(button);
    button.setAttribute('aria-pressed', String(minutes === selected));
  }
  update();
}

function start() {
  const host = document.querySelector('#homePane .home-activity');
  if (!host) return;
  const root = document.createElement('section');
  root.className = 'card';
  root.id = 'lifeCounter';
  root.innerHTML = `
 <style>
 #lifeCounter{border-top:3px solid #32998b;overflow-wrap:anywhere}
 #lifeCounter strong{font-size:1.45em;font-variant-numeric:tabular-nums}
 #lifeCounter p{margin:.5em 0}
 #lifeCounter summary{cursor:pointer;padding:.5em 0;font-weight:600}
 #lifeCounter form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 #lifeCounter label{min-width:0;font-size:.92em}
 #lifeCounter .wide{grid-column:1/-1}
 #lifeCounter :is(input,select){width:100%;min-width:0;box-sizing:border-box;display:block}
 #lifeCounter [data-daily]{padding:12px 0;border-block:1px solid #8885}
 #lifeCounter [data-daily] h3{font-size:1.12em;margin:.45em 0}
 #lifeCounter [data-trend]{border-inline-start:3px solid #32998b;padding-left:10px;margin-top:12px}
 #lifeCounter [data-choices]{display:flex;gap:6px;flex-wrap:wrap}
 #lifeCounter [data-choices] button{min-height:40px;flex:auto}
 #lifeCounter [data-choices] [aria-pressed=true]{outline:2px solid currentColor;outline-offset:-3px}
 #lifeCounter article{padding:12px 0;border-bottom:1px solid #8885}
 #lifeCounter [data-time]{padding:14px 0;border-bottom:1px solid #8886}
 #lifeCounter .ageChoice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 #lifeCounter .ageKey{display:flex;gap:8px;justify-content:space-between;align-items:baseline}
 #lifeCounter .ageKey b:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
 #lifeCounter .ageTrack{height:12px;position:relative;background:#8596a42e;border-radius:4px;margin:6px 0}
 #lifeCounter .ageTrack:not(.solo)::after{content:'';position:absolute;left:50%;top:-2px;height:16px;border-left:1px solid currentColor}
 #lifeCounter .ageTrack span{position:absolute;height:100%;min-width:2px;border-radius:3px}
 #lifeCounter .more{left:50%;background:#149c88}
 #lifeCounter .less{right:50%;background:#df8036}
 #lifeCounter .solo .more{left:0}
 #lifeCounter .ageCaption{font-size:.88em;line-height:1.6;color:inherit}
 #lifeCounter .ageRow{margin:14px 0}
 </style>
 <h2>人生の残り回数 <small>COUNTER</small></h2>
 <section data-daily></section>
 <section data-time></section>
 <div data-list></div>
 <details><summary>期間と頻度を設定</summary>
 <form>
 <label class="wide">例から選ぶ<select name="preset"></select></label>
 <label class="wide">大切にしたいこと<input required maxlength="40" name="title"></label>
 <label class="wide">いつまで（この日の前日まで集計）<input type="date" name="end" required></label>
 <label>頻度の単位<select name="unit"><option>年</option><option>月</option><option>週</option></select></label>
 <label>1回の分数<input type="number" name="minutes" min="1" max="1440" required></label>
 <label>今の回数<input name="rate" type="number" min="0" max="5000" required></label>
 <label>目標回数<input name="goal" type="number" min="0" max="5000" required></label>
 <label>時間を比べる活動<input name="other" maxlength="30" required></label>
 <label>比較先の1回の分数<input type="number" name="duration" min="1" max="1440" required></label>
 <output class="wide" aria-live="polite"></output>
 <button class="primary">保存</button><button type="reset" class="secondary">入力を戻す</button>
 </form>
 <p>残り期間 × 頻度（週は7日、月は年の1/12）の概算（端数切り捨て）。日本時間の毎日0時に更新。例の期間・頻度は仮定です。ログイン中はアカウントに同期します。ゲストの記録はこのブラウザだけに残ります。</p></details>
 <div role="status"></div>`;
  host.firstElementChild?.after(root);
  const find = (selector) => root.querySelector(selector);
  const form = root.querySelector(':scope > details form'),
    fields = form.elements,
    panel = root.querySelector(':scope > details'),
    list = find('[data-list]');
  const status = find('[role=status]');
  const current = () => window.portalDiscoveryContext?.()?.scope;
  let scope,
    key,
    raw,
    items = [],
    editing = -1,
    today;
  PRESETS.forEach(([title], index) => fields.preset.add(new Option(title, index)));
  function read() {
    return {
      unit: fields.unit.value,
      minutes: fields.minutes.valueAsNumber,
      other: fields.other.value.trim(),
      duration: fields.duration.valueAsNumber,
      ...(items[editing]?.id ? { id: items[editing].id } : {}),
      logs: items[editing]?.logs ?? [],
      title: fields.title.value.trim(),
      end: fields.end.value,
      rate: fields.rate.valueAsNumber,
      goal: fields.goal.valueAsNumber,
    };
  }
  function comparison({ end, rate, goal, unit, minutes, other, duration }) {
    const count = estimate(today, end, rate, unit).count;
    const target = estimate(today, end, goal, unit).count;
    const delta = (goal - rate) * minutes;
    const message =
      unit +
      rate +
      '回なら約' +
      count.toLocaleString('ja-JP') +
      '回。' +
      unit +
      goal +
      '回なら約' +
      target.toLocaleString('ja-JP') +
      '回（' +
      (target > count ? '+' : '') +
      (target - count) +
      '回）。';
    if (!delta) return message;
    return (
      message +
      unit +
      Math.abs(delta) +
      '分' +
      (delta > 0 ? '増やすと、同じ持ち時間なら' : '減らすと、') +
      other +
      '（1回' +
      duration +
      '分）約' +
      Number((Math.abs(delta) / duration).toFixed(2)) +
      '回分' +
      (delta > 0 ? 'が減る計算です。' : 'に使えます。')
    );
  }
  function preview() {
    find('output').textContent = form.matches(':valid') ? comparison(read()) : '';
  }
  function fill(index = -1) {
    editing = index;
    const [title, rate, goal, years] = PRESETS[fields.preset.value];
    const item = items[index] ?? {
      unit: '年',
      minutes: 60,
      other: '映画',
      duration: 120,
      logs: [],
      title,
      rate,
      goal,
      end: anniversary(today, Number(today.slice(0, 4)) + years),
    };
    for (const name of ['title', 'rate', 'goal', 'end', 'unit', 'minutes', 'other', 'duration'])
      fields[name].value = item[name];
    form.querySelector('button.primary').textContent = index < 0 ? '追加する' : '変更を保存';
    preview();
  }
  function history(article, item, index) {
    const details = document.createElement('details');
    details.innerHTML = `<summary>週の実績を記録・年齢別に見る</summary>
 <form><label class="wide">記録する週の任意の日（月曜始まり）<input type="date" name="day" required></label>
 <label>当時の年齢<input name="age" type="number" min="0" max="130" required></label>
 <label>週の実際の回数<input name="times" type="number" min="0" max="5000" required></label>
 <label class="wide">実際の合計時間（分・任意）<input name="total" type="number" min="0" max="10080" placeholder="空欄なら回数 × 1回の分数で推定"></label>
 <button class="wide secondary">この週を記録</button></form>
 <p>記録した週のみの平均。差は前の記録年齢との比較です。</p>`;
    const entry = details.querySelector('form');
    const inputs = entry.elements;
    inputs.day.max = inputs.day.value = today;
    const logs = item.logs;
    const clearError = () => inputs.total.setCustomValidity('');
    entry.oninput = clearError;
    entry.onsubmit = (event) => {
      event.preventDefault();
      const day = inputs.day.value;
      const week = monday(day);
      const record = { week, age: inputs.age.valueAsNumber, times: inputs.times.valueAsNumber };
      if (inputs.total.value !== '') {
        record.totalMinutes = inputs.total.valueAsNumber;
        if (record.times === 0 && record.totalMinutes > 0) {
          inputs.total.setCustomValidity('時間がある場合は回数を1回以上にしてください。');
          inputs.total.reportValidity();
          return;
        }
      } else record.sessionMinutes = item.minutes;
      if (logs.some((log) => log.week === week) && !confirm('この週の実績を更新しますか？')) return;
      const next = items.slice();
      next[index] = {
        ...item,
        logs: [...logs.filter((log) => log.week !== week), record].sort((a, b) =>
          a.week.localeCompare(b.week),
        ),
      };
      save(next);
    };
    for (const row of byAge(logs)) {
      const p = document.createElement('p');
      p.textContent =
        row.age +
        '歳 ・ ' +
        row.weeks +
        '週記録 ・ 週平均' +
        Number(row.mean.toFixed(2)) +
        '回' +
        (row.change === null
          ? ''
          : '（' + (row.change > 0 ? '+' : '') + Number(row.change.toFixed(2)) + '回）');
      details.append(p);
    }
    const records = document.createElement('details');
    records.innerHTML = '<summary>記録した週の一覧</summary>';
    for (const log of logs.slice().reverse()) {
      const p = document.createElement('p');
      p.textContent =
        log.week +
        '〜 ' +
        log.age +
        '歳 ' +
        log.times +
        '回 ・ ' +
        (log.totalMinutes === undefined ? '推定 ' : '') +
        durationLabel(weekMinutes(log, item)) +
        ' ';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'small secondary';
      remove.textContent = 'この週を削除';
      remove.onclick = () => {
        if (!confirm('この週の実績を削除しますか？')) return;
        const next = items.slice();
        next[index] = { ...item, logs: logs.filter((row) => row !== log) };
        save(next);
      };
      p.append(remove);
      records.append(p);
    }
    details.append(records);
    article.append(details);
  }
  function draw() {
    showDaily(find('[data-daily]'), items, today, (index) => {
      const details = list.children[index].querySelector('details');
      details.open = true;
      details.querySelector('summary').focus();
      details.scrollIntoView({ block: 'center' });
    });
    renderTimeChart(find('[data-time]'), items);
    list.replaceChildren();
    if (!items.length)
      list.textContent = 'たとえば、家族と年3回、あと20年食卓を囲むなら約60回。年6回なら約120回。';
    items.forEach((item, index) => {
      const article = document.createElement('article');
      const { days, count } = estimate(today, item.end, item.rate, item.unit);
      const line = (tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        article.append(element);
        return element;
      };
      line('p', item.title + ' ・ ' + item.end + 'まで');
      line(
        'strong',
        days ? 'あと約' + count.toLocaleString('ja-JP') + '回' : '設定期間が終了しました',
      );
      line('p', '残り ' + days.toLocaleString('ja-JP') + ' 日');
      if (days) line('p', comparison(item));
      for (const label of ['編集', '削除']) {
        const button = line('button', label);
        button.className = 'small secondary';
        button.type = 'button';
        button.onclick = () => {
          if (label === '編集') {
            fill(index);
            panel.open = true;
            fields.title.focus();
          } else if (confirm('「' + item.title + '」の設定と全週の実績を削除しますか？'))
            save(items.filter((_, i) => i !== index));
        };
      }
      history(article, item, index);
      list.append(article);
    });
  }
  let snapshot;
  function refresh() {
    find('[data-daily]').replaceChildren();
    snapshot = undefined;
    find('[data-time]').replaceChildren();
    scope = current();
    root.hidden = !scope;
    list.replaceChildren();
    items = [];
    panel.open = false;
    today = jstDate();
    fields.end.min = jstDate(Date.now(), 1);
    fill();
    status.textContent = '';
    if (!scope) return;
    key = 'nexus.home.counter.v1:' + encodeURIComponent(scope);
    try {
      let saved;
      if (scope === 'guest') {
        raw = localStorage.getItem(key);
        saved = JSON.parse(raw ?? '[]');
      } else {
        snapshot = window.portalCounterState?.(scope);
        if (!snapshot) throw Error();
        saved = unpackCounters(snapshot);
        raw = JSON.stringify(snapshot);
        status.textContent = 'アカウント保存 ・ 同期状況は画面の同期表示で確認できます。';
      }
      if (!validCounters(saved)) throw Error();
      items = saved;
      panel.hidden = false;
      draw();
    } catch {
      raw = undefined;
      panel.hidden = true;
      status.textContent = '設定を読み込めません。保存内容は保持しています。';
    }
  }
  function save(next) {
    try {
      if (raw === undefined || !validCounters(next)) {
        status.textContent = '設定を確認してください。保存内容は保持しています。';
        return;
      }
      if (
        !scope ||
        scope !== current() ||
        (scope === 'guest' && localStorage.getItem(key) !== raw)
      ) {
        refresh();
        status.textContent = '保存先または設定が変わりました。もう一度確認してください。';
        return;
      }
      if (scope === 'guest') localStorage.setItem(key, JSON.stringify(next));
      else {
        const packed = packCounters(
          next.map((item) => (item.id ? item : { ...item, id: 'counter:' + crypto.randomUUID() })),
        );
        if (!window.portalCounterState(scope, snapshot, packed)) {
          refresh();
          status.textContent = '同期中または別の変更があります。内容を確認して再度お試しください。';
          return;
        }
      }
      refresh();
      status.textContent =
        scope === 'guest'
          ? 'このブラウザに保存しました。'
          : '端末に保存しました。クラウドへの反映は同期表示をご確認ください。';
    } catch {
      status.textContent = '保存できません。ブラウザの設定や空き容量を確認してください。';
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    const item = read();
    if (!item.title || !item.other) {
      fields.title.focus();
      return;
    }
    const next = items.slice();
    next[editing < 0 ? next.length : editing] = item;
    save(next);
  };
  form.onreset = (event) => {
    event.preventDefault();
    fill();
  };
  form.oninput = preview;
  fields.preset.onchange = () => {
    const index = editing;
    fill();
    editing = index;
    form.querySelector('button.primary').textContent = index < 0 ? '追加する' : '変更を保存';
  };
  function tick() {
    if (scope !== current()) return refresh();
    if (today === jstDate()) return;
    for (const day of list.querySelectorAll('input[type=date]')) day.max = jstDate();
    today = jstDate();
    fields.end.min = jstDate(Date.now(), 1);
    draw();
    preview();
  }
  function checkAccount() {
    if (scope !== current()) return refresh();
    if (scope && scope !== 'guest') {
      try {
        const data = window.portalCounterState?.(scope);
        if (data && JSON.stringify(data) !== raw) refresh();
      } catch {
        refresh();
      }
    }
  }
  window.addEventListener('nexus-discovery-context', checkAccount);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) refresh();
  });
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 60000);
  refresh();
}
if (typeof document !== 'undefined') start();
