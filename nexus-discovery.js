/* NEXUS Discovery: optional daily science reading, no tracking or external fetch. */
(function (doc) {
  'use strict';
  const button = doc.getElementById('nx-discovery-open');
  if (!button) return;
  const key = 'nexus.discovery.v1';
  const types = ['V', 'T', 'P'];
  const labels = {
    V: '今日の科学の絶景',
    T: '今日の技術探訪',
    P: '珍しい自然現象',
  };
  const icons = { V: '✧', T: '◇', P: '◉' };
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  function dayNumber(date) {
    const parts = Object.fromEntries(dateFormatter.formatToParts(date).map((p) => [p.type, p.value]));
    return Math.floor(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000);
  }
  function daily(list, day, offset) {
    const index = ((day + offset) % list.length + list.length) % list.length;
    return list[index];
  }
  function validCatalog(value) {
    if (!Array.isArray(value) || value.length < 3 || value.length > 500) return false;
    const ids = new Set();
    for (const item of value) {
      if (!item || typeof item.id !== 'string' || !/^[VTP][0-9]{2,3}$/.test(item.id)) return false;
      if (ids.has(item.id)) return false;
      ids.add(item.id);
      if (!['title', 'category', 'body', 'credit', 'url'].every((k) => typeof item[k] === 'string' && item[k].length > 0 && item[k].length < 2000)) return false;
      try {
        const url = new URL(item.url);
        if (url.protocol !== 'https:' || url.username || url.password) return false;
      } catch (_) {
        return false;
      }
    }
    return types.every((type) => value.some((item) => item.id.startsWith(type)));
  }
  const equipment = [
    ['desk', '研究机', '▤', 'いつでも使える場所', () => true],
    ['globe', '地球儀', '◎', '自然現象を1件発見', (x) => x.seen >= 1],
    ['telescope', '望遠鏡', '◉', '自然現象を5件発見', (x) => x.seen >= 5],
    ['library', '専門書棚', '▥', '学習完了を1問記録', (x) => x.completed >= 1],
    ['meter', '計測器', '▧', '学習完了を10問記録', (x) => x.completed >= 10],
    ['microscope', '顕微鏡', '✧', '学習完了を30問記録', (x) => x.completed >= 30],
    ['map', '技術探訪地図', '◇', '訪ねたい施設を1件保存', (x) => x.saved >= 1],
    ['monitor', '観測モニター', '▣', '観測CSVから比較可能な変動を確認', (x) => x.compared],
  ];
  function cleanState(value, ids) {
    const clean = (list, type) =>
      Array.isArray(list)
        ? [...new Set(list.filter((id) => typeof id === 'string' && id.startsWith(type) && ids.has(id)))]
        : [];
    const allowed = new Set(equipment.map((item) => item[0]));
    const unlocked = Array.isArray(value?.unlocked)
      ? [...new Set(value.unlocked.filter((id) => allowed.has(id)))]
      : [];
    return { saved: clean(value?.saved, 'T'), seen: clean(value?.seen, 'P'), unlocked };

  }
  let catalog;
  let pending;
  let dialog;
  let style;
  let state = { saved: [], seen: [], unlocked: [] };
  let comparison = null;
  let comparisonStatus = '';
  let comparisonDay = '';
  function completedStudyCount() {
    try {
      const db = doc.defaultView.portalDB;
      if (!db?.ready || db.fault || db.stats().pending !== 0) return null;
      const saved = db.read('techStudyPortal.v1', null);
      const entries = saved?.v15?.learning;
      if (!entries || typeof entries !== 'object' || Array.isArray(entries)) return 0;
      return Object.values(entries).filter(
        (r) => r?.completed === true && /^\d{4}-\d{2}-\d{2}$/.test(r.completedDate || ''),
      ).length;
    } catch (_) {
      return null;
    }
  }
  function unlockEquipment() {
    const stats = {
      saved: state.saved.length,
      seen: state.seen.length,
      completed: completedStudyCount() ?? 0,
      compared: Boolean(comparison?.changes.length),
    };
    const next = equipment.filter((e) => e[4](stats)).map((e) => e[0]);
    const unlocked = [...new Set([...state.unlocked, ...next])];
    if (unlocked.length !== state.unlocked.length) {
      state.unlocked = unlocked;
      persist();
    }
  }
  function readCsv(text) {
    // The existing NEXUS export quotes every cell. Reject malformed input.
    const rows = [];
    let row = [];
    let value = '';
    let quoted = false;
    let afterQuote = false;
    const src = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"' && src[i + 1] === '"') {
          value += '"';
          i++;
        } else if (ch === '"') {
          quoted = false;
          afterQuote = true;
        } else value += ch;
      } else if (ch === '"' && !value && !afterQuote) {
        quoted = true;
      } else if (ch === ',' || ch === '\r' || ch === '\n') {
        row.push(value);
        value = '';
        afterQuote = false;
        if (ch !== ',') {
          if (ch === '\r' && src[i + 1] === '\n') i++;
          if (row.some((cell) => cell !== '')) rows.push(row);
          row = [];
        }
      } else {
        if (afterQuote || ch === '"') throw Error('CSV引用形式が不正です');
        value += ch;
      }
    }
    if (quoted) throw Error('CSV引用形式が閉じていません');
    if (value || row.length || afterQuote) {
      row.push(value);
      if (row.some((cell) => cell !== '')) rows.push(row);
    }
    if (rows.length > 30001) throw Error('CSV行数上限30,000');
    return rows;
  }
  function validDay(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function analyzeExports(texts, today) {
    if (!validDay(today) || today > new Date(dayNumber(new Date()) * 86400000).toISOString().slice(0, 10)) throw Error('比較日が不正です');
    const groups = new Map();
    let accepted = 0;
    let excluded = 0;
    for (const text of texts) {
      const rows = readCsv(text);
      const header = rows.shift() || [];
      const fields = [
        'metric_id', 'local_date', 'location_id', 'source_id', 'data_type', 'value_numeric',
        'canonical_unit', 'valid_from', 'valid_to', 'status', 'quality_flag', 'source_url',
      ];
      if (new Set(header).size !== header.length || fields.some((k) => !header.includes(k)))
        throw Error('NEXUS観測CSVの列を確認してください');
      const positions = Object.fromEntries(fields.map((k) => [k, header.indexOf(k)]));
      for (const row of rows) {
        if (row.length !== header.length) throw Error('CSV列数不一致');
        const r = Object.fromEntries(fields.map((k) => [k, row[positions[k]]]));
        const v = r.value_numeric.trim();
        const flag = r.status + ' ' + r.quality_flag;
        if (
          !/^[A-Z]+\.\d{2,3}$/.test(r.metric_id) ||
          !validDay(r.local_date) ||
          r.local_date > today ||
          !r.source_id || !r.location_id || !r.canonical_unit || !r.source_url ||
          r.data_type !== 'OBS' ||
          /^(wb_|gml_)/.test(r.source_id) ||
          !v || !Number.isFinite(Number(v)) ||
          !/^(OK|VALID|SUCCESS|OBSERVED|AVAILABLE)$/i.test(r.status.trim()) ||
          /欠測|暫定|推計|予報|INVALID|MISSING|REJECTED|PARTIAL|PROVISIONAL|ESTIMATE|FORECAST|MODEL/i.test(flag) ||
          !r.valid_from || !r.valid_to
        ) {
          excluded++;
          continue;
        }
        const from = Date.parse(r.valid_from);
        const to = Date.parse(r.valid_to);
        if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from !== 86400000 || to > Date.now()) {
          excluded++;
          continue;
        }
        const fromClock = new Date(from).toISOString().slice(11, 19);
        const toClock = new Date(to).toISOString().slice(11, 19);
        const key = JSON.stringify([r.metric_id, r.location_id, r.source_id, r.data_type, r.canonical_unit, r.source_url, fromClock, toClock]);
        if (!groups.has(key)) groups.set(key, new Map());
        const days = groups.get(key);
        const old = days.get(r.local_date);
        const next = { ...r, value: Number(v) };
        if (old === null || (old && old.value !== next.value)) days.set(r.local_date, null);
        else days.set(r.local_date, next);
        accepted++;
      }
    }
    const changes = [];
    for (const days of groups.values()) {
      const latest = days.get(today);
      if (!latest) continue;
      const before = [...days.values()].filter(
        (r) => r && r.local_date < today && Date.parse(today) - Date.parse(r.local_date) <= 30 * 86400000,
      );
      if (before.length < 7) continue;
      const values = before.map((r) => r.value).sort((a, b) => a - b);
      const min = values[0];
      const max = values[values.length - 1];
      if (latest.value <= max && latest.value >= min) continue;
      changes.push({
        metric: latest.metric_id, location: latest.location_id, source: latest.source_id,
        unit: latest.canonical_unit, value: latest.value, min, max, count: values.length,
        start: before.map((r) => r.local_date).sort()[0],
        end: before.map((r) => r.local_date).sort().at(-1),
        direction: latest.value > max ? '比較期間の最高値を上回る' : '比較期間の最低値を下回る',
        fetched: latest.valid_to,
      });
    }
    return { today, changes: changes.slice(0, 30), total: changes.length, accepted, excluded };
  }
  async function importObservations(files) {
    const activeDialog = dialog;
    try {
      if (!files.length || files.length > 31 || files.reduce((n, f) => n + f.size, 0) > 8000000)
        throw Error('CSVを1〜31件、合計8MB以内で選択してください');
      const selectedDay = comparisonDay;
      const texts = await Promise.all(files.map((f) => f.text()));
      if (dialog !== activeDialog || !dialog || selectedDay !== comparisonDay) return;
      comparison = analyzeExports(texts, selectedDay);
      comparisonStatus = 'CSVを読み取りました。観測の真正性は出力元に依存します。';
      unlockEquipment();
    } catch (e) {
      if (dialog !== activeDialog || !dialog) return;
      comparison = null;
      comparisonStatus = e.message || 'CSV読取失敗';
    }
    if (dialog && tab === 'earth') render();
  }
  function renderLab(list) {
    unlockEquipment();
    const count = completedStudyCount();
    content.append(node('p', 'nx-discovery-sub', '獲得済み ' + state.unlocked.length + ' / ' + equipment.length + '｜休んでも失われません。'));
    content.append(node('p', '', count === null ? '学習完了記録は保存準備が整ってから確認します。' : '保存済み資格学習完了：' + count + '問。'));
    for (const [id, title, icon, condition] of equipment) {
      const owned = state.unlocked.includes(id);
      const item = node('article', 'nx-discovery-card');
      const art = node('div', 'nx-discovery-art', owned ? icon : '·');
      art.setAttribute('aria-hidden', 'true');
      item.append(art, node('h3', '', title), node('p', '', owned ? '研究室に設置済み' : '解放条件：' + condition));
      list.append(item);
    }
  }
  function renderEarth(list) {
    content.append(node('p', '', '世界観測ログから出力した観測CSVを複数選択します。指定日と直前30日以内の同一地点・同一原典・同一単位・同じ24時間観測枠を比較し、7日以上の過去値の範囲外だけを紹介します。終了済み観測のみ対象。平年差や統計的な異常判定ではありません。'));
    const day = node('input');
    day.type = 'date';
    day.max = new Date(dayNumber(new Date()) * 86400000).toISOString().slice(0, 10);
    day.value = comparisonDay || day.max;
    comparisonDay = day.value;
    day.setAttribute('aria-label', '比較対象日');
    day.addEventListener('change', () => {
      comparisonDay = day.value;
      comparison = null;
      comparisonStatus = '比較日を変更しました。CSVを選び直してください。';
      render();
    });
    content.append(node('p', '', '比較対象日'), day);
    const input = node('input');
    input.type = 'file';
    input.accept = '.csv,text/csv';
    input.multiple = true;
    input.setAttribute('aria-label', 'NEXUS観測CSVを選択');
    input.addEventListener('change', () => importObservations(Array.from(input.files || [])));
    content.append(input, node('p', 'nx-discovery-sub', comparisonStatus || '未読込：発見を作りません。追加通信なし。'));
    if (!comparison) return;
    content.append(node('p', '', comparison.today + ' JST｜候補 ' + comparison.total + '件、読取対象 ' + comparison.accepted + '行、除外 ' + comparison.excluded + '行'));
    if (!comparison.changes.length) list.append(node('p', '', '条件を満たす範囲外の観測値はありません。比較可能な過去値が不足している場合も含みます。'));
    for (const change of comparison.changes) {
      const item = node('article', 'nx-discovery-card');
      item.append(
        node('h3', '', change.metric + ' ｜ ' + change.direction),
        node('p', '', '対象日 ' + change.value + ' ' + change.unit + ' ／ 過去範囲 ' + change.min + '〜' + change.max + ' ' + change.unit),
        node('small', '', '比較 ' + change.count + '日（' + change.start + '〜' + change.end + '）'),
        node('small', '', '地点 ' + change.location + ' ｜ 原典 ' + change.source + ' ｜ OBS ｜ 観測終了 ' + change.fetched),
      );
      list.append(item);
    }
  }
  let persistent = true;
  let tab = 'today';
  let content;
  let nav;
  let notice;
  function node(tag, cls, message) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (message !== undefined) el.textContent = message;
    return el;
  }
  function action(label, fn) {
    const el = node('button', '', label);
    el.type = 'button';
    el.addEventListener('click', fn);
    return el;
  }
  function persist() {
    try {
      doc.defaultView.localStorage.setItem(key, JSON.stringify(state));
    } catch (_) {
      persistent = false;
    }
    updateNotice();
  }
  function updateNotice() {
    if (!notice) return;
    notice.textContent = persistent
      ? '保存・発見履歴はこの端末内のみ。発見は図鑑を閲覧した記録で、実際の観測ではありません。'
      : '端末保存が利用できません。この画面では引き続き閲覧できますが、保存内容は再起動時に失われることがあります。';
  }
  function card(item) {
    const type = item.id[0];
    const article = node('article', 'nx-discovery-card');
    article.dataset.kind = type;
    const art = node('div', 'nx-discovery-art');
    art.setAttribute('aria-hidden', 'true');
    art.append(node('span', '', icons[type]));
    article.append(art, node('small', '', item.category), node('h3', '', item.title), node('p', '', item.body));
    const link = node('a', '', type === 'V' ? '公式の観測画像・解説を見る' : '公式資料を見る');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    article.append(link, node('small', '', '出典：' + item.credit));
    if (type === 'V') article.append(node('small', '', '過去の観測資料から日替わり紹介。今日撮影された画像ではありません。'));
    if (type === 'T') {
      article.append(node('small', '', '訪問・見学の可否は公式案内を確認してください。'));
      const save = action(state.saved.includes(item.id) ? '保存済み・解除' : '行きたいリストに保存', () => {
        if (state.saved.includes(item.id)) state.saved = state.saved.filter((id) => id !== item.id);
        else state.saved.push(item.id);
        persist();
        if (tab === 'saved') {
          render();
          nav.querySelector('[data-active="true"]')?.focus();
        } else {
          save.textContent = state.saved.includes(item.id) ? '保存済み・解除' : '行きたいリストに保存';
          save.setAttribute('aria-pressed', String(state.saved.includes(item.id)));
        }
      });
      save.setAttribute('aria-pressed', String(state.saved.includes(item.id)));
      article.append(save);
    }
    if (type === 'P') {
      const discover = action(state.seen.includes(item.id) ? '発見済み' : '発見として記録', () => {
        if (!state.seen.includes(item.id)) state.seen.push(item.id);
        persist();
        discover.textContent = '発見済み';
        discover.setAttribute('aria-pressed', 'true');
      });
      discover.setAttribute('aria-pressed', String(state.seen.includes(item.id)));
      article.append(discover);
    }
    return article;
  }
  function render() {
    if (!dialog) return;
    nav.replaceChildren();
    const options = [
      ['today', '今日の3つ'],
      ['V', '絶景一覧'],
      ['T', '技術探訪'],
      ['P', '現象図鑑'],
      ['saved', '行きたいリスト'],
      ['lab', '自分だけの研究室'],
      ['earth', '地球の変化'],
    ];
    for (const [id, title] of options) {
      const control = action(title, () => {
        tab = id;
        render();
        nav.querySelector('[data-active="true"]')?.focus();
      });
      control.dataset.active = String(tab === id);
      control.setAttribute('aria-pressed', String(tab === id));
      nav.append(control);
    }
    content.replaceChildren();
    const list = node('div', 'nx-discovery-grid');
    if (tab === 'today') {
      const now = new Date();
      content.append(node('p', 'nx-discovery-sub', dateFormatter.format(now) + ' JST｜毎日3つの出会い'));
      types.forEach((type, index) => {
        const items = catalog.filter((item) => item.id[0] === type);
        const item = daily(items, dayNumber(now), index * 7);
        const section = node('section', 'nx-discovery-section');
        section.append(node('h2', '', labels[type]), card(item));
        list.append(section);
      });
    } else if (tab === 'lab') {
      renderLab(list);
    } else if (tab === 'earth') {
      renderEarth(list);
    } else {
      const items = tab === 'saved' ? catalog.filter((item) => state.saved.includes(item.id)) : catalog.filter((item) => item.id[0] === tab);
      const status = tab === 'P' ? '発見済み ' + state.seen.length + ' / ' + items.length : items.length + '件';
      content.append(node('p', 'nx-discovery-sub', status + '｜いつでも自由に閲覧できます'));
      items.forEach((item) => list.append(card(item)));
      if (!items.length) list.append(node('p', '', '気になる施設を見つけたら、ここに保存できます。'));
    }
    content.append(list);
    updateNotice();
  }
  function close() {
    const current = dialog;
    dialog = null;
    comparison = null;
    comparisonStatus = '';
    comparisonDay = '';
    if (current) current.remove();
    if (style) style.remove();
    style = null;
    button.focus();
  }
  async function load() {
    if (catalog) return;
    if (!pending) {
      pending = (async () => {
        const response = await fetch('./nexus-discovery-catalog.json?v=1', { credentials: 'same-origin' });
        if (!response.ok) throw new Error('catalog unavailable');
        const value = await response.json();
        if (!validCatalog(value)) throw new Error('invalid catalog');
        catalog = value;
        const ids = new Set(value.map((item) => item.id));
        try {
          state = cleanState(JSON.parse(doc.defaultView.localStorage.getItem(key) || '{}'), ids);
        } catch (_) {
          persistent = false;
          state = cleanState(state, ids);
        }
      })();
    }
    try {
      await pending;
    } finally {
      pending = null;
    }
  }
  async function open() {
    if (dialog || button.disabled) return;
    button.disabled = true;
    button.textContent = '発見を準備中…';
    try {
      await load();
    } catch (_) {
      button.textContent = '日々の発見（再試行）';
      button.disabled = false;
      return;
    }
    button.disabled = false;
    button.textContent = '日々の発見';
    style = node('style');
    style.textContent = `
#nx-discovery{box-sizing:border-box;width:min(1040px,calc(100% - 20px));max-height:calc(100% - 20px);padding:clamp(12px,3vw,28px);border:1px solid #416672;border-radius:18px;background:#10232c;color:#eef7f7;color-scheme:dark;overflow:auto;overscroll-behavior:contain;text-align:left}
#nx-discovery::backdrop{background:#071219c9}
#nx-discovery .nx-discovery-head{display:flex;gap:12px;align-items:center;justify-content:space-between}
#nx-discovery .nx-discovery-head h1{font-size:clamp(20px,4vw,30px);margin:0;color:#fff}
#nx-discovery p{font-size:14px;line-height:1.7;color:#e0eeee;margin:8px 0}
#nx-discovery nav{display:flex;flex-wrap:wrap;gap:6px;margin:16px 0}
#nx-discovery button{border:1px solid #557e87;border-radius:8px;background:#1d3944;color:#fff;padding:8px 10px;white-space:normal;cursor:pointer}
#nx-discovery button[aria-pressed=true]{background:#286758;border-color:#9ed8bf}
#nx-discovery button:focus-visible,#nx-discovery a:focus-visible{outline:2px solid #cde9ab;outline-offset:3px}
#nx-discovery .nx-discovery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;align-items:start}
#nx-discovery .nx-discovery-section h2{font-size:15px;color:#c4e5df;margin:6px 0 9px}
#nx-discovery .nx-discovery-card{display:flex;flex-direction:column;gap:8px;border:1px solid #3c5a64;border-radius:14px;background:#1b3540;padding:12px;min-width:0;overflow-wrap:anywhere}
#nx-discovery .nx-discovery-card h3{font-size:18px;color:#fff;margin:0}
#nx-discovery .nx-discovery-card p{margin:0}
#nx-discovery .nx-discovery-card a{color:#b5efd9;text-decoration:underline}
#nx-discovery .nx-discovery-card small,#nx-discovery .nx-discovery-sub,#nx-discovery .nx-discovery-notice{color:#bfd5d7;font-size:12px;line-height:1.6}
#nx-discovery .nx-discovery-art{display:grid;place-items:center;min-height:92px;border-radius:10px;background:radial-gradient(ellipse at 65% 25%,#456f82,#10212f 75%);color:#e6d9ae;font-size:60px}
#nx-discovery [data-kind=T] .nx-discovery-art{background:linear-gradient(135deg,#1d5660,#102732);color:#a9e7dc}
#nx-discovery [data-kind=P] .nx-discovery-art{background:radial-gradient(ellipse,#655782,#15243a 75%);color:#e3d1fc}
#nx-discovery .nx-discovery-notice{margin-top:18px}
#nx-discovery .nx-discovery-future{border-top:1px solid #416672;padding-top:12px;margin-top:18px}
`;
    doc.head.append(style);
    dialog = node('dialog');
    dialog.id = 'nx-discovery';
    dialog.setAttribute('aria-labelledby', 'nx-discovery-title');
    const header = node('div', 'nx-discovery-head');
    const heading = node('h1', '', 'NEXUS / 日々の発見');
    heading.id = 'nx-discovery-title';
    const dismiss = action('閉じる', () => dialog.close());
    header.append(heading, dismiss);
    nav = node('nav');
    nav.setAttribute('aria-label', '発見のカテゴリ');
    content = node('div');
    notice = node('p', 'nx-discovery-notice');
    dialog.append(header, node('p', '', '今日は何に出会えるかな。学習を完了しなくても、自由に楽しめます。'), nav, content, notice);
    dialog.append(node('p', 'nx-discovery-future', '科学を自由に楽しむ場所。記録は端末内、観測CSVの比較結果は画面内だけで扱います。'));
    dialog.addEventListener('close', close, { once: true });
    doc.body.append(dialog);
    tab = 'today';
    render();
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      dismiss.focus();
    } else {
      close();
      button.textContent = '日々の発見（対応ブラウザで開く）';
    }
  }
  button.addEventListener('click', open);
})(document);
