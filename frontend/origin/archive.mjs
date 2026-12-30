// The existing whole-device backup includes account entries. Keep the letter
// sealed even there. The passphrase never goes into the portal or its backups.
async function letterKey(password, salt) {
  const seed = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    seed,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

// Only extend the original f40bb900 response after cloud.js verifies the owner.
export function originHistory(days, { merges, revision } = {}) {
  const legacy = [16, 13, 124, 923, 692, 330, 75, 42, 94, 165];
  if (
    revision != null ||
    merges != null ||
    days.length !== legacy.length ||
    !legacy.every((count, i) => days[i][0] === count)
  ) {
    return { days, merges, revision };
  }
  // Later merges also brought in commits dated before December 15.
  const counts = [16, 13, 124, 1010, 818, 339, 75, 44, 100, 294];
  return {
    revision: '0883719a',
    merges: 1186,
    days: [
      ...days.map(([, sha, title], i) => [counts[i], sha, title]),
      [50, 'ec33f20f', 'PWAのキャッシュと参照バージョンを統一'],
      [83, 'dbb754da', 'チャット教材のHTML表示に対応'],
      [7, 'c2509442', 'ブラウザ間で教材の表示寸法を比較'],
      [0, '', 'コミットなし'],
      [0, '', 'コミットなし'],
      [0, '', 'コミットなし'],
      [2, '928f5c22', '学習教材の参考画像の枚数を検査'],
      [85, '71239e63', '世界銀行の観測データのヘッダーに対応'],
      [58, '57aee1d4', 'スクショから選択肢別の解説付き問題を生成'],
      [29, '5aebd5e1', '論文探求に4色のキーワード検索を追加'],
      [3, '91be0ee1', '論文の根拠表示をブラウザで検証'],
      [57, '09619fff', '資格の一問一答を難易度別に拡充'],
      [40, 'abbe50d6', 'COSMOSの26テーマに研究機関の図を案内'],
      [29, '0fc23613', 'カードCSVの読み込み量を制限'],
      [37, 'b17b2c60', '復習カードから同じ大問の過去問を開く'],
      [28, 'be54a609', 'JIHSの収集処理をオフラインで検証'],
    ],
  };
}

const repository = 'https://github.com/SatoshiSuzuki3104/study-portal';
const historyUrl =
  'https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/origin-history/history.json';

export function summarizeHistory({ revision, days }) {
  const seen = new Set();
  let merges = 0;
  const hash = /^[a-f0-9]{40}$/;
  for (const [date, entries] of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Invalid date');
    for (const [sha, title, merge, summary] of entries) {
      if (
        !hash.test(sha) ||
        seen.has(sha) ||
        typeof title !== 'string' ||
        typeof merge !== 'boolean' ||
        (summary !== undefined && typeof summary !== 'string')
      )
        throw Error('Invalid commit');
      seen.add(sha);
      if (merge) merges++;
    }
  }
  if (!seen.has(revision)) throw Error('Missing revision');
  return { total: seen.size, merges };
}

function commitDay(date, entries) {
  if (!entries.length) return el('div', date + '　0 件', 'origin-day-empty');
  const group = el('details', '', 'origin-commits');
  group.append(el('summary', date + '　' + entries.length.toLocaleString('ja-JP') + ' 件'));
  group.ontoggle = () => {
    if (!group.open || group.childElementCount > 1) return;
    const list = el('ol', '');
    for (const [sha, title, merge, summary] of entries) {
      const item = el('li', '');
      const link = el('a', sha.slice(0, 8));
      link.href = repository + '/commit/' + sha;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link, merge ? '　マージ　' : '　');
      if (summary) {
        const source = el('details', '', 'origin-source');
        source.append(el('summary', '元の件名'), el('small', title || '件名なし'));
        item.append(summary, source);
      } else {
        item.append(title || '件名なし');
      }
      list.append(item);
    }
    group.append(list);
  };
  return group;
}

