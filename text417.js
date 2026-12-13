/* Textbook study: independent account-backed records. */
function text417Map(v) {
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}
function text417Data() {
  return (state.textStudy = {
    ...text417Map(state.textStudy),
    items: text417Map(state.textStudy?.items),
    requests: text417Map(state.textStudy?.requests),
  });
}
function text417String(v, max, label, optional = false) {
  if (typeof v !== 'string' || v.trim().length > max || (!optional && !v.trim()))
    throw Error(label + 'を確認してください（最大' + max + '文字）');
  return v.trim();
}
function text417Pages(v) {
  if (typeof v !== 'string' || v.length > 1000) throw Error('ページ範囲が不正です');
  let s = v
    .normalize('NFKC')
    .trim()
    .replace(/[‐‑‒–—−ー〜～~]/g, '-')
    .replace(/(?:pages?|pp?\.?|ページ)/gi, '')
    .replace(/\s+/g, '')
    .replace(/[、，;；]/g, ',');
  if (!s) return [];
  let pages = new Set();
  for (let part of s.split(',')) {
    let m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw Error('ページは 194-202 または 194,196-198 の形式で入力してください');
    let a = Number(m[1]),
      b = Number(m[2] || m[1]);
    if (
      !Number.isSafeInteger(a) ||
      !Number.isSafeInteger(b) ||
      a < 1 ||
      b < a ||
      b > 100000 ||
      b - a >= 1000
    )
      throw Error('ページ範囲が不正です（1～100000、1件最大1000ページ）');
    for (let i = a; i <= b; i++) pages.add(i);
    if (pages.size > 1000) throw Error('1件最大1000ページです');
  }
  return [...pages].sort((a, b) => a - b);
}
function text417Range(pages) {
  let ranges = [];
  for (let n of pages) {
    let r = ranges.at(-1);
    if (r && r[1] + 1 === n) r[1] = n;
    else ranges.push([n, n]);
  }
  return ranges.map(([a, b]) => (a === b ? String(a) : a + '-' + b)).join(',');
}
function text417Fields(r) {
  return {
    book: text417String(r.book, 200, 'テキスト名'),
    edition: text417String(r.edition ?? '', 100, '版・年度', true),
    section: text417String(r.section ?? '', 250, '項目・章節', true),
    pages: text417Range(text417Pages(r.pages ?? '')),
    category: text417String(r.category ?? '', 100, '資格・分野', true),
  };
}
function text417Key(r) {
  let n = (v) => v.normalize('NFKC').replace(/\s+/g, ' ').trim();
  return 't:' + JSON.stringify([n(r.book), n(r.edition), n(r.section), r.pages]);
}
function text417BookKey(r) {
  return JSON.stringify([r.book.normalize('NFKC').trim(), r.edition.normalize('NFKC').trim()]);
}
function text417Label(r) {
  return (
    r.book +
    (r.edition ? '（' + r.edition + '）' : '') +
    '｜' +
    (r.section || '章節未確認') +
    '｜' +
    (r.pages ? 'P' + r.pages : 'ページ未確認')
  );
}
function text417Rows() {
  return Object.entries(text417Data().items).filter(([id, r]) => {
    try {
      return (
        (id === text417Key(text417Fields(r)) || (id.startsWith('t:unknown:') && r.id === id)) &&
        !r.deleted
      );
    } catch (_) {
      return false;
    }
  });
}
function text417Plan(p) {
  const m = p.meta;
  if (m?.version === 2) return text418Plan(p);
  if (
    m?.type !== 'textbookStudy' ||
    m.version !== 1 ||
    m.mode !== 'explain' ||
    !Array.isArray(m.rows) ||
    m.rows.length !== 1 ||
    m.scope ||
    !p.url
  )
    throw Error('テキスト解説コード1件と会話URLが必要です');
  const raw = m.rows[0];
  if (raw?.verified !== true) throw Error('全指定ページの解説完了を確認できません');
  const r = text417Fields(raw),
    id = text417Key(r),
    old = text417Data().items[id];
  if (!old || old.deleted || raw.id !== id)
    throw Error(
      '事前登録したテキスト・版・項目・ページ範囲と一致しません。テキスト学習で対象を登録し直してください',
    );
  if (!sp40Eq(text417Fields(old), r)) throw Error('事前登録の条件と一致しません');
  return { id, r, old };
}
function text417Commit(p) {
  if (p.meta.version === 2) return text418Commit(p);
  const { id, r, old } = text417Plan(p),
    now = new Date().toISOString();
  let links = { ...text417Map(old.links) },
    existing = Object.values(links).some((e) => sp47Conversation(e.url) === p.url);
  if (!existing) {
    links[sp40Id()] = { url: p.url, created: now };
    text417Data().items[id] = { ...old, links, updated: now };
  }
  return {
    targets: [{ mode: 'text', id, label: text417Label(r) }],
    message: existing
      ? '同じ解説URLは登録済みです'
      : 'テキスト解説1件登録（' + text417Pages(r.pages).length + 'ページ）',
  };
}
function text417Prompt(r, id) {
  r = text417Fields(r);
  return `【Study Portal テキスト解説 Ver.4.1.7】\n対象（ユーザー指定、変更禁止）：${JSON.stringify(r)}\n【事前照合ゲート】全添付のスクリーンショット・PDF・画像を確認。書籍名・版（指定時）・章節・印刷ページ番号と本文を照合し、指定ページを網羅する。PDFビューアの番号と印刷ページ番号を混同しない。ページ番号が画像で見えない場合はユーザーが明示した画像順とページ対応を使い、その根拠を記載。表紙のない場合は本文・見出し・ページ情報から確認できる範囲を明示し、書籍名や版を独立確認できたと偽らない。ページ不足・判読不能・別書籍・別項目混在など重要な疑義があれば「事前照合で停止」、確認できた範囲・必要資料のみを示し登録コードは出さない。添付がなければ解説・登録コードを出さない。\n【目的】テキストを入口として資格試験・技術実務へ転用できる体系教材を作る。過去問の解答解説形式ではなく、章節・ページ別の教科書解説とする。\n【出力構成】\n1. 学習解説・ここから回答（見出し）と事前照合結果：書籍・版・章節・指定ページ・確認済みページ・不足。\n2. 章節全体の位置づけ、学ぶ目的、前提知識、全体構造図。\n3. 指定された全ページをページ順に解説。各ページの見出し、主要概念、図表の読み方、式・記号・単位・条件、根拠・直感・具体例を説明。原文の長い転載ではなく自分の言葉による解説と必要最小限の引用。画像にない内容は補足と明記。\n4. 実物写真・模式図・比較表を適切に活用。図表が何を示すか、入力・出力・因果関係・計算過程を説明。\n5. 重要度（🔴最重要、🔵重要、🟡混同注意、🟢実務、🟣発展）と用語の芋づる展開（2～3段階）、境界値・例外・ひっかけ。\n6. 法令・技術基準・制度は出典と基準日を明示し、テキスト記載時点と現行制度を区別。最新情報を扱う場合は公式原典を検索して確認。\n7. 関連資格・同一資格の類似過去問3～6問を実際に検索し、資格・科目・年度・問番号・公式問題URL・正答URLを照合。確認できないものは未確認とし、創作過去問にしない。\n8. 自治体電気職などへの応用（該当する場合）、業務で何を確認するか。\n9. 自作確認問題・応用問題2～3問（解答は後に分離）、暗記まとめ、暗記カード5枚。\n10. ページ別網羅性チェック：指定全ページの解説完了を確認。学習者本人の理解・学習完了は推測しない。\n11. Study Portal登録コード：全指定ページの解説が完結し、照合に重大な疑義がない場合だけ、末尾のプレーンテキストコードブロックに以下の形式を出す。id・書籍・版・章節・ページ・分野は変更禁止。verifiedは条件を満たす場合のみtrueに変更。会話URLはPortal側で取得するので推測しない。\nSTUDY_PORTAL_TEXT_META ${JSON.stringify({ version: 1, type: 'textbookStudy', mode: 'explain', rows: [{ id, ...r, verified: false }] })}`;
}
let text417Selected = '';
function text417Status(t) {
  $('text417Status').textContent = t;
}
function text417Render() {
  let rows = text417Rows(),
    filter = $('text417BookFilter'),
    selected = filter.value;
  let books = new Map(
    rows.map(([id, r]) => [text417BookKey(r), r.book + (r.edition ? '（' + r.edition + '）' : '')]),
  );
  filter.replaceChildren(
    new Option('すべてのテキスト', ''),
    ...[...books].sort((a, b) => a[1].localeCompare(b[1], 'ja')).map(([k, v]) => new Option(v, k)),
  );
  if (books.has(selected)) filter.value = selected;
  let names = [...new Set(rows.map(([id, r]) => r.book))];
  $('text417Names').replaceChildren(...names.map((n) => new Option(n, n)));
  const q = $('text417Search').value.normalize('NFKC').toLowerCase(),
    status = $('text417Filter').value;
  let filtered = rows.filter(
    ([id, r]) =>
      (!filter.value || text417BookKey(r) === filter.value) &&
      (!q ||
        text417Label(r).normalize('NFKC').toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (/^p?\d+$/.test(q) && text417Pages(r.pages).includes(Number(q.replace(/^p/, ''))))) &&
      (status === 'all' ||
        (status === 'registered' && Object.keys(r.links || {}).length) ||
        (status === 'pending' && !Object.keys(r.links || {}).length) ||
        (status === 'done' && r.completed)),
  );
  let scope = rows.filter(([id, r]) => !filter.value || text417BookKey(r) === filter.value),
    registered = scope.filter(([id, r]) => Object.keys(r.links || {}).length),
    pages = new Set(
      registered.flatMap(([id, r]) =>
        text417Pages(r.pages).map((n) => JSON.stringify([text417BookKey(r), n])),
      ),
    );
  $('text417Metrics').textContent =
    `テキスト ${new Set(scope.map(([id, r]) => text417BookKey(r))).size}冊 ｜ 解説登録 ${registered.length}/${scope.length}項目 ｜ 解説済み ${pages.size}ページ（重複除外） ｜ 学習完了 ${scope.filter(([id, r]) => r.completed).length}項目`;
  const root = $('text417List');
  root.replaceChildren();
  if (!filtered.length) root.append(el('p', '該当する教材はありません。', 'muted'));
  for (let [id, r] of filtered.sort(
    (a, b) =>
      a[1].book.localeCompare(b[1].book, 'ja') ||
      (text417Pages(a[1].pages)[0] || Infinity) - (text417Pages(b[1].pages)[0] || Infinity) ||
      a[1].section.localeCompare(b[1].section, 'ja'),
  )) {
    let card = el('section', '', 'card text417item');
    card.dataset.textId = id;
    if (id === text417Selected) card.classList.add('text417selected');
    let links = Object.values(text417Map(r.links));
    card.append(
      el('strong', r.section || '章節未確認'),
      el(
        'p',
        r.book +
          (r.edition ? '｜' + r.edition : '') +
          ' ｜ ' +
          (r.pages
            ? 'P' + r.pages + '（' + text417Pages(r.pages).length + 'ページ）'
            : 'ページ未確認（集計外）') +
          (r.category ? ' ｜ ' + r.category : ''),
        'muted',
      ),
      el(
        'p',
        (links.length ? '解説登録済み ' + links.length + '件' : '解説未登録') +
          ' ｜ ' +
          (r.completed ? '学習完了' : '学習未完了') +
          ' ｜ 閲覧 ' +
          Object.keys(text417Map(r.views)).length +
          '回',
      ),
    );
    if (r.pageSource || r.sectionSource) {
      let names = {
        image: '画像から読取',
        user: '事前指定',
        manual: '手動修正',
        unknown: '未確認',
      };
      card.append(
        el(
          'p',
          '章節：' +
            (names[r.sectionSource] || '旧版登録') +
            ' ｜ ページ：' +
            (names[r.pageSource] || '旧版登録'),
          'muted',
        ),
      );
    }
    let actions = el('div', '', 'row');
    const b = (s, f) => {
      let x = el('button', s, 'small');
      x.type = 'button';
      x.onclick = f;
      actions.append(x);
    };
    for (let [i, l] of links.entries())
      b('解説 ' + (i + 1) + ' を開く ↗', () => {
        if (!sp47Conversation(l.url)) return text417Status('保存URLが不正です');
        window.open(l.url, '_blank', 'noopener,noreferrer');
        let cur = text417Data().items[id];
        text417Data().items[id] = {
          ...cur,
          views: { ...text417Map(cur.views), [sp40Id()]: new Date().toISOString() },
        };
        persist();
        text417Render();
      });
    b('解説プロンプトをコピー', () => text418Prepare(r));
    b('入力欄に再利用', () => {
      for (let k of ['book', 'edition', 'category', 'section'])
        $('text417' + k[0].toUpperCase() + k.slice(1)).value = r[k];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    b('章節・ページを編集', () => text418Editor(card, id, r));
    if (links.length)
      b(r.completed ? '学習完了を取り消す' : '学習完了を記録', () => {
        text417Data().items[id] = {
          ...text417Data().items[id],
          completed: !r.completed,
          updated: new Date().toISOString(),
        };
        persist();
        text417Render();
      });
    b('削除', () => {
      if (!confirm(text417Label(r) + ' を一覧から削除しますか？ ChatGPTの会話自体は削除しません。'))
        return;
      text417Data().items[id] = {
        ...text417Data().items[id],
        deleted: true,
        updated: new Date().toISOString(),
      };
      persist();
      text417Render();
    });
    card.append(actions);
    root.append(card);
  }
  text418PendingRender();
}
function text417Focus(id) {
  text417Selected = id;
  $('text417BookFilter').value = '';
  $('text417Search').value = '';
  $('text417Filter').value = 'all';
  text417Render();
  let n = [...$('text417List').children].find((x) => x.dataset.textId === id);
  if (n) sp40Highlight(n);
}
$('text417Create').onclick = () =>
  text418Prepare({
    book: $('text417Book').value,
    edition: $('text417Edition').value,
    section: $('text417Section').value,
    pages: '',
    category: $('text417Category').value,
  });
$('text417Copy').onclick = () => {
  if ($('text417Prompt').value) copyGenreText($('text417Prompt').value);
  else text417Status('先に教材を準備してください');
};
if ($('text417Open'))
  $('text417Open').onclick = () => {
    if ($('text417Prompt').value) {
      copyGenreText($('text417Prompt').value);
      window.open('https://chatgpt.com/', '_blank', 'noopener');
      text417Status('コピーしてChatGPTを開きました。全画像を添付して送信してください。');
    } else text417Status('先に教材を準備してください');
  };
for (let id of ['text417BookFilter', 'text417Filter', 'text417Search'])
  $(id).addEventListener(id === 'text417Search' ? 'input' : 'change', text417Render);

// 4.1.8: request identity is independent of image-derived metadata.
function text418Plan(p) {
  const m = p.meta;
  if (
    m.type !== 'textbookStudy' ||
    m.version !== 2 ||
    m.mode !== 'explain' ||
    m.scope ||
    !p.url ||
    m.rows?.length !== 1
  )
    throw Error('テキスト解説コード1件と会話URLが必要です');
  const raw = m.rows[0],
    req = text417Data().requests[raw.requestId];
  if (
    typeof raw.requestId !== 'string' ||
    !Object.hasOwn(text417Data().requests, raw.requestId) ||
    !req ||
    req.cancelled
  )
    throw Error('先にPortalでこのテキストのプロンプトを作成してください');
  if (raw.verified !== true) throw Error('添付画像の全解説完了が確認されていません');
  const r = text417Fields(raw);
  for (const k of ['book', 'edition', 'category'])
    if (r[k] !== req[k]) throw Error('事前指定した' + k + 'が一致しません');
  if (req.section && req.section !== r.section) throw Error('指定章節と一致しません');
  if (req.pages && req.pages !== r.pages) throw Error('指定ページと一致しません');
  if (
    !['image', 'user', 'unknown'].includes(raw.pageSource) ||
    !['image', 'user', 'unknown'].includes(raw.sectionSource)
  )
    throw Error('章節・ページの確認根拠がありません');
  if (
    !!r.pages === (raw.pageSource === 'unknown') ||
    !!r.section === (raw.sectionSource === 'unknown')
  )
    throw Error('未確認項目と確認根拠が矛盾しています');
  if ((raw.pageSource === 'user' && !req.pages) || (raw.sectionSource === 'user' && !req.section))
    throw Error('事前指定のない項目をユーザー指定としないでください');
  let id = text417Key(r);
  if (!r.pages || !r.section) id = 't:unknown:' + raw.requestId;
  const old = text417Data().items[id];
  if (req.resultId && req.resultId !== id)
    throw Error('この依頼は登録済みです。章節・ページは教材カードから編集してください');
  return { r, id, old, req, raw };
}
function text418Commit(p) {
  const { r, id, old, req, raw } = text418Plan(p),
    now = new Date().toISOString();
  let links = { ...text417Map(old?.links) },
    existing = Object.values(links).some((e) => sp47Conversation(e.url) === p.url);
  if (!existing) links[sp40Id()] = { url: p.url, created: now };
  if (!existing || !req.resultId) {
    text417Data().items[id] = {
      ...old,
      ...r,
      id,
      links,
      views: text417Map(old?.views),
      created: old?.created || now,
      updated: now,
      deleted: false,
      pageSource: raw.pageSource,
      sectionSource: raw.sectionSource,
    };
    text417Data().requests[raw.requestId] = { ...req, resultId: id, updated: now };
  }
  return {
    targets: [{ mode: 'text', id, label: text417Label(r) }],
    message: existing
      ? '同じ解説URLは登録済みです'
      : 'テキスト解説登録（' +
        (r.pages ? text417Pages(r.pages).length + 'ページ' : 'ページ未確認') +
        '）',
  };
}
function text418Prompt(r, requestId) {
  const old = text417Prompt(r, 'placeholder'),
    tail = old.slice(old.indexOf('【目的】'), old.indexOf('11. Study Portal登録コード'));
  return `【Study Portal テキスト解説 Ver.4.1.8】
対象（書籍名・版・分野は変更禁止、章節・ページの空欄は画像から読み取る）：${JSON.stringify(r)}
【事前照合ゲート】全添付のスクリーンショットを確認。印刷ページ番号と見出しを実際に読み取る。章節が複数なら読み取れた見出しを「／」で連結。指定があれば照合。ページ番号は画像に実際に見える番号のみを登録し、連続と推測して欠落ページを補わない。ページ番号が全て不明なら空文字、一部のみなら確認済み番号だけ。章節が不明なら空文字。PDFビューア番号を印刷ページ番号にしない。画像の順序・件数、読み取れたページ、未確認のページを明示。別書籍・判読不能の本文・添付不足など重大な疑義があれば事前照合で停止しコードなし。番号や章節だけが見えない場合は画像順で本文を解説し、未確認と明示。表紙なしで書籍・版を独立確認したと偽らない。
${tail.replaceAll('指定された全ページ', '添付された全画像').replaceAll('指定全ページ', '添付全画像').replaceAll('ページ順', '画像順')}11. 全添付画像の内容を解説し終えた場合のみ、以下の形式の登録コードを末尾のプレーンテキストに1件出す。requestId・book・edition・categoryは変更禁止。sectionとpagesは上記に従って埋める（pagesは194-202,210のような文字列、見えないページは入れない）。pageSource・sectionSourceは image（画像で確認）、user（Portalで指定された値を使用）、unknown（空欄）のいずれか。verifiedは全添付の解説完了時のみtrue。
STUDY_PORTAL_TEXT_META ${JSON.stringify({ version: 2, type: 'textbookStudy', mode: 'explain', rows: [{ requestId, ...r, pageSource: 'unknown', sectionSource: 'unknown', verified: false }] })}`;
}
async function text418Prepare(raw, openChat = false) {
  const b = $('text417Create'),
    o = $('text500CreateOpen');
  if (b.disabled) return;
  b.disabled = true;
  if (o) o.disabled = true;
  let tab = null;
  try {
    let r = text417Fields(raw),
      block = window.sp414RegistrationBlock?.();
    if (block) throw Error(block);
    if (openChat) {
      tab = window.open('about:blank', '_blank');
      if (tab) tab.opener = null;
    }
    let requestId = sp40Id(),
      now = new Date().toISOString();
    text417Data().requests[requestId] = { ...r, created: now };
    window.portalStore(state);
    await window.portalDB.flush();
    let prompt = text418Prompt(r, requestId);
    $('text417Prompt').value = prompt;
    copyGenreText(prompt);
    text417Render();
    if (tab) tab.location.href = 'https://chatgpt.com/';
    text417Status(
      openChat && !tab
        ? 'ポップアップが遮断されました。プロンプトを確認してChatGPTを開いてください。'
        : '全画像をChatGPTに添付して送信してください。章節・ページは自動読取。',
    );
  } catch (e) {
    if (tab) tab.close();
    text417Status(e.message);
  } finally {
    b.disabled = false;
    if (o) o.disabled = false;
  }
}
function text418PendingRender() {
  const root = $('text418Pending');
  if (!root) return;
  root.replaceChildren();
  const reqs = Object.entries(text417Data().requests).filter(
    ([k, r]) => !r.resultId && !r.cancelled,
  );
  if (!reqs.length) return;
  root.append(el('h3', '解説待ちの依頼（' + reqs.length + '件）'));
  for (const [id, r] of reqs) {
    let row = el('div', '', 'row');
    row.append(el('span', text417Label(r)));
    let b = el('button', '再コピー', 'small');
    b.onclick = () => copyGenreText(text418Prompt(r, id));
    row.append(b);
    let c = el('button', '取消', 'small');
    c.onclick = () => {
      if (confirm('この未登録依頼を取り消しますか？')) {
        text417Data().requests[id] = { ...r, cancelled: true };
        persist();
        text417Render();
      }
    };
    row.append(c);
    root.append(row);
  }
}
function text418Editor(card, id, r) {
  if (card.querySelector('.text418edit')) return;
  const box = el('div', '', 'text418edit');
  let section = document.createElement('input');
  section.value = r.section;
  section.maxLength = 250;
  let label = el('label', '章節（任意）');
  label.append(section);
  box.append(
    label,
    el(
      'p',
      '印刷ページ番号を数値入力。単一ページなら終了欄を空欄にしてください。複数範囲も追加できます。',
      'muted',
    ),
  );
  const ranges = el('div');
  box.append(ranges);
  function add(a = '', b = '') {
    let row = el('div', '', 'row');
    let x = document.createElement('input'),
      y = document.createElement('input');
    for (let [n, v, ph] of [
      [x, a, '開始'],
      [y, b, '終了（任意）'],
    ]) {
      n.type = 'number';
      n.min = 1;
      n.max = 100000;
      n.step = 1;
      n.value = v;
      n.placeholder = ph;
      n.setAttribute('aria-label', ph + 'ページ');
      row.append(n);
    }
    let rm = el('button', '削除', 'small');
    rm.onclick = () => row.remove();
    row.append(rm);
    ranges.append(row);
  }
  for (let x of r.pages.split(',').filter(Boolean)) {
    let [a, b] = x.split('-');
    add(a, b || '');
  }
  if (!ranges.children.length) add();
  let plus = el('button', '＋ページ範囲', 'small');
  plus.onclick = () => add();
  box.append(plus);
  let save = el('button', '修正を保存', 'primary small');
  save.onclick = () => {
    try {
      let arr = [];
      for (let row of ranges.children) {
        let [a, b] = row.querySelectorAll('input');
        if (!a.value && !b.value) continue;
        if (!a.value || !a.checkValidity() || !b.checkValidity())
          throw Error('ページ番号を正しく入力してください');
        arr.push(a.value + (b.value ? '-' + b.value : ''));
      }
      let n = text417Fields({ ...r, section: section.value, pages: arr.join(',') }),
        d = text417Data(),
        next =
          n.section && n.pages
            ? text417Key(n)
            : id.startsWith('t:unknown:')
              ? id
              : 't:unknown:' + sp40Id();
      if (next !== id && d.items[next] && !d.items[next].deleted)
        throw Error('同じ章節・ページの教材が既にあります。重複しないよう確認してください');
      let current = d.items[id],
        now = new Date().toISOString();
      d.items[next] = {
        ...current,
        ...n,
        id: next,
        updated: now,
        pageSource: n.pages ? 'manual' : 'unknown',
        sectionSource: n.section ? 'manual' : 'unknown',
      };
      if (next !== id) {
        d.items[id] = { ...current, deleted: true, updated: now };
        for (let [k, v] of Object.entries(d.requests))
          if (v.resultId === id) d.requests[k] = { ...v, resultId: next };
      }
      persist();
      text417Render();
      text417Status('修正しました。既存解説リンクは保持しています。');
    } catch (e) {
      text417Status(e.message);
      alert(e.message);
    }
  };
  let cancel = el('button', 'キャンセル', 'small');
  cancel.onclick = () => box.remove();
  box.append(save, cancel);
  card.append(box);
}

$('text500CreateOpen').onclick = () =>
  text418Prepare(
    {
      book: $('text417Book').value,
      edition: $('text417Edition').value,
      section: $('text417Section').value,
      pages: '',
      category: $('text417Category').value,
    },
    true,
  );
