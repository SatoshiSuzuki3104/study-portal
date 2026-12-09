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
  function cleanState(value, ids) {
    const clean = (list, type) =>
      Array.isArray(list)
        ? [...new Set(list.filter((id) => typeof id === 'string' && id.startsWith(type) && ids.has(id)))]
        : [];
    return { saved: clean(value?.saved, 'T'), seen: clean(value?.seen, 'P') };
  }
  let catalog;
  let pending;
  let dialog;
  let style;
  let state = { saved: [], seen: [] };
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
    const future = node('p', 'nx-discovery-future', '研究室・今日の地球の珍しい動き：設計済み、今後のデータ連携で追加予定。');
    dialog.append(future);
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