async function refreshHistory(dialog, git, history, valid, signal) {
  const status = el('small', 'main の履歴を確認中…');
  history.append(status);
  try {
    const response = await fetch(historyUrl, { cache: 'no-store', credentials: 'omit', signal });
    if (!response.ok) throw Error('History unavailable');
    const data = await response.json();
    if (!dialog.open || !valid()) return;
    const { total, merges } = summarizeHistory(data);
    const { days, revision } = data;
    const search = el('input', '');
    search.type = 'search';
    search.placeholder = '要約・件名・SHA・日付で検索';
    search.setAttribute('aria-label', search.placeholder);
    const results = el('div', '');
    const count = el('small', '');
    search.oninput = () => {
      const query = search.value.trim().toLowerCase();
      const groups = [];
      let matches = 0;
      for (const [date, entries] of days) {
        const filtered =
          !query || date.includes(query)
            ? entries
            : entries.filter(
                ([sha, title, , summary = '']) =>
                  sha.includes(query) ||
                  title.toLowerCase().includes(query) ||
                  summary.toLowerCase().includes(query),
              );
        if (filtered.length || !query) groups.unshift(commitDay(date, filtered));
        matches += filtered.length;
      }
      count.textContent = matches.toLocaleString('ja-JP') + ' 件';
      results.replaceChildren(...groups);
    };
    search.oninput();
    git.replaceChildren(
      git.firstElementChild,
      el('strong', total.toLocaleString('ja-JP') + ' commits'),
      el('p', '全参加者の合計 · うちマージ ' + merges.toLocaleString('ja-JP') + ' 件'),
      el('small', days[0][0] + ' — ' + days.at(-1)[0] + ' ｜ main @ ' + revision.slice(0, 8)),
    );
    history.replaceChildren(
      history.firstElementChild,
      el(
        'p',
        '日付を開くと、追加・削除された行から読み取れる主な変更を表示します。マージは取り込み先の直前の版と比較しています。',
      ),
      search,
      count,
      results,
    );
  } catch {
    status.textContent = '最新履歴を取得できませんでした。保存版を表示しています。';
  }
}

