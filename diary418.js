/* Personal diary: explicit import; AI estimates are not clinical scores. */
const diary418Metrics = {
  mood: ['気分', '0 とてもつらい／5 中間／10 とても良い'],
  fulfillment: ['充実感', '0 乏しい／10 非常に充実'],
  joy: ['楽しさ', '0 楽しさなし／10 とても楽しい'],
  calm: ['心の落ち着き', '0 落ち着かない／10 とても穏やか'],
  energy: ['活力', '0 活力なし／10 十分'],
  fatigue: ['疲労感', '0 疲れていない／10 非常に疲れた'],
  stress: ['ストレス', '0 なし／10 非常に強い'],
  curiosity: ['好奇心', '0 感じない／10 とても強い'],
  focus: ['集中の実感', '0 集中できない／10 よく集中'],
  rest: ['休息の満足感', '0 不十分／10 十分'],
  connection: ['人とのつながりの満足感', '0 乏しい／10 十分'],
  hope: ['明日への期待', '0 感じない／10 とても強い'],
};
function diary418Today(d = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}
function diary418Date(v) {
  if (
    typeof v !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) !== v ||
    v > '9999-12-31'
  )
    throw Error('日付が不正です');
  return v;
}
function diary418Data() {
  return (state.diaryStudy = {
    ...text417Map(state.diaryStudy),
    items: text417Map(state.diaryStudy?.items),
  });
}
function diary418List(v, max, len, label) {
  if (!Array.isArray(v) || v.length > max) throw Error(label + 'の形式を確認してください');
  return v.map((x) => text417String(x, len, label));
}
function diary418Plan(p) {
  let m = p.meta;
  if (
    m?.type !== 'dailyDiary' ||
    m.version !== 1 ||
    m.mode !== 'explain' ||
    m.scope ||
    m.rows?.length !== 1 ||
    !p.url
  )
    throw Error('日記コードと会話URLが必要です');
  let x = m.rows[0];
  if (x.verified !== true) throw Error('日記の生成完了フラグが必要です');
  let date = diary418Date(x.date),
    summary = {
      one: text417String(x.summary?.one, 500, '1行まとめ'),
      five: diary418List(x.summary?.five, 5, 1000, '5行まとめ'),
      ten: diary418List(x.summary?.ten, 10, 1000, '10行まとめ'),
      full: text417String(x.summary?.full, 30000, '詳しいまとめ'),
    };
  if (
    summary.five.length !== 5 ||
    summary.ten.length !== 10 ||
    /\n/.test(summary.one) ||
    [...summary.five, ...summary.ten].some((v) => /\n/.test(v))
  )
    throw Error('まとめは1行・5行・10行を指定形式で登録してください');
  let scores = {};
  for (let k of Object.keys(diary418Metrics)) {
    let o = x.scores?.[k];
    if (o == null || o.value == null) {
      scores[k] = { value: null, reason: '' };
      continue;
    }
    if (!Number.isInteger(o.value) || o.value < 0 || o.value > 10)
      throw Error('評価は0～10の整数またはnullです：' + k);
    scores[k] = { value: o.value, reason: text417String(o.reason, 500, '推定根拠') };
  }
  let coverage = text417String(x.coverage, 1500, '質問履歴の確認範囲'),
    questions = diary418List(x.questions, 1000, 600, '質問・学習項目'),
    good = diary418List(x.good ?? [], 100, 500, '良かったこと'),
    bad = diary418List(x.bad ?? [], 100, 500, '困ったこと'),
    tomorrow = diary418List(x.tomorrow ?? [], 30, 500, '明日へのメモ');
  return { date, summary, scores, coverage, questions, good, bad, tomorrow };
}
function diary418Commit(p) {
  let r = diary418Plan(p),
    d = diary418Data(),
    old = d.items[r.date],
    now = new Date().toISOString();
  let body = { ...r, url: p.url };
  if (
    old &&
    !old.deleted &&
    sp40Eq(Object.fromEntries(Object.keys(body).map((k) => [k, old[k]])), body)
  )
    return {
      targets: [{ mode: 'diary', id: r.date, label: r.date + ' 日記' }],
      message: '同じ日記は登録済みです',
    };
  if (
    old &&
    !old.deleted &&
    !confirm(r.date + ' の日記を更新しますか？ 自己評価は維持し、旧版を履歴に残します。')
  )
    throw Error('日記の更新を中止しました');
  let revisions = [...(old?.revisions || [])];
  if (old && !old.deleted) {
    let { revisions: ignore, ...previous } = old;
    revisions.push(previous);
  }
  d.items[r.date] = {
    ...body,
    self: text417Map(old?.self),
    revisions,
    created: old?.created || now,
    updated: now,
  };
  return {
    targets: [{ mode: 'diary', id: r.date, label: r.date + ' 日記' }],
    message: '日記を保存しました（1行・5行・10行・詳しいまとめ）',
  };
}
function diary418PortalTopics(date) {
  let out = new Set(),
    same = (t) => {
      try {
        return !!t && diary418Today(new Date(t)) === date;
      } catch (_) {
        return false;
      }
    };
  for (let e of Object.values(state.dailyActivity || {})) {
    if (!e.cancelled && same(e.time) && e.key) {
      try {
        out.add(
          '資格｜' +
            activityDateLabel(e.key) +
            '｜' +
            (e.kind === 'open' ? '閲覧' : e.kind === 'registered' ? '登録' : e.kind),
        );
      } catch (_) {}
    }
  }
  for (let [id, r] of text417Rows()) {
    for (let l of Object.values(r.links || {}))
      if (same(l.created)) out.add('テキスト｜' + text417Label(r) + '｜解説登録');
    if (Object.values(r.views || {}).some(same)) out.add('テキスト｜' + text417Label(r) + '｜閲覧');
  }
  for (let [rows, events, label] of [
    [paperRows(), paperData().events, '論文'],
    [workRows(), workData().events, '自治体実務'],
  ]) {
    let map = new Map(rows);
    for (let e of Object.values(events || {}))
      if (same(e.time) && map.has(e.id)) {
        let r = map.get(e.id);
        out.add(label + '｜' + (r.name || r.titleJa || r.title) + '｜' + e.kind);
      }
  }
  return [...out];
}
function diary418Prompt(date, notes, topics) {
  let scores = Object.fromEntries(
    Object.keys(diary418Metrics).map((k) => [k, { value: null, reason: '' }]),
  );
  return `【Study Portal 日記 Ver.5.0.1】対象日：${diary418Date(date)}（日本時間0:00〜23:59）
以下のPortal当日記録と、この日についてアクセス可能な別チャットも含む会話履歴を根拠に、個人の日記を作ってください。実際にアクセスできる当日の履歴を検索・確認して、本人が聞いた項目を分野別に可能な限り一つずつ列挙。質問・学習依頼・相談を含め、同一のものだけ重複整理。会話内容の確認と学習完了は別。質問しただけのことを実行済みと書かない。履歴が取得不能・部分的なら範囲を明示し、全件確認したと偽らない。記録されていない出来事は創作しない。必要なら本人に追記を求める。
Portal当日記録（質問全件ではなく登録・閲覧等）：
${topics.length ? topics.join('\n') : '（未取得または該当記録なし）'}
【本人追加入力】このプロンプトを受け取ったあと、本人は続けて「日記記述欄：」として今日の出来事・感想を音声入力します。まだ入力が無い場合は、まず短く「このあと日記記述欄として今日の出来事・感想を入力してください」と案内してから待ってください。本人記述を受け取ったら、それを最優先の根拠として扱ってください。
【出力】1行まとめ・5行まとめ・10行まとめ・行数指定なしの詳しいまとめをすべて作る。本人の言葉を尊重し、今日したこと、良かったこと、困ったこと、気づき、休息、明日に向けた小さな提案を含む。質問・学習項目は別に全確認項目一覧として整理し、件数と確認範囲を示す。
【数値化】次の各項目は0〜10の整数。${Object.entries(diary418Metrics)
    .map(([k, [n, a]]) => k + ' ' + n + '：' + a)
    .join(
      '；',
    )}。疲労とストレスは高いほど強い。本人の発言に明確な根拠がある場合のみAI推定として入力し、短い根拠を添える。情報不足はnull（0や5にしない）。質問の多さから幸福・健康・集中力を推測しない。医学的診断や人物評価をしない。自分で評価した点はPortal側で別途記録。良し悪しの総合点は作らない。
【登録】本人の確認可能な記述に基づいて日記が完成した場合だけ末尾に次の形式を1つ出す。date変更禁止、verifiedは完成時のみtrue。summary.oneは1行、fiveは5要素、tenは10要素の配列、fullは自由長の文章（不足する出来事を創作せず、必要なら未記録と明示）。questionsは確認済み質問一覧（最大1000、超える場合は分割せずcoverageに明記）。good/bad/tomorrowは短い文字列の配列、coverageは確認した会話・Portal記録と未確認範囲。
STUDY_PORTAL_DIARY_META ${JSON.stringify({ version: 1, type: 'dailyDiary', mode: 'explain', rows: [{ date, summary: { one: '', five: [], ten: [], full: '' }, questions: [], coverage: '', good: [], bad: [], tomorrow: [], scores, verified: false }] })}\n\n【日記記述欄】この下に今日の出来事・感想をマイクで自由に入力してください。\n`;
}
function diary418Draw(rows) {
  const key = $('diary418Metric').value || 'mood',
    src = $('diary418Source').value,
    n = Number($('diary418Period').value),
    end = diary418Today(),
    start = new Date(end + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - n + 1);
  let first = start.toISOString().slice(0, 10),
    days = Array.from({ length: n }, (_, i) => {
      let d = new Date(start);
      d.setUTCDate(d.getUTCDate() + i);
      return d.toISOString().slice(0, 10);
    }),
    map = new Map(rows.map((r) => [r.date, r]));
  let svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 760 245');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', diary418Metrics[key][0] + 'の推移、0から10。未記録日は空白');
  const add = (tag, attrs, content) => {
    let x = document.createElementNS(svg.namespaceURI, tag);
    for (let [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
    if (content !== undefined) x.textContent = content;
    svg.append(x);
    return x;
  };
  let xx = (i) => 44 + (i * 690) / Math.max(1, n - 1),
    yy = (v) => 205 - v * 17;
  for (let v of [0, 2, 4, 6, 8, 10]) {
    add('line', { x1: 44, x2: 734, y1: yy(v), y2: yy(v), stroke: 'currentColor', opacity: '.18' });
    add(
      'text',
      { x: 34, y: yy(v) + 4, 'text-anchor': 'end', fill: 'currentColor', 'font-size': 12 },
      v,
    );
  }
  for (let i of [
    ...new Set([
      0,
      Math.floor((n - 1) / 4),
      Math.floor((n - 1) / 2),
      Math.floor(((n - 1) * 3) / 4),
      n - 1,
    ]),
  ])
    add(
      'text',
      { x: xx(i), y: 230, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 },
      days[i].slice(5),
    );
  let series = [
      ['self', '#2f9470', '自己評価（実線）'],
      ['ai', '#b67c35', 'AI推定（破線）'],
    ].filter((r) => src === 'both' || src === r[0]),
    stats = [];
  for (let [s, color, label] of series) {
    let last = null,
      vals = [];
    days.forEach((date, i) => {
      let r = map.get(date),
        v = s === 'self' ? r?.self?.[key] : r?.scores?.[key]?.value;
      if (!Number.isInteger(v) || v < 0 || v > 10) {
        last = null;
        return;
      }
      vals.push(v);
      if (last)
        add('line', {
          x1: xx(last.i),
          y1: yy(last.v),
          x2: xx(i),
          y2: yy(v),
          stroke: color,
          'stroke-width': 2.5,
          'stroke-dasharray': s === 'ai' ? '5 3' : 'none',
        });
      let dot = add('circle', { cx: xx(i), cy: yy(v), r: 3.5, fill: color });
      let t = document.createElementNS(svg.namespaceURI, 'title');
      t.textContent = date + ' ' + label + ' ' + v;
      dot.append(t);
      last = { i, v };
    });
    stats.push(
      label +
        '：' +
        (vals.length
          ? `${vals.length}日・平均 ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}`
          : '記録なし'),
    );
  }
  const root = $('diary418Chart');
  root.replaceChildren(svg);
  $('diary418Stats').textContent =
    first +
    '～' +
    end +
    ' ｜ ' +
    stats.join(' ｜ ') +
    ' ｜ 欠測は補間しません。' +
    diary418Metrics[key][1];
}
function diary418Render() {
  let rows = Object.values(diary418Data().items)
    .filter((r) => !r.deleted)
    .sort((a, b) => b.date.localeCompare(a.date));
  diary418Draw(rows);
  diary418ChronicleRender();
  const root = $('diary418List'),
    q = $('diary418Search').value.toLowerCase(),
    month = $('diary418Month').value,
    len = $('diary418Length').value;
  root.replaceChildren();
  for (let r of rows.filter(
    (r) =>
      (!month || r.date.startsWith(month)) && (!q || JSON.stringify(r).toLowerCase().includes(q)),
  )) {
    let card = el('section', '', 'card diary418entry');
    card.dataset.date = r.date;
    let h = el('h3', r.date);
    card.append(
      h,
      el(
        'p',
        Array.isArray(r.summary[len]) ? r.summary[len].join('\n') : r.summary[len],
        'diary418summary',
      ),
    );
    function details(title, items) {
      let d = el('details'),
        s = el('summary', title);
      d.append(s);
      for (let x of items) d.append(el('p', x));
      card.append(d);
    }
    details('今日の質問・学習項目（' + r.questions.length + '件・確認できた範囲）', [
      r.coverage,
      ...r.questions,
    ]);
    details('良かったこと／困ったこと／明日へ', [
      ...r.good.map((v) => '良：' + v),
      ...r.bad.map((v) => '困：' + v),
      ...r.tomorrow.map((v) => '明日：' + v),
    ]);
    let d = el('details');
    d.append(el('summary', '感情・生活の評価（自己評価を編集）'));
    let grid = el('div', '', 'text417fields'),
      inputs = {};
    for (let [key, [name, anchor]] of Object.entries(diary418Metrics)) {
      let label = el('label', name + ' ｜ AI ' + (r.scores[key]?.value ?? '未評価'));
      let i = document.createElement('input');
      i.type = 'number';
      i.min = 0;
      i.max = 10;
      i.step = 1;
      i.placeholder = '未評価';
      i.value = r.self?.[key] ?? '';
      inputs[key] = i;
      label.append(
        el('small', anchor, 'muted'),
        el('small', r.scores[key]?.reason || 'AI推定根拠なし', 'muted'),
        i,
      );
      grid.append(label);
    }
    d.append(grid);
    let save = el('button', '自己評価を保存', 'primary');
    save.onclick = () => {
      try {
        let self = {};
        for (let [k, i] of Object.entries(inputs)) {
          if (i.value === '') continue;
          if (!i.checkValidity() || !Number.isInteger(Number(i.value)))
            throw Error('0～10の整数を入力してください');
          self[k] = Number(i.value);
        }
        diary418Data().items[r.date] = {
          ...diary418Data().items[r.date],
          self,
          updated: new Date().toISOString(),
        };
        persist();
        diary418Render();
      } catch (e) {
        alert(e.message);
      }
    };
    d.append(save);
    card.append(d);
    if (r.revisions?.length)
      details(
        '以前の版（' + r.revisions.length + '件）',
        r.revisions.map((x) => x.updated + '\n' + x.summary.full),
      );
    let actions = el('div', '', 'row');
    let worldBtn = el('button', 'この日の統合出力を準備', 'small');
    worldBtn.onclick = () => {
      window.world500OpenDiary?.(r.date);
      const tools = document.getElementById('world527BundleTools');
      if (tools) tools.open = true;
      document
        .getElementById('world502DiarySummary')
        ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    actions.append(worldBtn);
    let world = el('button', 'この日の世界観測', 'small');
    world.onclick = () => window.world500OpenLog?.(r.date);
    actions.append(world);
    if (sp47Conversation(r.url)) {
      let open = el('button', '元のChatGPT会話を開く ↗', 'small');
      open.onclick = () => window.open(r.url, '_blank', 'noopener,noreferrer');
      actions.append(open);
    }
    let del = el('button', '日記を一覧から削除', 'small');
    del.onclick = () => {
      if (
        confirm('この日記を一覧から削除しますか？ バックアップ・同期履歴に残る場合があります。')
      ) {
        diary418Data().items[r.date] = { ...r, deleted: true, updated: new Date().toISOString() };
        persist();
        diary418Render();
      }
    };
    actions.append(del);
    card.append(actions);
    root.append(card);
  }
  if (!root.children.length) root.append(el('p', '日記がまだありません。', 'muted'));
}
function diary418Focus(id) {
  window.world500OpenDiary?.(id);
  $('diary418Month').value = id.slice(0, 7);
  $('diary418Search').value = '';
  diary418Render();
  let c = [...$('diary418List').children].find((x) => x.dataset.date === id);
  if (c) sp40Highlight(c);
}
$('diary418Date').value = diary418Today();
$('diary418Metric').replaceChildren(
  ...Object.entries(diary418Metrics).map(([k, v]) => new Option(v[0], k)),
);
function diary418BuildPrompt() {
  let date = diary418Date($('diary418Date').value),
    topics = $('diary418Include').checked ? diary418PortalTopics(date) : [],
    prompt = diary418Prompt(date, '', topics);
  $('diary418Prompt').value = prompt;
  return prompt;
}
$('diary418PromptBtn').onclick = () => {
  try {
    diary418BuildPrompt();
    copyGenreText($('diary418Prompt').value);
    $('diary418Status').textContent =
      'コピーしました。ChatGPTへ貼り付けたあと、続けて「日記記述欄」として今日の出来事・感想を音声入力してください。';
  } catch (e) {
    $('diary418Status').textContent = e.message;
  }
};
if ($('diary418Open'))
  $('diary418Open').onclick = () => {
    try {
      let prompt = diary418BuildPrompt();
      copyGenreText(prompt);
      window.open('https://chatgpt.com/', '_blank', 'noopener');
      $('diary418Status').textContent =
        'コピーしてChatGPTを開きました。貼り付け後、続けて「日記記述欄」として今日の出来事・感想を音声入力してください。';
    } catch (e) {
      $('diary418Status').textContent = e.message;
    }
  };
for (let id of [
  'diary418Period',
  'diary418Metric',
  'diary418Source',
  'diary418Month',
  'diary418Search',
  'diary418Length',
])
  $(id).addEventListener(id === 'diary418Search' ? 'input' : 'change', diary418Render);

/* CHRONICLE: read-only views of the existing diary records. */
function diary418Shift(date, delta) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
function diary418ChronicleInit() {
  const host = $('world500DiaryContent');
  const record = $('diary418Open').closest('section');
  const chart = $('diary418Chart').closest('section');
  const list = $('diary418List').closest('section');
  const world = $('world502DiarySummary').closest('section');
  const root = el('section', '', 'card chronicle-dashboard');
  root.id = 'diary418Dashboard';
  const style = el('style');
  style.textContent = `
    .chronicle-dashboard .chronicle-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0}
    .chronicle-dashboard .chronicle-tile{background:var(--inset);border:1px solid var(--line);border-radius:10px;padding:12px;min-width:0}
    .chronicle-dashboard .chronicle-value{font-size:22px;font-weight:700;margin:4px 0;overflow-wrap:anywhere}
    .chronicle-dashboard .chronicle-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:10px 0}
    .chronicle-dashboard .chronicle-day{min-height:38px;padding:5px;text-align:center;font-size:13px}
    .chronicle-dashboard .chronicle-day[data-recorded="true"]{background:var(--done-bg);color:var(--done-ink)}
    .chronicle-dashboard .chronicle-day[aria-current="date"]{outline:2px solid var(--accent);outline-offset:-2px;font-weight:700}
    .chronicle-dashboard .chronicle-heat-scroll{overflow-x:auto;padding:5px 0}
    .chronicle-dashboard .chronicle-heat{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,12px);grid-auto-columns:12px;gap:3px;width:max-content}
    .chronicle-dashboard .chronicle-heat button{padding:0;border-radius:3px;min-width:0;min-height:0;background:var(--inset)}
    .chronicle-dashboard .chronicle-heat button[data-recorded="true"]{background:var(--accent)}
    .chronicle-dashboard .chronicle-heat button[aria-current="date"]{outline:2px solid var(--txt)}
    .chronicle-dashboard .chronicle-past{border-top:1px solid var(--line);padding:10px 0}
    .chronicle-dashboard .chronicle-past p{margin:6px 0;overflow-wrap:anywhere}
    .chronicle-dashboard .chronicle-tab[aria-pressed="true"]{border-color:var(--accent);color:var(--accent);font-weight:700}
    .chronicle-dashboard button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .chronicle-record-help{margin-top:12px}
  `;
  document.head.append(style);
  host.prepend(root, record);
  host.append(world, chart, list);
  const help = el('details', '', 'chronicle-record-help');
  help.append(el('summary', '記録方法・プライバシーについて'));
  for (const p of [...record.children].filter((node) => node.tagName === 'P' && !node.id))
    help.append(p);
  record.append(help);
  record.querySelector('h2').textContent = '選択日の記録';
  $('diary418Open').textContent = 'ChatGPTで振り返る ↗';
  $('diary418PromptBtn').textContent = '記録プロンプトをコピー';
  list.querySelector('h2').textContent = '人生記録タイムライン';
  for (const id of [
    'world500Date',
    'world500Prev',
    'world500Yesterday',
    'world500Today',
    'world500Tomorrow',
    'world500Next',
  ])
    $(id).addEventListener(id === 'world500Date' ? 'change' : 'click', () =>
      queueMicrotask(diary418ChronicleRender),
    );
  new MutationObserver(diary418ChronicleRender).observe($('world502DiarySummary'), {
    childList: true,
    subtree: true,
  });
  return root;
}
let diary418ChronicleMode = 'calendar';
let diary418ChronicleMonth = '';
let diary418ChronicleSelected = '';
function diary418ChronicleRender() {
  const root = $('diary418Dashboard') || diary418ChronicleInit();
  const today = diary418Today();
  const selected = $('diary418Date').value || today;
  const rows = Object.values(diary418Data().items)
    .filter((r) => !r.deleted)
    .sort((a, b) => b.date.localeCompare(a.date));
  const map = new Map(rows.map((r) => [r.date, r]));
  const recent = rows.filter(
    (r) => r.date >= diary418Shift(today, -29) && r.date <= today,
  );
  const self = recent
    .map((r) => r.self?.mood)
    .filter((v) => Number.isInteger(v) && v >= 0 && v <= 10);
  let streak = 0;
  let cursor = map.has(today) ? today : diary418Shift(today, -1);
  while (map.has(cursor)) {
    streak++;
    cursor = diary418Shift(cursor, -1);
  }
  if (selected !== diary418ChronicleSelected) {
    diary418ChronicleSelected = selected;
    diary418ChronicleMonth = selected.slice(0, 7);
  }
  const openDay = (date) => {
    window.world500OpenDiary?.(date);
    $('diary418Month').value = date.slice(0, 7);
    $('diary418Search').value = '';
    diary418Render();
    const entry = [...$('diary418List').children].find((node) => node.dataset.date === date);
    (entry || $('diary418Open')).scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const button = (label, action, cls = 'small') => {
    const b = el('button', label, cls);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  root.replaceChildren(
    el('div', '05 / CHRONICLE', 'muted'),
    el('h2', '人生記録ダッシュボード'),
    el('p', selected + ' ｜ ' + (map.has(selected) ? '記録済み' : '未記録'), 'muted'),
  );
  const metrics = el('div', '', 'chronicle-metrics');
  for (const [label, value, detail] of [
    ['累計記録', rows.length + '日', '削除済みを除く'],
    ['連続記録', streak + '日', '今日または昨日まで'],
    ['質問・学習項目', map.has(selected) ? (map.get(selected).questions?.length || 0) + '件' : '未記録', '選択日の確認済み一覧'],
    ['平均気分', self.length ? (self.reduce((a, b) => a + b, 0) / self.length).toFixed(1) : '未評価', '直近30日・自己評価 ' + self.length + '日'],
  ]) {
    const tile = el('div', '', 'chronicle-tile');
    tile.append(el('small', label), el('div', value, 'chronicle-value'), el('small', detail));
    metrics.append(tile);
  }
  root.append(metrics);
  const tabs = el('div', '', 'row');
  for (const [mode, name] of [
    ['calendar', 'カレンダー'],
    ['year', '年間記録'],
    ['past', '過去の今日'],
    ['review', '振り返り'],
  ]) {
    const b = button(name, () => {
      diary418ChronicleMode = mode;
      diary418ChronicleRender();
    }, 'small chronicle-tab');
    b.setAttribute('aria-pressed', String(diary418ChronicleMode === mode));
    tabs.append(b);
  }
  root.append(tabs);
  const dateButton = (date, label, cls) => {
    const b = button(label, () => openDay(date), cls);
    b.dataset.recorded = String(map.has(date));
    b.title = date + '｜' + (map.has(date) ? '記録済み' : '未記録');
    b.setAttribute('aria-label', b.title);
    if (date === selected) b.setAttribute('aria-current', 'date');
    return b;
  };
  const month = diary418ChronicleMonth;
  if (diary418ChronicleMode === 'calendar' || diary418ChronicleMode === 'year') {
    const yearly = diary418ChronicleMode === 'year';
    const nav = el('div', '', 'row');
    const step = (delta) => {
      const d = new Date(month + '-01T00:00:00Z');
      d.setUTCMonth(d.getUTCMonth() + delta * (yearly ? 12 : 1));
      diary418ChronicleMonth = d.toISOString().slice(0, 7);
      diary418ChronicleRender();
    };
    nav.append(
      button('←', () => step(-1)),
      el('strong', yearly ? month.slice(0, 4) + '年' : month),
      button('→', () => step(1)),
    );
    root.append(nav);
    const first = (yearly ? month.slice(0, 4) + '-01' : month) + '-01';
    const next = new Date(first + 'T00:00:00Z');
    next.setUTCMonth(next.getUTCMonth() + (yearly ? 12 : 1));
    const end = next.toISOString().slice(0, 10);
    const grid = el('div', '', yearly ? 'chronicle-heat' : 'chronicle-calendar');
    if (!yearly)
      for (const weekday of ['月', '火', '水', '木', '金', '土', '日'])
        grid.append(el('small', weekday));
    const offset = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
    for (let i = 0; i < offset; i++) grid.append(el('span'));
    let count = 0;
    for (let date = first; date < end; date = diary418Shift(date, 1)) {
      if (map.has(date)) count++;
      grid.append(dateButton(date, yearly ? '' : String(Number(date.slice(-2))), yearly ? 'small' : 'chronicle-day'));
    }
    if (yearly) {
      const scroll = el('div', '', 'chronicle-heat-scroll');
      scroll.append(grid);
      root.append(scroll);
    } else root.append(grid);
    root.append(el('p', count + '日記録済み ｜ 色付きは記録あり・日付を選ぶとその日の記録へ移動', 'muted'));
  } else if (diary418ChronicleMode === 'past') {
    const base = new Date(selected + 'T00:00:00Z');
    const priorMonth = new Date(base);
    priorMonth.setUTCDate(1);
    priorMonth.setUTCMonth(priorMonth.getUTCMonth() - 1);
    const monthEnd = new Date(priorMonth);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
    priorMonth.setUTCDate(Math.min(base.getUTCDate(), monthEnd.getUTCDate()));
    const priorYear = new Date(base);
    priorYear.setUTCFullYear(priorYear.getUTCFullYear() - 1);
    if (priorYear.getUTCMonth() !== base.getUTCMonth()) priorYear.setUTCDate(0);
    for (const [label, date] of [
      ['1週間前', diary418Shift(selected, -7)],
      ['1か月前', priorMonth.toISOString().slice(0, 10)],
      ['1年前', priorYear.toISOString().slice(0, 10)],
    ]) {
      const card = el('div', '', 'chronicle-past');
      card.append(
        el('strong', label + ' ｜ ' + date),
        el('p', map.get(date)?.summary?.one || 'この日の記録はありません。'),
        button('この日を開く', () => openDay(date)),
      );
      root.append(card);
    }
  } else {
    for (const [label, start] of [
      ['直近7日', diary418Shift(selected, -6)],
      ['直近30日', diary418Shift(selected, -29)],
      ['選択年', selected.slice(0, 4) + '-01-01'],
    ]) {
      const period = rows.filter((r) => r.date >= start && r.date <= selected);
      const card = el('div', '', 'chronicle-past');
      card.append(el('strong', label + ' ｜ ' + period.length + '日記録'));
      if (!period.length) card.append(el('p', '対象期間の記録がありません。', 'muted'));
      else {
        const lines = period.map((r) => r.date + '｜' + (r.summary?.one || 'まとめなし'));
        const detail = el('details');
        detail.append(el('summary', '記録された出来事を振り返る'));
        for (const line of lines) detail.append(el('p', line));
        card.append(
          el('p', '確認済み質問・学習項目の延べ件数：' + period.reduce((n, r) => n + (r.questions?.length || 0), 0)),
          detail,
          button('振り返り資料をコピー', () => copyGenreText([label, ...lines].join('\n'))),
        );
      }
      root.append(card);
    }
    root.append(el('p', '保存済み記録の集計です。AI推定・学習完了・因果関係を新たに判定しません。', 'muted'));
  }
}
