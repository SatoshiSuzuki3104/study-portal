function direct414BookmarkFunction(destination) {
  const ID = 'sp263-panel';
  const selected = String(window.getSelection?.()?.toString() || '');
  const previous = document.getElementById(ID);
  if (previous) previous.remove();
  const panel = document.createElement('div');
  panel.id = ID;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Study Portal');
  panel.style.cssText =
    'position:fixed;top:12px;right:12px;z-index:2147483647;width:min(420px,calc(100vw - 24px));max-height:85vh;overflow:auto;padding:16px;box-sizing:border-box;background:#fff;color:#172520;border:2px solid #35745d;border-radius:12px;box-shadow:0 4px 24px #0005;font:14px/1.55 sans-serif;text-align:left;';
  const head = document.createElement('div');
  head.textContent = 'NEXUS 6.0｜直接登録';
  head.style.cssText = 'font-weight:bold;margin-bottom:8px';
  panel.append(head);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '閉じる';
  close.style.cssText =
    'float:right;padding:4px 8px;color:#172520;background:#eee;border:1px solid #aaa;border-radius:5px';
  close.onclick = () => panel.remove();
  head.prepend(close);
  const status = document.createElement('div');
  status.textContent = '分類データを検索しています…';
  status.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
  panel.append(status);
  document.body.append(panel);
  const controls = document.createElement('div');
  controls.style.cssText = 'margin-top:8px';
  panel.append(controls);
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText =
      'display:block;width:100%;margin:6px 0;padding:8px;color:#172520;background:#e6f1e9;border:1px solid #8ba899;border-radius:6px;cursor:pointer;text-align:left';
    b.onclick = fn;
    controls.append(b);
    return b;
  };
  const textarea = (value, placeholder) => {
    const t = document.createElement('textarea');
    t.value = value;
    t.placeholder = placeholder;
    t.style.cssText =
      'display:block;width:100%;box-sizing:border-box;min-height:80px;margin:8px 0;padding:8px;color:#172520;background:#fff;border:1px solid #8ba899;border-radius:4px';
    controls.append(t);
    return t;
  };
  if (
    !['chatgpt.com', 'chat.openai.com'].includes(location.hostname) ||
    !/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(location.pathname)
  ) {
    status.textContent = 'ChatGPTの個別会話ページで押してください。';
    return;
  }
  const url = location.origin + location.pathname;
  const valid = (m) => {
    if (!m || !Array.isArray(m.rows) || !m.rows.length) return false;
    if (m.type === 'dailyDiary')
      return (
        m.version === 1 &&
        m.mode === 'explain' &&
        !m.scope &&
        m.rows.length === 1 &&
        m.rows[0]?.verified === true &&
        typeof m.rows[0].date === 'string'
      );
    if (m.type === 'textbookStudy' && m.version === 2)
      return (
        m.mode === 'explain' &&
        !m.scope &&
        m.rows.length === 1 &&
        m.rows[0]?.verified === true &&
        typeof m.rows[0].requestId === 'string' &&
        typeof m.rows[0].book === 'string' &&
        typeof m.rows[0].section === 'string' &&
        typeof m.rows[0].pages === 'string'
      );
    if (m.type === 'textbookStudy')
      return (
        m.version === 1 &&
        m.mode === 'explain' &&
        !m.scope &&
        m.rows.length === 1 &&
        m.rows.every(
          (r) =>
            r?.verified === true &&
            typeof r.id === 'string' &&
            typeof r.book === 'string' &&
            typeof r.section === 'string' &&
            typeof r.pages === 'string',
        )
      );
    if (m.type === 'municipalPractice')
      return (
        m.version === 1 &&
        ['discover', 'explain'].includes(m.mode) &&
        m.rows.length <= 50 &&
        (m.mode !== 'explain' || m.rows.length === 1) &&
        m.rows.every(
          (r) =>
            r &&
            typeof r.id === 'string' &&
            r.id.trim() &&
            typeof r.name === 'string' &&
            r.name.trim(),
        )
      );
    if (m.scope)
      return (
        typeof m.scope === 'string' &&
        m.scope.split('|').length === 3 &&
        m.rows.length <= 200 &&
        m.rows.every(
          (r) =>
            r &&
            Number.isInteger(r.q) &&
            r.q > 0 &&
            r.q <= 300 &&
            typeof r.genre === 'string' &&
            r.genre.trim() &&
            r.genre !== '短いジャンル名' &&
            typeof r.topic === 'string' &&
            r.topic !== '具体的な出題論点',
        )
      );
    return (
      m.version === 1 &&
      ['discover', 'explain'].includes(m.mode) &&
      m.rows.length <= 20 &&
      (m.mode !== 'explain' || m.rows.length === 1) &&
      m.rows.every(
        (r) =>
          r &&
          typeof r.title === 'string' &&
          r.title !== '確認済み原題' &&
          typeof r.url === 'string',
      )
    );
  };
  const extract = (raw) => {
    const s = String(raw || '');
    const out = [];
    const re =
      /STUDY_PORTAL_(?:(PAPER|PRACTICE|TEXT|DIARY)_)?META\s*[:：]?\s*(?:```(?:json|text|plaintext)?\s*)?/gi;
    let hit;
    while ((hit = re.exec(s))) {
      const start = re.lastIndex;
      if (s[start] !== '{') continue;
      let depth = 0,
        quoted = false,
        escaped = false;
      for (let j = start; j < s.length && j - start < 250000; j++) {
        const c = s[j];
        if (quoted) {
          if (escaped) escaped = false;
          else if (c === '\\') escaped = true;
          else if (c === '"') quoted = false;
          continue;
        }
        if (c === '"') {
          quoted = true;
          continue;
        }
        if (c === '{') depth++;
        if (c === '}' && --depth === 0) {
          try {
            const m = JSON.parse(s.slice(start, j + 1));
            if (
              valid(m) &&
              (hit[1] === 'DIARY'
                ? m.type === 'dailyDiary'
                : hit[1] === 'TEXT'
                  ? m.type === 'textbookStudy'
                  : hit[1] === 'PRACTICE'
                    ? m.type === 'municipalPractice'
                    : hit[1] === 'PAPER'
                      ? !['municipalPractice', 'textbookStudy', 'dailyDiary'].includes(m.type) &&
                        !m.scope
                      : !!m.scope &&
                        !['municipalPractice', 'textbookStudy', 'dailyDiary'].includes(m.type))
            )
              out.push(m);
          } catch (e) {}
          re.lastIndex = j + 1;
          break;
        }
      }
    }
    return out;
  };
  const unique = (list) => [...new Map(list.map((m) => [JSON.stringify(m), m])).values()];
  const label = (m) =>
    m.type === 'dailyDiary'
      ? '日記｜' + m.rows[0].date
      : m.type === 'textbookStudy'
        ? 'テキスト｜' + m.rows.map((r) => r.book + ' ' + r.section + ' P' + r.pages).join(' ／ ')
        : m.type === 'municipalPractice'
          ? '実務｜' + m.rows.map((r) => r.name).join(' ／ ')
          : m.mode
            ? '論文 ' + m.mode + '｜' + m.rows.map((r) => r.titleJa || r.title).join(' ／ ')
            : m.scope + '｜' + m.rows.map((r) => '問' + r.q + ' ' + r.genre).join(' ／ ');
  const copy = (m) => {
    controls.replaceChildren();
    const packet = 'SP26:' + JSON.stringify({ url, meta: m });
    const success = () => {
      status.textContent =
        'URL＋分類をまとめてコピーしました。\nPortalの共通登録欄に貼り付けるか、クリップボードから自動登録してください。\n' +
        label(m);
      controls.replaceChildren();
      button('もう一度コピー', () => copy(m));
    };
    const failure = () => {
      status.textContent =
        '自動コピーが許可されませんでした。下の結合済みデータを Ctrl+C（スマホは長押し→全選択→コピー）でコピーしてください。';
      controls.replaceChildren();
      const t = textarea(packet, '');
      t.readOnly = true;
      t.focus();
      t.select();
    };
    const t = textarea(packet, '');
    t.focus();
    t.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {}
    if (ok) {
      success();
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(packet).then(success).catch(failure);
    } else failure();
  };
  const sendDirect = (m) => {
    if ((!m.scope && m.type !== 'textbookStudy') || m.type === 'municipalPractice') {
      status.textContent = '直接登録は資格・テキスト学習対応です。従来のコピー方式を使います。';
      copy(m);
      return;
    }
    const packet = 'SP26:' + JSON.stringify({ url, meta: m });
    const encoded = encodeURIComponent(packet);
    if (encoded.length > 48000) {
      status.textContent = 'データが長いため従来のコピー方式を使います。';
      copy(m);
      return;
    }
    const a = document.createElement('a');
    a.href = destination + '#sp414=' + encoded;
    a.target = '_blank';
    a.rel = 'noopener';
    a.referrerPolicy = 'origin';
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    status.textContent = '登録用タブを開きました（別タブの結果を確認してください）。\n' + label(m);
    controls.replaceChildren();
    button('開かなかった場合・従来のコピー方式', () => copy(m));
  };
  const submitOne = (raw) => {
    const a = unique(extract(raw));
    if (a.length !== 1) {
      status.textContent = '有効な分類コードが1件必要です。JSONの末尾まで取得してください。';
      return;
    }
    status.textContent = '登録先を確認：' + label(a[0]);
    if (a[0].scope || a[0].type === 'textbookStudy') sendDirect(a[0]);
    else copy(a[0]);
  };
  const manual = (reason = '') => {
    controls.replaceChildren();
    status.textContent =
      '分類コードを自動取得できませんでした。' +
      (reason ? '\n' + reason : '') +
      '\nコード右上のコピーを押すと、下のボタンで読み取れます。貼り付けでも登録できます。';
    const t = textarea('', 'STUDY_PORTAL_META ...');
    button('コピー済みコードを読み取る', async () => {
      try {
        const raw = await navigator.clipboard.readText();
        const a = unique(extract(raw));
        if (a.length !== 1) {
          status.textContent =
            'クリップボードに有効な分類コードが1件見つかりません。コード右上のコピーを押してください。';
          return;
        }
        t.value = raw;
        status.textContent =
          '取得成功。登録先を確認して下のボタンを押してください。\n' + label(a[0]);
      } catch (e) {
        status.textContent =
          'クリップボードの読み取りが許可されませんでした。下の欄に貼り付けてください。';
        t.focus();
      }
    });
    button('取得／貼り付けたコードで直接登録', () => submitOne(t.value));
  };
  const choose = (found, reason) => {
    controls.replaceChildren();
    status.textContent =
      reason +
      '\n登録したい資格・年度・問番号、またはテキスト・項目・ページを確認して選んでください。候補は自動送信しません。';
    for (const m of found.slice().reverse().slice(0, 20))
      button('登録：' + label(m), () => sendDirect(m));
    button('別のコードをコピー／貼り付けて登録', () => manual());
  };
  try {
    // Traverse in document order, including open shadow roots and same-origin frames.
    // Never search a user prompt or an earlier answer for automatic registration.
    const roleSel =
      '[data-message-author-role],[data-message-role],[data-author-role],[data-role],article[data-turn],[data-testid="assistant-message"],[data-testid="user-message"]';
    const turnSel =
      '[data-testid^="conversation-turn-"],[data-turn-id],article[data-turn],article[data-testid]';
    const nodes = [],
      seen = new Set(),
      parents = new Map();
    function walk(n, parent = null) {
      if (!n || seen.has(n) || nodes.length > 120000) return;
      seen.add(n);
      if (
        n.nodeType === 1 &&
        (n.id === ID ||
          n.hidden ||
          (n.getAttribute('aria-hidden') === 'true' && n.matches(roleSel + ',' + turnSel)))
      )
        return;
      if (parent) parents.set(n, parent);
      nodes.push(n);
      if (n.nodeType === 1 && n.shadowRoot) walk(n.shadowRoot, n);
      for (const c of n.children || []) walk(c, n);
      if (n.nodeType === 1 && n.tagName === 'IFRAME')
        try {
          walk(n.contentDocument?.documentElement, n);
        } catch (_) {}
    }
    walk(document.documentElement);
    const elements = nodes.filter((n) => n.nodeType === 1);
    const ancestors = (n) => {
      const a = [];
      for (let x = n; x; x = parents.get(x)) a.push(x);
      return a;
    };
    const inside = (n, root) => ancestors(n).includes(root);
    const role = (n) => {
      for (const k of [
        'data-message-author-role',
        'data-message-role',
        'data-author-role',
        'data-role',
        'data-turn',
      ]) {
        const r = n.getAttribute(k);
        if (['user', 'assistant'].includes(r)) return r;
      }
      const t = n.getAttribute('data-testid');
      return t === 'assistant-message' ? 'assistant' : t === 'user-message' ? 'user' : null;
    };
    const visible = (n) => {
      try {
        const st = n.ownerDocument.defaultView.getComputedStyle(n);
        return n.getClientRects().length > 0 && st.visibility !== 'hidden' && st.display !== 'none';
      } catch (_) {
        return false;
      }
    };
    if (
      elements.some(
        (n) =>
          n.matches(
            'button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],button[aria-label="回答を停止"]',
          ) && visible(n),
      )
    ) {
      status.textContent = '回答生成中です。完了してから押してください。';
      return;
    }
    const messages = elements.filter(
      (n) => n.matches(roleSel) && ['user', 'assistant'].includes(role(n)) && visible(n),
    );
    const codeSel =
      'pre,code,textarea,[data-language],[data-code],[data-clipboard-text],[role="code"],[class*="code-block"],[data-testid*="code"]';
    const readValues = (n) =>
      [
        n.value,
        n.textContent,
        n.innerText,
        n.getAttribute?.('data-code'),
        n.getAttribute?.('data-clipboard-text'),
      ].filter((v) => typeof v === 'string' && v.includes('STUDY_PORTAL_') && v.length < 250000);
    // If ChatGPT does not expose message roles, offer explicit candidates from visible code only.
    // Never automatically submit an unscoped candidate. Avoid known user turns and editors.
    const candidates = (after = null) => {
      const found = [];
      const start = after ? elements.indexOf(after) : 0;
      const eligible = (n) =>
        visible(n) &&
        !ancestors(n).some(
          (a) =>
            a.nodeType === 1 &&
            (role(a) === 'user' ||
              a.matches('[contenteditable="true"],form,nav,aside,[role="textbox"],header,footer')),
        );
      const add = (n) => {
        if (!eligible(n)) return;
        for (const v of readValues(n)) found.push(...extract(v));
      };
      for (let i = Math.max(0, start); i < elements.length; i++) {
        const n = elements[i];
        if (n.matches(codeSel)) add(n);
      }
      // Custom renderers may use plain div/span instead of pre/code. Start at the actual marker text node
      // and use the smallest visible enclosing element with a complete valid JSON object.
      for (let i = Math.max(0, start); i < elements.length; i++) {
        const n = elements[i];
        if (
          !Array.from(n.childNodes || []).some(
            (t) => t.nodeType === 3 && t.nodeValue?.includes('STUDY_PORTAL_'),
          )
        )
          continue;
        for (const a of ancestors(n).slice(0, 8)) {
          if (a.nodeType !== 1 || !eligible(a) || ['HTML', 'BODY', 'MAIN'].includes(a.tagName))
            break;
          const v = readValues(a).flatMap(extract);
          if (v.length) {
            found.push(...v);
            break;
          }
        }
      }
      return unique(found);
    };
    const selectedMeta = unique(extract(selected));
    if (selectedMeta.length) {
      choose(selectedMeta, '選択範囲から分類コードを取得しました。');
      return;
    }
    // Outer turn metadata is preferred when an answer has multiple rendering fragments.
    const latest = messages.at(-1);
    if (latest && role(latest) === 'user') {
      status.textContent = '最新の回答がまだありません。回答完了後に押してください。';
      return;
    }
    if (!latest) {
      const found = candidates();
      if (found.length) {
        choose(found, '回答者の識別情報がないため、画面のコードを候補として取得しました。');
        return;
      }
      manual('回答者の識別情報がなく、表示中のコードからも取得できませんでした。');
      return;
    }
    let group = ancestors(latest).find((n) => n.nodeType === 1 && n.matches(turnSel)) || latest;
    // Reject a wrapper that includes a user turn; use the latest assistant fragment instead.
    if (messages.some((n) => role(n) === 'user' && inside(n, group))) group = latest;
    const members = elements.filter((n) => inside(n, group));
    const whole = String(group.innerText || group.textContent || '');
    if (/事前照合で停止/.test(whole.slice(0, 250))) {
      status.textContent = '事前照合で停止した回答です。登録は行いません。';
      return;
    }
    // Code may be rendered in a custom component or split across syntax-highlighted spans.
    const snippets = [];
    const read = (n) => {
      for (const v of [
        n.value,
        n.textContent,
        n.innerText,
        n.getAttribute?.('data-code'),
        n.getAttribute?.('data-clipboard-text'),
      ])
        if (typeof v === 'string' && v.includes('STUDY_PORTAL_')) snippets.push(v);
    };
    for (const n of members) if (n.matches(codeSel)) read(n);
    for (const n of members)
      if (n.shadowRoot) {
        const v = n.shadowRoot.textContent;
        if (v?.includes('STUDY_PORTAL_')) snippets.push(v);
      }
    for (const n of members)
      if (n.tagName === 'IFRAME')
        try {
          read(n.contentDocument.body);
        } catch (_) {}
    read(group);
    if (group !== latest) read(latest);
    // Capture code fragments even when the renderer has no standard pre/code element.
    for (const n of members) {
      if (
        n.children.length &&
        n.children.length < 100 &&
        n.textContent?.length < 250000 &&
        n.textContent.includes('STUDY_PORTAL_META') &&
        n !== group
      )
        read(n);
    }
    const found = unique(snippets.flatMap(extract));
    if (found.length === 1) {
      sendDirect(found[0]);
      return;
    }
    if (found.length > 1) {
      status.textContent =
        '最新回答に複数の分類データがあるため自動送信を停止しました。登録したい分類を選択してください。';
      for (const m of found.slice().reverse().slice(0, 20)) button(label(m), () => sendDirect(m));
      button('分類コードを貼り付ける', () => manual());
      return;
    }
    const extra = candidates(latest).filter(
      (m) => m.scope || m.type === 'municipalPractice' || m.mode,
    );
    if (extra.length) {
      choose(
        extra,
        '最新回答の範囲内で取得できなかったため、後続の表示コードを候補として取得しました。',
      );
      return;
    }
    manual(
      snippets.length
        ? '分類マーカーは検出しましたが、有効なJSONを取得できませんでした。'
        : '最新回答内で分類マーカーを取得できませんでした。表示領域が分離されている可能性があります。',
    );
  } catch (e) {
    manual('分類検索エラー：' + String(e.message || e).slice(0, 180));
  }
}
/* Select a later unanswered question without wrapping or changing scope. */
function direct414NextQuestion(current, count, hasAnswer) {
  if (!Number.isInteger(current) || !Number.isInteger(count) || current < 1 || current > count)
    return null;
  for (let q = current + 1; q <= count; q++) {
    if (!hasAnswer(q)) return q;
  }
  return null;
}
/* Review candidates stay within the currently selected, visible question range. */
function direct414ReviewQuestion(current, count, matches) {
  if (
    !Number.isInteger(current) ||
    !Number.isInteger(count) ||
    current < 1 ||
    current > count ||
    count > 200
  ) {
    return null;
  }
  for (let offset = 1; offset < count; offset++) {
    const q = ((current - 1 + offset) % count) + 1;
    if (matches(q)) return q;
  }
  return null;
}
/* Batch requests use only known, unanswered questions and never wrap. */
function direct414BatchQuestions(current, count, hasAnswer) {
  if (!Number.isInteger(current) || !Number.isInteger(count)) return [];
  if (current < 1 || current > count || count > 200) return [];
  const result = [];
  for (let q = current; q <= count && result.length < 3; q++) {
    if (!hasAnswer(q)) result.push(q);
  }
  return result;
}
/* Presentation only: never change the learning records or existing visibility flags. */
function direct414InstallFocus(
  doc,
  storage,
  canRecord = () => false,
  selectReview = null,
  requestBatch = null,
) {
  const hint = doc.getElementById('quickStudyHint');
  if (!hint || !doc.head || !doc.documentElement?.classList) return;
  if (doc.getElementById('direct414FocusControls')) return;
  const root = doc.documentElement;
  const preference = 'sp414.focusQualification';
  const className = 'sp414-qualification-focus';
  const hiddenSections = [
    'recommendPanel',
    'dailyActivityPanel',
    'sp32Review',
    'v15Dashboard',
    'sp32Knowledge',
    'sp32Heat',
    'dailyActivityHistoryPanel',
  ];
  const style = doc.createElement('style');
  style.textContent =
    hiddenSections.map((id) => '.' + className + ' #' + id).join(',') + '{display:none!important}';
  doc.head.append(style);
  const controls = doc.createElement('div');
  controls.id = 'direct414FocusControls';
  controls.className = 'row';
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'small';
  controls.append(toggle);
  const shortcuts = doc.createElement('span');
  shortcuts.className = 'row';
  controls.append(shortcuts);
  function addShortcut(label, id, scrollOnly = false, recordsLearning = false) {
    if (!doc.getElementById(id)) return;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'small';
    button.textContent = label;
    button.addEventListener('click', () => {
      if (!enabled || (recordsLearning && !canRecord())) return;
      const target = doc.getElementById(id);
      if (!target || target.disabled) return;
      if (scrollOnly) target?.scrollIntoView({ block: 'start' });
      else target?.click();
    });
    shortcuts.append(button);
  }
  addShortcut('過去問を開く ↗', 'openQuestion');
  addShortcut('学習記録へ ↓', 'studyRecord', true);
  addShortcut('要復習にする', 'review', false, true);
  addShortcut('理解済みにする', 'done', false, true);
  if (selectReview) {
    for (const [label, kind] of [
      ['未閲覧の解説へ', 'unseen'],
      ['要復習の問題へ', 'review'],
    ]) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'small';
      button.textContent = label;
      button.addEventListener('click', () => {
        if (enabled && canRecord()) selectReview(kind);
      });
      shortcuts.append(button);
    }
  }
  if (requestBatch) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'small';
    button.textContent = '未解説を最大3問まとめて依頼 ↗';
    button.addEventListener('click', () => {
      if (enabled && canRecord()) requestBatch();
    });
    shortcuts.append(button);
  }
  let enabled = false;
  try {
    enabled = storage?.getItem(preference) === 'on';
  } catch (_) {}
  function apply() {
    root.classList.toggle(className, enabled);
    toggle.textContent = enabled ? '集中学習：ON（全機能を表示）' : '集中学習：OFF';
    toggle.setAttribute('aria-pressed', String(enabled));
    shortcuts.hidden = !enabled;
    // Inline display prevents a shared .row rule overriding the hidden attribute.
    shortcuts.style.display = enabled ? '' : 'none';
  }
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    apply();
    try {
      storage?.setItem(preference, enabled ? 'on' : 'off');
    } catch (_) {}
  });
  hint.before(controls);
  apply();
}
/* Direct handoff: only the existing Portal tab writes through the normal importer. */
(() => {
  'use strict';
  const CHANNEL = 'study-portal-direct-414:' + new URL('.', location.href).pathname;
  const id = () =>
    crypto.randomUUID?.() || String(Date.now()) + '-' + Math.random().toString(36).slice(2);
  const validId = (v) => typeof v === 'string' && /^[a-zA-Z0-9-]{8,100}$/.test(v);
  if (document.getElementById('direct414Receiver')) {
    receiver();
    return;
  }
  const link = document.getElementById('direct414Bookmark');
  if (!link) return;
  let focusStorage;
  try {
    focusStorage = window.localStorage;
  } catch (_) {}
  function canStudyRecord() {
    if (
      mode40 !== 'qual' ||
      busy40 ||
      !window.portalDB?.ready ||
      window.portalDB.fault ||
      !$('storageStartup').hidden ||
      $('global40').inert
    ) {
      toast('学習記録を保存できる状態になってから操作してください。');
      return false;
    }
    if (!window.portalHasDraft || window.portalHasDraft()) {
      toast('未保存の入力を先に保存してください。');
      return false;
    }
    return true;
  }
  function selectStudyReview(kind) {
    const next = direct414ReviewQuestion(state.sel.q, visibleQuestionCount(), (q) => {
      const key = recordKey(q);
      if (!answerEntries(key).length) return false;
      return kind === 'review' ? getrec(q).status === 'review' : questionViewStats(key).zero > 0;
    });
    if (next === null) {
      toast('この科目・年度に他の対象問題はありません。');
      return;
    }
    state.sel.q = next;
    render();
  }
  function requestStudyBatch() {
    if (studySourceMode() === 'attachment') {
      toast('添付優先の科目は通常の依頼から全対象の画像・PDFを添付してください。');
      return;
    }
    const questions = direct414BatchQuestions(state.sel.q, sub().count, (q) =>
      Boolean(answerEntries(recordKey(q)).length),
    );
    if (!questions.length) {
      toast('この科目・年度に後続の未解説問題がないか、問数が未確認です。');
      return;
    }
    const labels = questions.map((q) => '問' + printedQuestion(q)).join('、');
    if (!window.confirm(target() + '\n依頼対象：' + labels + '\nまとめて依頼しますか？')) return;
    const instruction =
      '\n\n【一括依頼の補足】公開資料で照合する対象は ' +
      labels +
      '。添付がある場合は従来の全添付・全問照合規則を優先する。' +
      '事前照合ゲートを緩和せず、解説できた問題のみ分類登録コードのrowsに含める。' +
      '各問を独立して解説し、回答上限で未解説の問題は登録しない。';
    copyGenreText(gen() + instruction);
    openUrl(state.chat[qual().id] || 'https://chatgpt.com/');
  }
  direct414InstallFocus(
    document,
    focusStorage,
    canStudyRecord,
    selectStudyReview,
    requestStudyBatch,
  );
  const supported =
    (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)) &&
    typeof BroadcastChannel === 'function';
  if (!supported) {
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    document.getElementById('direct414Copy').disabled = true;
    document.getElementById('direct414Help').textContent =
      '直接登録はHTTPS公開版の対応ブラウザで使用できます。ローカルHTMLでは従来のコピー方式を使用してください。';
    return;
  }
  const dest = new URL('register414.html', location.href);
  dest.search = '';
  dest.hash = '';
  const code =
    'javascript:' +
    encodeURIComponent(
      '(' + direct414BookmarkFunction.toString() + ')(' + JSON.stringify(dest.href) + ');void 0',
    );
  link.href = code;
  link.onclick = (e) => {
    e.preventDefault();
    toast('このリンクをブックマークバーへドラッグしてください');
  };
  document.getElementById('direct414Copy').onclick = () => copyGenreText(code);
  const nextKey = 'sp414.continuousQualification';
  const hint = document.getElementById('quickStudyHint');
  let continuous = null;
  let continuousStatus = null;
  if (hint) {
    const label = document.createElement('label');
    label.style.cssText = 'display:block;margin:8px 0;font-size:0.9em';
    continuous = document.createElement('input');
    continuous.type = 'checkbox';
    try {
      continuous.checked = localStorage.getItem(nextKey) === 'on';
    } catch (_) {}
    continuous.addEventListener('change', () => {
      try {
        localStorage.setItem(nextKey, continuous.checked ? 'on' : 'off');
      } catch (_) {}
    });
    label.append(continuous, ' 新規解説の保存後、同じ科目・年度の次の未解説問題へ');
    hint.before(label);
    continuousStatus = document.createElement('div');
    continuousStatus.setAttribute('role', 'status');
    continuousStatus.className = 'muted';
    continuousStatus.hidden = true;
    label.after(continuousStatus);
  }
  const channel = new BroadcastChannel(CHANNEL),
    tab = id(),
    offers = new Map(),
    used = new Set();
  channel.onmessage = async ({ data: d }) => {
    if (!d || !validId(d.request)) return;
    if (d.type === 'discover') {
      const challenge = id();
      offers.set(d.request, { challenge, time: Date.now() });
      for (const [k, v] of offers) if (Date.now() - v.time > 60000) offers.delete(k);
      channel.postMessage({ type: 'offer', request: d.request, tab, challenge });
      return;
    }
    if (d.type !== 'register' || d.tab !== tab || used.has(d.request)) return;
    const offer = offers.get(d.request);
    if (!offer || offer.challenge !== d.challenge || Date.now() - offer.time > 60000) return;
    offers.delete(d.request);
    used.add(d.request);
    if (used.size > 200) used.delete(used.values().next().value);
    const reply = (ok, message) =>
      channel.postMessage({ type: 'result', request: d.request, tab, ok, message });
    try {
      const block = window.sp414RegistrationBlock?.();
      if (block !== '' && block !== undefined) throw Error(block);
      if (
        !window.sp414RegistrationBlock ||
        !window.portalDB?.ready ||
        window.portalDB.fault ||
        !$('storageStartup').hidden ||
        $('global40').inert
      )
        throw Error('Portalの保存準備が完了していません。');
      if (
        busy40 ||
        window.portalHasDraft?.() ||
        $('packet40').value.trim() ||
        $('conversation40').value.trim()
      )
        throw Error('Portalに未保存の入力、または登録処理があります。先に保存してください。');
      if (typeof d.packet !== 'string' || d.packet.length > 250000)
        throw Error('登録データが不正です。');
      const p = sp40Packet(d.packet);
      if (!['qual', 'text'].includes(p.kind) || !p.url)
        throw Error('資格またはテキストの分類コードと会話URLが必要です。');
      if (continuousStatus) {
        continuousStatus.hidden = true;
        continuousStatus.textContent = '';
      }
      let follow = null;
      if (p.kind === 'text') text417Plan(p);
      else {
        const plan = sp40QualPlan(p); // Validate scope and rows before any mutation.
        const current = state.sel;
        if (
          continuous?.checked &&
          $('auto40').checked &&
          current.id === plan.sel.id &&
          current.sub === plan.sel.sub &&
          current.year === plan.sel.year &&
          plan.rows.some((r) => r.n === current.q)
        ) {
          const key = recordKey(current.q);
          if (!answerEntries(key).some((e) => sp47Conversation(e.url) === plan.url)) {
            follow = {
              scope: p.meta.scope,
              current: current.q,
              first: plan.rows[0].n,
              key,
              url: plan.url,
            };
          }
        }
      }
      const ok = await sp40Register(d.packet, 'direct414');
      let message = $('status40').textContent;
      // Navigation is optional; it must never turn a completed save into a failed registration.
      if (ok === true && follow && continuous?.checked && $('auto40').checked) {
        try {
          if (
            recordKey() === follow.scope + '|' + follow.first &&
            !window.portalHasDraft?.() &&
            answerEntries(follow.key).some((e) => sp47Conversation(e.url) === follow.url)
          ) {
            const next = direct414NextQuestion(
              follow.current,
              sub().count,
              (q) => answerEntries(follow.scope + '|' + q).length > 0,
            );
            if (next !== null) {
              sp40Move({ mode: 'qual', id: follow.scope + '|' + next });
              const notice = '次の未解説問題を選択しました。AI解説を依頼するだけで続けられます。';
              message += '｜' + notice;
              if (continuousStatus) {
                continuousStatus.textContent = notice;
                continuousStatus.hidden = false;
              }
            } else {
              const notice = '同じ科目・年度に後続の未解説問題はありません';
              message += '｜' + notice;
              if (continuousStatus) {
                continuousStatus.textContent = notice;
                continuousStatus.hidden = false;
              }
            }
          }
        } catch (_) {
          message += '｜保存済み・次問の選択はできませんでした';
        }
      }
      reply(ok === true, message);
    } catch (e) {
      reply(false, e.message || String(e));
    }
  };
  function receiver() {
    const status = document.getElementById('direct414Status'),
      retry = document.getElementById('direct414Retry'),
      copy = document.getElementById('direct414Fallback'),
      open = document.getElementById('direct414Open'),
      preview = document.getElementById('direct414Preview');
    let packet = '',
      running = false,
      finished = false,
      bc = null;
    try {
      if (!location.hash.startsWith('#sp414='))
        throw Error('登録データがありません。ChatGPTの回答から開いてください。');
      packet = decodeURIComponent(location.hash.slice(7));
      if (packet.length > 250000 || !packet.startsWith('SP26:'))
        throw Error('登録データが不正です。');
      const p = JSON.parse(packet.slice(5));
      const u = new URL(p.url);
      if (
        u.protocol !== 'https:' ||
        !['chatgpt.com', 'chat.openai.com'].includes(u.hostname) ||
        u.username ||
        u.password ||
        u.port ||
        !/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(u.pathname) ||
        !(p.meta?.scope || p.meta?.type === 'textbookStudy') ||
        !Array.isArray(p.meta.rows) ||
        !p.meta.rows.length ||
        p.meta.rows.length > 200
      )
        throw Error('資格・テキストの登録コードまたは会話URLが不正です。');
      preview.textContent =
        p.meta.type === 'textbookStudy'
          ? p.meta.rows.map((r) => r.book + '｜' + r.section + '｜P' + r.pages).join('、')
          : p.meta.scope + ' ｜ ' + p.meta.rows.map((r) => '問' + r.q).join('、');
    } catch (e) {
      packet = '';
      status.textContent = e.message;
      retry.disabled = true;
      copy.disabled = true;
      return;
    } finally {
      try {
        history.replaceState(null, '', location.pathname + location.search);
      } catch (_) {}
    }
    const fallback = (msg) => {
      running = false;
      status.textContent = msg;
      retry.disabled = false;
      copy.disabled = false;
    };
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(packet);
        status.textContent = 'コピーしました。Portalの共通教材登録から登録してください。';
      } catch (_) {
        const t = document.getElementById('direct414Packet');
        t.hidden = false;
        t.value = packet;
        t.focus();
        t.select();
        status.textContent = '手動でコピーしてPortalの共通教材登録へ貼り付けてください。';
      }
    };
    open.onclick = () => {
      window.open(
        new URL('技術資格 Study Portal Ver.2.6.html', location.href).href,
        '_blank',
        'noopener',
      );
      status.textContent =
        'Portalを開き、保存準備完了後に「再試行」を押してください。既に開いている場合は新規タブを増やさないでください。';
    };
    function run() {
      if (running || finished) return;
      if (typeof BroadcastChannel !== 'function') {
        fallback('このブラウザでは直接登録できません。コピー方式を使ってください。');
        return;
      }
      running = true;
      retry.disabled = true;
      status.textContent = '開いているPortalを確認しています…';
      const request = id(),
        offers = new Map();
      let phase = 'discover',
        timer;
      bc?.close();
      bc = new BroadcastChannel(CHANNEL);
      bc.onmessage = ({ data: d }) => {
        if (!d || d.request !== request) return;
        if (phase === 'discover' && d.type === 'offer' && validId(d.tab) && validId(d.challenge))
          offers.set(d.tab, d.challenge);
        else if (phase === 'register' && d.type === 'result' && d.tab === target) {
          clearTimeout(timer);
          bc.close();
          running = false;
          finished = d.ok === true;
          status.textContent =
            (finished ? '登録処理完了：' : '登録不可：') + String(d.message || '');
          retry.disabled = finished;
          copy.disabled = finished;
          document.getElementById('direct414Close').hidden = !finished;
        }
      };
      let target = '';
      bc.postMessage({ type: 'discover', request });
      timer = setTimeout(() => {
        if (offers.size !== 1) {
          bc.close();
          fallback(
            offers.size
              ? 'Portalが複数タブ開いています。1タブだけ残して再試行してください。'
              : '開いている対応版Portalが見つかりません。Portalを1タブ開いてから再試行、またはコピー方式を使ってください。',
          );
          return;
        }
        target = [...offers.keys()][0];
        phase = 'register';
        status.textContent = 'Portalで登録・端末保存を確認しています…';
        bc.postMessage({
          type: 'register',
          request,
          tab: target,
          challenge: offers.get(target),
          packet,
        });
        timer = setTimeout(() => {
          status.textContent =
            '登録結果の応答がまだありません。Portalの登録状況を確認してください。重複操作を避けるため、この画面からの再試行は停止しています。';
        }, 20000);
      }, 1200);
    }
    retry.onclick = run;
    document.getElementById('direct414Close').onclick = () => window.close();
    let trusted = false;
    try {
      trusted = ['https://chatgpt.com', 'https://chat.openai.com'].includes(
        new URL(document.referrer).origin,
      );
    } catch (_) {}
    if (trusted) run();
    else
      status.textContent =
        'ChatGPTからの遷移を自動確認できません。内容を確認して「登録／再試行」を押してください。';
  }
})();
