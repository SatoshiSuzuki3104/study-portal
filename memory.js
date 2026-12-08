/* Study Portal 4.1.1: private, non-diagnostic recall practice. No network or microphone. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    p = $('memoryPane'),
    key = 'sp410.memory.local.v1';
  if (!p) return;
  const types = {
    forward: '数字の順唱',
    backward: '数字の逆唱',
    sentence: '短文の復唱',
    instruction: '業務指示の再現',
    story: '説明の要点・Teach-back',
    review: '間隔を空けた想起',
  };
  const words = [
    'りんご',
    '時計',
    '傘',
    '机',
    '電車',
    '手袋',
    '窓',
    '鉛筆',
    '山',
    '封筒',
    '花',
    '鍵',
    '靴',
    '橋',
    '本',
    '皿',
    '鳥',
    '帽子',
    '雲',
    '箱',
    '鏡',
    '船',
    '椅子',
    '茶碗',
    '石',
    '犬',
    '財布',
    '新聞',
  ];
  const things = [
    '照明器具',
    '点検記録',
    '設備台帳',
    '図面',
    'ポンプの仕様書',
    '工事写真',
    '参考見積',
    '検査記録',
    '分電盤の資料',
    '工程表',
    '照度測定表',
    '空調設備の資料',
  ];
  const actions = [
    '確認してください',
    '一覧にまとめてください',
    '担当者に提出してください',
    '記載漏れを確認してください',
  ];
  const times = [
    '今日の午後３時まで',
    '明日の午前１０時まで',
    '金曜日の正午まで',
    '今日の終業まで',
  ];
  const people = ['係長', '担当者', '先輩職員', 'チーム'];
  const stories = [
    [
      'ポンプは水を移動させる装置です。流量は単位時間に流れる水の量です。揚程は水に与えるエネルギーを高さで表したものです。',
      ['水を移動', '流量＝単位時間の水量', '揚程＝エネルギーを高さで表す'],
    ],
    [
      '断熱材は熱の移動を抑えます。換気は室内の汚染物質を排出します。どちらも室内環境に関係します。',
      ['断熱＝熱移動を抑える', '換気＝汚染物質を排出', '室内環境に関係'],
    ],
    [
      '変圧器は交流電圧を変換します。電磁誘導を利用します。周波数は基本的に変わりません。',
      ['交流電圧を変換', '電磁誘導', '周波数は基本的に不変'],
    ],
    [
      '気温が露点まで下がると水蒸気が凝結しやすくなります。雲や霧は小さな水滴などでできています。霧は地表近くに生じます。',
      ['露点まで低下すると凝結', '雲や霧＝小さな水滴など', '霧＝地表近く'],
    ],
    [
      '点検記録は設備の状態を把握する資料です。異常があれば内容と時刻を記録します。必要に応じて責任者に報告します。',
      ['設備の状態把握', '異常の内容と時刻', '必要に応じ責任者へ報告'],
    ],
    [
      '工事写真は施工状況を確認する資料です。完成後に見えなくなる部分も記録します。写真と図面を照合すると位置が分かります。',
      ['施工状況の確認', '隠れる部分を記録', '図面と照合して位置を確認'],
    ],
  ];
  const pick = (a) => a[Math.floor(Math.random() * a.length)],
    shuffle = (a) => {
      a = [...a];
      for (let i = a.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
  const day = () =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  const plus = (d, n) => {
    let t = new Date(d + 'T12:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  };
  let data = { records: [], levels: {}, cards: [] },
    q = null,
    stage = 'idle',
    timer = null,
    token = 0,
    storeOK = true;
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null');
    if (raw && Array.isArray(raw.records) && Array.isArray(raw.cards) && raw.levels) data = raw;
  } catch (e) {
    storeOK = false;
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      $('memStorage').textContent = 'このブラウザ内に保存済み（クラウド同期なし）';
    } catch (e) {
      $('memStorage').textContent = '保存できませんでした。JSONを書き出してください。';
    }
  }
  function node(tag, text, cl) {
    let n = document.createElement(tag);
    n.textContent = text;
    if (cl) n.className = cl;
    return n;
  }
  function btn(text, fn) {
    let b = node('button', text, 'small');
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function setStatus(t) {
    $('memStatus').textContent = t;
  }
  function currentLevel(type) {
    return Math.min(
      type === 'forward' || type === 'backward' ? 8 : type === 'sentence' ? 4 : 3,
      Math.max(
        type === 'forward' || type === 'backward' ? 2 : 1,
        Number(data.levels[type]?.level) || (type === 'forward' ? 3 : type === 'backward' ? 2 : 1),
      ),
    );
  }
  function due() {
    return data.cards.filter((c) => c.due <= day());
  }
  function make(type, l) {
    if (type === 'forward' || type === 'backward') {
      let a = Array.from({ length: l }, () => String(1 + Math.floor(Math.random() * 9)));
      return {
        type,
        l,
        text: a.join('、'),
        answer: (type === 'backward' ? [...a].reverse() : a).join(''),
        parts: [],
      };
    }
    if (type === 'sentence') {
      let a = pick(things),
        b = pick(actions),
        c = pick(times),
        d = pick(people);
      let parts = [a, b];
      if (l >= 2) parts.unshift(c);
      if (l >= 3) parts.splice(parts.length - 1, 0, d + 'と一緒に');
      if (l >= 4) parts.splice(parts.length - 1, 0, '最新版を');
      let text = `${l >= 2 ? c + 'に間に合うよう、' : ''}${l >= 3 ? d + 'と一緒に、' : ''}${a}${l >= 4 ? 'の最新版を' : 'を'}${b}。`;
      return { type, l, text, answer: text, parts: [] };
    }
    if (type === 'instruction') {
      let a = pick(things),
        b = pick(actions),
        c = pick(times),
        d = pick(people),
        parts = [a, b];
      if (l >= 2) parts.unshift(c);
      if (l >= 3) parts.push(d + 'への報告');
      return {
        type,
        l,
        text: `${l >= 2 ? c + 'に間に合うよう、' : ''}${a}を${b}。${l >= 3 ? d + 'に結果を報告してください。' : ''}`,
        parts,
      };
    }
    if (type === 'story') {
      let [text, parts] = pick(stories);
      return { type, l: 1, text, parts };
    }
    let card = due().sort((a, b) => a.due.localeCompare(b.due))[0];
    if (card)
      return {
        type,
        l: 1,
        text: '前に覚えた単語を思い出してください。手がかり：' + card.cue,
        parts: card.words,
        card,
        recall: true,
      };
    let list = shuffle(words).slice(0, 3),
      cue = '単語セット ' + (data.cards.length + 1) + '（' + day() + '）';
    return {
      type,
      l: 1,
      text: list.join('、'),
      parts: list,
      card: {
        id: Date.now() + '-' + Math.random(),
        cue,
        words: list,
        step: 0,
        due: plus(day(), 1),
      },
    };
  }
  function stop() {
    token++;
    clearTimeout(timer);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  function reset() {
    stop();
    q = null;
    stage = 'idle';
    $('memStimulus').textContent = '';
    $('memResponse').value = '';
    $('memResult').replaceChildren();
    $('memResponseBox').hidden = true;
    $('memReveal').hidden = true;
    $('memStart').disabled = false;
    setStatus('課題を選択して開始してください。');
    renderBench413();
  }
  function answerPhase(t) {
    if (!q) return;
    stage = 'answer';
    $('memStimulus').textContent = '';
    $('memResponseBox').hidden = false;
    $('memReveal').hidden = false;
    $('memReveal').disabled = false;
    setStatus(
      t || '画面を見ずに声に出して復唱し、回答を入力するか、口頭回答後に答え合わせしてください。',
    );
  }
  function present(visual) {
    if (!q) return;
    stop();
    const id = token;
    stage = 'present';
    $('memResponseBox').hidden = true;
    $('memReveal').hidden = true;
    $('memResult').replaceChildren();
    $('memStimulus').textContent = '';
    if (q.recall) {
      $('memStimulus').textContent = q.text;
      answerPhase();
      $('memStimulus').textContent = q.text;
      return;
    }
    q.modality = visual ? 'visual' : 'audio';
    if (visual) {
      $('memStimulus').textContent = q.text;
      setStatus('表示中。消えたら復唱してください。');
      timer = setTimeout(
        () => {
          if (id === token) answerPhase();
        },
        q.type === 'forward' || q.type === 'backward'
          ? q.l * 1000
          : Math.max(3500, q.text.length * 150),
      );
      return;
    }
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      stage = 'ready';
      setStatus('音声非対応です。文字表示で練習するか、別端末を使用してください。');
      return;
    }
    let u = new SpeechSynthesisUtterance(q.text);
    u.lang = 'ja-JP';
    u.rate = q.type === 'forward' || q.type === 'backward' ? 0.72 : 0.9;
    const ja = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ja') && v.localService);
    if (!ja) {
      stage = 'ready';
      setStatus(
        '端末内の日本語音声を確認できません。文字で練習するか、端末の日本語音声を設定してください。',
      );
      return;
    }
    u.voice = ja;
    u.onend = () => {
      if (id === token) {
        clearTimeout(timer);
        answerPhase();
      }
    };
    u.onerror = () => {
      if (id === token) {
        clearTimeout(timer);
        stage = 'ready';
        setStatus('音声の再生に失敗しました。文字表示で練習できます。');
      }
    };
    timer = setTimeout(() => {
      if (id === token && stage === 'present') {
        stop();
        stage = 'ready';
        setStatus('音声が完了しませんでした。文字表示で再試行してください。');
      }
    }, 45000);
    setStatus('読み上げ中。聞き終えてから復唱してください。');
    speechSynthesis.speak(u);
  }
  function start() {
    reset();
    let type = $('memType').value;
    const fixed = $('memFixed413').value;
    q = make(
      type,
      fixed !== 'auto' && ['forward', 'backward', 'sentence', 'instruction'].includes(type)
        ? Number(fixed)
        : currentLevel(type),
    );
    q.fixed = fixed !== 'auto' && ['forward', 'backward', 'sentence', 'instruction'].includes(type);
    $('memStart').disabled = true;
    if (q.recall) {
      q.modality = 'delayed';
      present(false);
    } else present($('memModality').value === 'visual');
  }
  function reveal() {
    if (stage !== 'answer' || !q) return;
    stage = 'grading';
    $('memReveal').disabled = true;
    let out = $('memResult');
    out.replaceChildren();
    out.append(node('h3', '答え合わせ'));
    if (q.answer) out.append(node('p', q.answer, 'mem-answer'));
    if (q.parts.length) out.append(node('p', '確認する要素：' + q.parts.join(' ／ ')));
    if (q.type === 'forward' || q.type === 'backward') {
      let v = $('memResponse')
        .value.normalize('NFKC')
        .replace(/[\s、,・-]/g, '');
      if (v) {
        let good = v === q.answer;
        out.append(node('p', good ? '一致しました。' : '一致しませんでした。'));
        record(good ? 1 : 0, 1, 'typed');
        return;
      }
      out.append(node('p', '口頭回答を自分で判定してください。'));
      out.append(
        btn('一致した', () => record(1, 1, 'self')),
        btn('一致しなかった', () => record(0, 1, 'self')),
      );
      return;
    }
    out.append(
      node(
        'p',
        q.type === 'sentence'
          ? '文全体を正確に復唱できたかを自己採点してください。'
          : '答えを見る前に思い出せた要素だけを選択してください。',
      ),
    );
    if (q.type === 'sentence') {
      out.append(
        btn('正確に復唱', () => record(1, 1, 'self')),
        btn('一部違った／忘れた', () => record(0, 1, 'self')),
      );
      return;
    }
    let checks = q.parts.map((s, i) => {
      let lab = node('label', '');
      lab.className = 'mem-check';
      let cb = document.createElement('input');
      cb.type = 'checkbox';
      lab.append(cb, document.createTextNode(s));
      out.append(lab);
      return cb;
    });
    out.append(
      btn('採点して記録', () =>
        record(checks.filter((c) => c.checked).length, checks.length, 'self'),
      ),
    );
  }
  function record(score, max, method) {
    if (stage !== 'grading' || !q) return;
    stage = 'done';
    let t = q.type,
      full = score === max;
    let extra =
      t === 'review'
        ? {
            recall: !!q.recall,
            ...(q.recall && q.card.lastStudyDay
              ? {
                  intervalDays: Math.round(
                    (Date.parse(day()) - Date.parse(q.card.lastStudyDay)) / 86400000,
                  ),
                }
              : {}),
          }
        : {};
    data.records.push({
      day: day(),
      type: t,
      level: q.l,
      score,
      max,
      method,
      modality: q.modality || 'unknown',
      ...extra,
    });
    if (!q.fixed && ['forward', 'backward', 'sentence', 'instruction'].includes(t)) {
      let l = q.l,
        old = data.levels[t] || {},
        streak = full ? (old.streak || 0) + 1 : 0,
        fail = full ? 0 : (old.fail || 0) + 1;
      if (streak >= 2) {
        l++;
        streak = 0;
      }
      if (fail >= 2) {
        l--;
        fail = 0;
      }
      data.levels[t] = {
        level: Math.max(
          t === 'forward' || t === 'backward' ? 2 : 1,
          Math.min(t === 'forward' || t === 'backward' ? 8 : t === 'sentence' ? 4 : 3, l),
        ),
        streak,
        fail,
      };
    }
    if (t === 'review') {
      q.card.lastStudyDay = day();
      if (q.recall) {
        q.card.step = full ? Math.min(3, q.card.step + 1) : 0;
        q.card.due = plus(day(), [1, 3, 7, 14][q.card.step]);
      } else {
        data.cards.push(q.card);
      }
    }
    save();
    $('memResult').append(
      node(
        'p',
        `記録：${score}/${max}　${method === 'self' ? '自己採点' : '入力一致'}。${t === 'review' ? ' 次回想起：' + q.card.due : ''}`,
      ),
    );
    $('memResult')
      .querySelectorAll('button,input')
      .forEach((n) => (n.disabled = true));
    $('memStart').disabled = false;
    $('memReveal').hidden = true;
    setStatus('終了。疲れていればここで休んでください。');
    render();
  }
  function render() {
    let today = data.records.filter((r) => r.day === day());
    $('memToday').textContent = today.length + '回';
    $('memDue').textContent = due().length + 'セット';
    $('memDays').textContent = new Set(data.records.map((r) => r.day)).size + '日';
    let root = $('memHistory');
    root.replaceChildren();
    for (let t of Object.keys(types)) {
      let r = data.records.filter((x) => x.type === t),
        a = r.slice(-10),
        s = a.reduce((n, x) => n + x.score, 0),
        m = a.reduce((n, x) => n + x.max, 0);
      let row = node('div', '', 'mem-history-row');
      row.append(
        node('strong', types[t]),
        node(
          'span',
          r.length ? `${r.length}回｜直近${a.length}回 ${s}/${m}（難度・方式が混在）` : '未記録',
          'muted',
        ),
      );
      root.append(row);
    }
    let h = $('memRecent');
    h.replaceChildren();
    for (let r of data.records.slice(-20).reverse())
      h.append(
        node(
          'div',
          `${r.day}　${types[r.type]}　難度${r.level}　${r.score}/${r.max}　${r.modality === 'audio' ? '音声' : r.modality === 'visual' ? '文字' : '遅延想起'}・${r.method === 'self' ? '自己採点' : '入力一致'}`,
          'muted',
        ),
      );
    renderBench413();
  }
  /* 4.1.3: reference values and practice-only benchmarks. Existing records are read without migration. */
  const benchmark413 = {
    forward: {
      levels: [2, 3, 4, 5, 6, 7, 8],
      goal: '6桁で安定 → 7桁 → 8桁',
      desc: ['入門', '基礎', '基礎練習', '中間目標', '次の目標', '発展目標', '現行上限'],
      ref: '31〜40歳：平均6.38桁、SD 1.09',
      source: 'https://pubmed.ncbi.nlm.nih.gov/22689311/',
    },
    backward: {
      levels: [2, 3, 4, 5, 6, 7, 8],
      goal: '5桁で安定 → 6桁 → 7〜8桁',
      desc: ['入門', '基礎', '中間目標', '次の目標', '発展目標', '発展', '現行上限'],
      ref: '31〜40歳：平均5.16桁、SD 1.04',
      source: 'https://pubmed.ncbi.nlm.nih.gov/22689311/',
    },
    sentence: {
      levels: [1, 2, 3, 4],
      goal: 'Lv.4で直近10問中8問以上を正確に復唱',
      desc: ['対象・作業', '期限を追加', '共同作業者を追加', '最新版という条件を追加'],
      ref: '同一課題の成人標準値は未確認。文の復唱には意味・音韻処理が関与する。',
      source: 'https://pubmed.ncbi.nlm.nih.gov/26374330/',
    },
    instruction: {
      levels: [1, 2, 3],
      goal: 'Lv.3で10問中8問以上を全要素再現。重要な実務指示はメモと照合。',
      desc: ['2要素：対象・作業', '3要素：期限を追加', '4要素：報告先を追加'],
      ref: '同一課題の成人標準値は未確認。Teach-backは理解を確かめる方法で、職務適性の検査ではない。',
      source: 'https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html',
    },
    story: {
      levels: [1],
      goal: '3要点すべてを再現できる問題を直近10問中8問以上。要点再現率90%以上も目安。',
      desc: ['3要点：説明を自分の言葉で再現'],
      ref: '同一課題の成人標準値は未確認。AHRQのTeach-backは理解確認手法。',
      source: 'https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html',
    },
    review: {
      levels: [1, 3, 7, 14],
      goal: '実際に14日以上空けた想起で、10回中8回以上3語すべてを再現',
      desc: ['翌日', '3日以上', '7日以上', '14日以上（現行の最大予定間隔）'],
      ref: '分散学習と想起練習の有効性は研究で支持されるが、日数や達成率は独自設定。',
      source: 'https://doi.org/10.1038/s44159-022-00089-1',
    },
  };
  function benchLevelName413(t, l) {
    return t === 'forward' || t === 'backward'
      ? l + '桁'
      : t === 'review'
        ? l + '日以上'
        : 'Lv.' + l;
  }
  function benchStats413(rs) {
    let a = rs.slice(-10),
      full = a.filter((r) => r.score === r.max).length,
      days = new Set(a.map((r) => r.day)).size,
      stable = a.length === 10 && full >= 8;
    return {
      n: a.length,
      full,
      days,
      stable,
      status: !a.length
        ? '未記録'
        : a.length < 10
          ? '測定中（' + a.length + '/10回）'
          : stable
            ? days >= 2
              ? '安定習得・複数日'
              : '安定習得・同一日'
            : full >= 6
              ? '習得中'
              : '練習継続',
    };
  }
  function renderBench413() {
    let root = $('memBench413'),
      sel = $('memFixed413');
    if (!root || !sel) return;
    let t = $('memType').value,
      b = benchmark413[t],
      digit = t === 'forward' || t === 'backward',
      adaptive = ['forward', 'backward', 'sentence', 'instruction'].includes(t);
    if (sel.dataset.type !== t) {
      sel.dataset.type = t;
      sel.replaceChildren(new Option('自動調整（従来どおり）', 'auto'));
      if (adaptive)
        for (let l of b.levels)
          sel.append(new Option(benchLevelName413(t, l) + ' 固定練習', String(l)));
    }
    $('memFixedBox413').hidden = !adaptive;
    root.replaceChildren();
    root.append(
      node('h3', '達成基準・現在の成績'),
      node(
        'p',
        types[t] +
          '｜現行上限：' +
          (t === 'review' ? '予定間隔14日・3語' : benchLevelName413(t, b.levels.at(-1))),
      ),
    );
    let ref = node('div', '', 'mem-bench-ref413');
    ref.append(
      node(
        'strong',
        digit ? '研究参考値（イタリア成人・標準検査）' : '研究・公的資料から分かること',
      ),
      node('p', b.ref),
    );
    let link = node('a', digit ? 'Monaco et al. (2013)・原典' : '参考資料・原典');
    link.href = b.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    ref.append(link);
    if (digit) {
      ref.append(
        node(
          'p',
          '20〜90歳の健常成人362人全体。31〜40歳の平均と標準偏差（Table 3）。提示速度・言語・採点がPortalと異なるため、直接比較・偏差値・診断には使えません。',
          'muted',
        ),
      );
      let details = node('details', '');
      details.append(node('summary', '全年齢層の研究参考値'));
      let table = node('table', '', 'mem-bench-table413');
      let head = node('tr', '');
      for (let v of ['年齢', '順唱平均', '逆唱平均']) head.append(node('th', v));
      table.append(head);
      for (let vals of [
        ['20〜30', '6.47', '5.07'],
        ['31〜40', '6.38', '5.16'],
        ['41〜50', '6.12', '4.68'],
        ['51〜60', '5.80', '4.66'],
        ['61〜70', '5.70', '4.15'],
        ['71〜80', '5.39', '3.92'],
        ['81〜90', '4.92', '3.60'],
      ]) {
        let tr = node('tr', '');
        for (let v of vals) tr.append(node('td', v));
        table.append(tr);
      }
      details.append(table);
      ref.append(details);
    }
    root.append(ref);
    root.append(
      node('h4', 'Portal独自の練習目標（医学的基準ではありません）'),
      node('p', b.goal),
      node(
        'p',
        '安定習得＝同一難度・提示方式・採点方式の直近10回で8回以上全問正解。複数日とは直近10回が2日以上にまたがる場合。2回連続正解の難度上昇とは別の指標です。',
        'muted',
      ),
    );
    let rs = data.records.filter(
        (r) => r.type === t && Number.isFinite(r.score) && Number.isFinite(r.max) && r.max > 0,
      ),
      groups =
        t === 'review'
          ? [['遅延想起', 'delayed', 'self']]
          : digit
            ? [
                ['音声・入力一致', 'audio', 'typed'],
                ['音声・自己採点', 'audio', 'self'],
                ['文字・入力一致', 'visual', 'typed'],
                ['文字・自己採点', 'visual', 'self'],
              ]
            : [
                ['音声・自己採点', 'audio', 'self'],
                ['文字・自己採点', 'visual', 'self'],
              ];
    if (t === 'review')
      root.append(
        node(
          'p',
          '実経過日数を記録できた復習のみ集計。1〜2日、3〜6日、7〜13日、14日以上に分類。初回学習と旧版の経過日数不明の記録は除外（履歴は保持）。',
          'muted',
        ),
      );
    else if (adaptive)
      root.append(
        node(
          'p',
          '現在の自動難度：' +
            benchLevelName413(t, currentLevel(t)) +
            '。固定練習では自動難度と連続正誤を変更しません。',
        ),
      );
    for (let [label, modality, method] of groups) {
      let sub = rs.filter((r) => r.modality === modality && r.method === method),
        rows = b.levels.map((l, i) => {
          let v = sub.filter((r) =>
            t === 'review'
              ? r.recall === true &&
                Number.isFinite(r.intervalDays) &&
                r.intervalDays >= l &&
                (i === b.levels.length - 1 || r.intervalDays < b.levels[i + 1])
              : r.level === l,
          );
          return { l, v, ...benchStats413(v) };
        });
      let best = rows.filter((r) => r.v.some((x) => x.score === x.max)).at(-1),
        stable = rows.filter((r) => r.stable).at(-1);
      let detail = node('details', '', 'mem-bench-group413');
      detail.open = t === 'review' || modality === $('memModality').value;
      detail.append(
        node(
          'summary',
          label +
            '｜最高正解：' +
            (best ? benchLevelName413(t, best.l) : '未記録') +
            '｜安定：' +
            (stable ? benchLevelName413(t, stable.l) : '未達成'),
        ),
      );
      let wrap = node('div', '', 'mem-bench-scroll413'),
        table = node('table', '', 'mem-bench-table413'),
        head = node('tr', '');
      for (let v of ['難度', '内容・目標', '全正解（直近10回）', '達成状況'])
        head.append(node('th', v));
      table.append(head);
      for (let [i, r] of rows.entries()) {
        let tr = node('tr', '');
        let detail = r.n ? `${r.full}/${r.n}（${Math.round((r.full / r.n) * 100)}%）` : '—';
        if (t === 'story' || t === 'instruction' || t === 'review') {
          let a = r.v.slice(-10),
            n = a.reduce((v, x) => v + x.score, 0),
            m = a.reduce((v, x) => v + x.max, 0);
          if (m) detail += '／要点 ' + Math.round((n / m) * 100) + '%';
        }
        for (let v of [benchLevelName413(t, r.l), b.desc[i], detail, r.status])
          tr.append(node('td', v));
        table.append(tr);
      }
      wrap.append(table);
      detail.append(wrap);
      root.append(detail);
    }
    root.append(
      node(
        'p',
        '集計はこの端末の練習記録に限ります。実務での適性・認知年齢・IQの判定には使用できません。',
        'muted',
      ),
    );
  }
  $('memFixed413').onchange = reset;
  $('memStart').onclick = start;
  $('memReveal').onclick = reveal;
  $('memCancel').onclick = reset;
  $('memVisual').onclick = () => {
    if (q && stage === 'ready') present(true);
    else setStatus('文字で開始するには提示方法を「文字」に変更して開始してください。');
  };
  $('memType').onchange = reset;
  $('memModality').onchange = reset;
  $('memExport').onclick = () => {
    let url = URL.createObjectURL(
      new Blob([JSON.stringify({ format: 'sp410-memory-v1', ...data }, null, 2)], {
        type: 'application/json',
      }),
    );
    let a = document.createElement('a');
    a.href = url;
    a.download = 'StudyPortal_memory_' + day() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('memDelete').onclick = () => {
    if (confirm('この端末の認知・記憶トレーニングの記録だけを削除しますか？')) {
      reset();
      data = { records: [], levels: {}, cards: [] };
      save();
      render();
    }
  };
  $('memCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('memVoicePrompt').value);
      setStatus('音声モード用プロンプトをコピーしました。');
    } catch (e) {
      $('memVoicePrompt').select();
      setStatus('手動でコピーしてください。');
    }
  };
  if ($('memOpen'))
    $('memOpen').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('memVoicePrompt').value);
      } catch (e) {
        $('memVoicePrompt').select();
        setStatus('手動でコピーしてからChatGPTを開いてください。');
        return;
      }
      window.open('https://chatgpt.com/', '_blank', 'noopener');
      setStatus('コピーしてChatGPTを開きました。');
    };
  window.addEventListener('pagehide', stop);
  new MutationObserver(() => {
    if (p.hidden) reset();
  }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
  if (!storeOK) $('memStorage').textContent = '既存の記録の読み込みに失敗しました。';
  render();
  reset();
})();

/* 4.1.1: evidence panel; no changes to practice scoring or storage. */
(() => {
  const select = document.getElementById('memType');
  const box = document.getElementById('memEvidenceBox');
  if (!select || !box) return;
  const update = () => {
    for (const item of box.querySelectorAll('[data-mem-evidence]'))
      item.hidden = item.dataset.memEvidence !== select.value;
  };
  select.addEventListener('change', update);
  update();
})();