export function openOrigin(rows, key, completed, valid, archive) {
  const { days, merges, revision } = originHistory(rows, archive);
  if (!document.querySelector('link[data-origin]')) {
    const style = el('link', '');
    style.rel = 'stylesheet';
    style.href = new URL('./archive.css', import.meta.url);
    style.dataset.origin = '';
    document.head.append(style);
  }
  const dialog = el('dialog', '');
  dialog.id = 'nx-origin';
  dialog.setAttribute('aria-label', "ORIGIN — CREATOR'S ARCHIVE");
  const close = el('button', '閉じる');
  close.onclick = () => dialog.close();
  const hero = el('div', '', 'origin-sky');
  hero.append(
    el('small', 'N E X U S   ✦   2026'),
    el('h2', 'ORIGIN'),
    el('div', "CREATOR'S ARCHIVE"),
  );
  const gallery = el('div', '', 'origin-grid');
  dialog.append(close, hero, gallery);
  function exhibit(title) {
    const panel = el('section', '', 'card');
    panel.append(el('h3', title));
    gallery.append(panel);
    return panel;
  }
  const git = exhibit('01　GitHub 実績');
  const total = days.reduce((sum, [count]) => sum + count, 0);
  git.append(
    el('strong', total.toLocaleString('ja-JP') + ' commits'),
    el(
      'p',
      merges == null
        ? '全参加者の合計。'
        : `実測 · うちマージ ${merges.toLocaleString('ja-JP')} 件。全参加者の合計。`,
    ),
    el(
      'small',
      `2026.12.05 — 12.${String(days.length + 4).padStart(2, '0')}` +
        (revision ? ' ｜ main @ ' + revision : ''),
    ),
  );
  const study = exhibit('02　学習実績');
  study.append(
    el('strong', completed == null ? '未検証' : completed + ' 問'),
    el('p', '実測対象 · このアカウントの完了日付き学習記録。保存処理中は未検証。'),
  );
  const history = exhibit('03　開発年代記');
  history.classList.add('origin-wide');
  history.append(el('p', '開発初日から ｜ 実測 · コミット日別の件数と代表リビジョン'));
  for (let day = 0; day < Math.max(14, days.length); day++) {
    const [count, sha, title] = days[day] || [];
    const row = el('div', '', 'origin-day');
    row.append(
      el('time', '12.' + String(day + 5).padStart(2, '0')),
      el('span', title ?? '未検証 · 集計期間外'),
      el('b', count == null ? '—' : count + ' 件'),
      el('code', sha ?? ''),
    );
    history.append(row);
  }
  const value = exhibit('04　資産価値試算');
  value.classList.add('origin-wide');
  // Snapshot at 0883719a. Person-days are assumptions, not Git-derived time.
  const work = [
    ['学習・実務・研究・文献（4モード）', 60],
    ['世界知識・観測・解析（3モード）とデータ収集', 130],
    ['HOME・人生記録・認知訓練（3モード）', 70],
    ['認証・同期・復元・オフライン対応', 50],
    ['結合テスト・端末検証・配備', 50],
  ];
  const hours = work.reduce((sum, [, days]) => sum + days * 8, 0);
  const format = (n) => n.toLocaleString('ja-JP');
  const scenarios = el('div', '', 'origin-costs');
  value.append(
    el('p', 'NEXUS の機能を一から作り直す場合の概算です。売却価格や実際の支出は含みません。'),
    scenarios,
  );
  const rate = 8000;
  for (const [name, time, price] of [
    ['保守的', 10 * 160, 6000],
    ['標準', hours, rate],
    ['高水準', 30 * 160, 10000],
  ]) {
    const item = el('div', '');
    item.append(
      el('b', name),
      el('strong', format((time * price) / 10000) + '万円'),
      el('small', format(time) + '時間 × ' + format(price) + '円／時'),
    );
    scenarios.append(item);
  }
  const basis = el('details', '');
  basis.append(
    el('summary', '標準の内訳と試算の根拠'),
    el('p', '主要10モードと共通機能を対象に、1人日を8時間として見積もりました。'),
  );
  for (const [name, days] of work) {
    basis.append(
      el('div', name + '　' + days + '人日（' + format((days * 8 * rate) / 10000) + '万円）'),
    );
  }
  basis.append(
    el(
      'p',
      '2026年12月30日時点（0883719a）。主要JSの行数は学習4,308行、世界観測・解析15,052行、百科事典5,281行、同期・保存・オフライン2,770行。',
    ),
    el(
      'small',
      '学習と百科事典は各テンプレート、世界はfrontend/worldのJS、同期等はcloud.js・storage.js・sw.jsを集計。',
    ),
    el(
      'p',
      '01の開発履歴にはマージも含まれるため、コミット数や行数を作業時間に換算していません。人日と単価は仮定です。保守的は既存部品を再利用して10人月、高水準は設計・検証を厚くして30人月と仮定（各月160時間）。教材の新規執筆や運用費は対象外です。',
    ),
  );
  const custom = el('details', '');
  custom.append(el('summary', '条件を変えて試算する（任意）'));
  const estimate = el('output', '');
  const inputs = ['再開発時間（時間）', '時間単価（円）'].map((label, index) => {
    const field = el('label', label);
    const input = el('input', '');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = '1';
    input.max = '10000000';
    input.required = true;
    input.defaultValue = String(index ? rate : hours);
    input.oninput = updateEstimate;
    field.append(input);
    custom.append(field);
    return input;
  });
  function updateEstimate() {
    estimate.textContent = inputs.every((input) => input.validity.valid)
      ? '再開発費　¥' + format(inputs[0].valueAsNumber * inputs[1].valueAsNumber)
      : '1〜10,000,000の整数を入力してください。';
  }
  updateEstimate();
  custom.append(estimate, el('p', '入力値は保存しません。'));
  value.append(basis, custom);
  const first = exhibit('05　初期画面');
  const image = el('img', '');
  image.loading = 'lazy';
  image.alt = '技術資格 Study Portal Ver.2.5 の学習画面';
  image.src = new URL('./first.webp', import.meta.url);
  const download = el('a', '再現画面を保存 ↓');
  download.download = 'Study-Portal-2.5.webp';
  download.href = image.src;
  first.append(
    image,
    download,
    el('p', '2026.12.05 · bd0fd790 の HTML を空の端末で再現。当日の表示内容は未検証。'),
  );
  const awards = exhibit('06　実績解除');
  const letter = exhibit('07　未来へのメッセージ');
  let sealed = window.portalDB.read(key);
  function badges() {
    awards.replaceChildren(awards.firstChild);
    for (const [title, done] of [
      ['創設者 · 初回公開', total > 0],
      ['千の足跡 · 1,000 commits', total >= 1000],
      ['最初の一問 · 学習完了', completed == null ? null : completed > 0],
      ['時を越えて · 手紙を保存', !!sealed],
    ]) {
      awards.append(
        el('p', (done == null ? '未検証' : done ? '✦ 解除' : '◇ 未解除') + '　' + title),
      );
    }
  }
  badges();
  const message = el('textarea', '');
  message.maxLength = 2000;
  message.placeholder = '未来の自分へ';
  message.setAttribute('aria-label', message.placeholder);
  const password = el('input', '');
  password.type = 'password';
  password.autocomplete = 'off';
  password.placeholder = '手紙専用の合言葉（10文字以上）';
  password.setAttribute('aria-label', password.placeholder);
  const action = el('button', '');
  const status = el('p', '');
  status.setAttribute('role', 'status');
  function lock() {
    message.value = password.value = '';
    message.hidden = !!sealed;
    action.textContent = sealed ? '手紙を開く' : '暗号化して保存';
  }
  lock();
  action.onclick = async () => {
    if (!valid()) return dialog.close();
    if (password.value.length < 10 || (!message.hidden && !message.value.trim())) {
      status.textContent = '合言葉は10文字以上、本文は空欄にできません。';
      return;
    }
    action.disabled = message.disabled = password.disabled = true;
    try {
      if (message.hidden) {
        const secret = await letterKey(password.value, new Uint8Array(sealed.salt));
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: new Uint8Array(sealed.iv) },
          secret,
          new Uint8Array(sealed.body),
        );
        if (!valid() || !dialog.open) return dialog.close();
        message.value = new TextDecoder().decode(plain);
        message.hidden = false;
        action.textContent = '更新して再封印';
        status.textContent = '';
      } else {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const secret = await letterKey(password.value, salt);
        const body = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv },
          secret,
          new TextEncoder().encode(message.value),
        );
        if (!valid() || !dialog.open) return dialog.close();
        const next = { salt: [...salt], iv: [...iv], body: [...new Uint8Array(body)] };
        await window.portalDB.put(key, next, { afterCommit: true });
        sealed = next;
        lock();
        badges();
        status.textContent = 'この端末に保存しました。';
      }
    } catch {
      status.textContent = '合言葉または端末の保存状態を確認してください。';
    } finally {
      action.disabled = message.disabled = password.disabled = false;
    }
  };
  letter.append(
    el('p', 'この端末のみ。合言葉を失うと復元できません。'),
    message,
    password,
    action,
    status,
  );
  const controller = new AbortController();
  dialog.onclose = () => {
    controller.abort();
    lock();
    dialog.remove();
  };
  document.body.append(dialog);
  dialog.showModal();
  refreshHistory(dialog, git, history, valid, controller.signal);
  return dialog;
}
