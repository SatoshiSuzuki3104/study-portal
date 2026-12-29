'use strict';
importScripts('sync.js');
const BASE = 'https://satoshisuzuki3104.github.io/study-portal/';
const MAIN = '技術資格 Study Portal Ver.2.6.html';
function checkPacket(packet, sender, current) {
  if (typeof packet !== 'string' || packet.length > 250000 || !packet.startsWith('SP26:'))
    throw Error('登録データが不正です。');
  if (sender.frameId !== 0 || !sender.tab) throw Error('ChatGPTのメイン画面から操作してください。');
  const p = JSON.parse(packet.slice(5)),
    s = new URL(sender.url),
    u = new URL(p.url),
    live = new URL(current.url);
  const allowed = ['https://chatgpt.com', 'https://chat.openai.com'];
  const path = (x) => x.pathname.replace(/\/$/, '');
  if (
    !allowed.includes(s.origin) ||
    live.origin !== s.origin ||
    u.origin !== live.origin ||
    path(u) !== path(live) ||
    u.search ||
    u.hash ||
    u.username ||
    u.password ||
    !/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(u.pathname)
  )
    throw Error(
      '現在の会話URLが登録コードと一致しません。会話を再読み込みしてから登録してください。',
    );
  if (sender.documentId && current.documentId && sender.documentId !== current.documentId)
    throw Error('会話ページが切り替わりました。再度登録してください。');
  const m = p.meta,
    rows = m?.rows;
  const qual =
    m &&
    typeof m.scope === 'string' &&
    m.scope.split('|').length === 3 &&
    !['municipalPractice', 'textbookStudy', 'dailyDiary'].includes(m.type) &&
    Array.isArray(rows) &&
    rows.length >= 1 &&
    rows.length <= 200;
  const text =
    m?.type === 'textbookStudy' &&
    [1, 2].includes(m.version) &&
    m.mode === 'explain' &&
    !m.scope &&
    Array.isArray(rows) &&
    rows.length === 1 &&
    rows[0]?.verified === true &&
    (m.version === 1 ? typeof rows[0].id === 'string' : typeof rows[0].requestId === 'string') &&
    typeof rows[0].book === 'string' &&
    typeof rows[0].section === 'string' &&
    typeof rows[0].pages === 'string';
  const diary =
    m?.type === 'dailyDiary' &&
    m.version === 1 &&
    m.mode === 'explain' &&
    !m.scope &&
    Array.isArray(rows) &&
    rows.length === 1 &&
    rows[0]?.verified === true &&
    typeof rows[0].date === 'string';
  if (!qual && !text && !diary) throw Error('資格・テキスト・日記の登録コードが必要です。');
}
// Only the Portal uses its existing authenticated Supabase connection.
async function relay(packets, batch, context) {
  if (typeof window.sp140Register !== 'function')
    return { ok: false, message: 'NEXUS公開版を更新してから再試行してください。' };
  try {
    return await window.sp140Register(packets, batch, context);
  } catch (error) {
    return { ok: false, message: String(error.message || error) };
  }
}
async function timed(p, ms, message) {
  let timer;
  try {
    return await Promise.race([
      p,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error(message)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
let running = false;
async function portalTab() {
  const tabs = await timed(
    chrome.tabs.query({ url: BASE + '*' }),
    5000,
    'Portalタブの検索がタイムアウトしました。',
  );
  const candidates = tabs.filter((t) => {
    try {
      const u = new URL(t.url);
      return (
        u.origin + u.pathname.slice(0, u.pathname.lastIndexOf('/') + 1) === BASE &&
        [MAIN, 'index.html', ''].includes(decodeURIComponent(u.pathname.split('/').at(-1)))
      );
    } catch (_) {
      return false;
    }
  });
  if (candidates.length !== 1)
    throw Error(
      candidates.length
        ? 'Portalが複数タブ開いています。1タブだけ残してください。'
        : '既存のPortalタブが見つかりません。公開版を同じChromeで開いてください。',
    );
  if (candidates[0].discarded || candidates[0].frozen)
    throw Error('Portalタブが休止中です。一度Portalを表示してから再登録してください。');
  return candidates[0];
}
async function registerInPortal(tab, packets, batch, context = null) {
  const [result] = await timed(
    chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      world: 'MAIN',
      func: relay,
      args: [packets, batch, context],
    }),
    90000,
    'Portalの保存結果を確認できません。再試行時に登録済みデータを照合します。',
  );
  return result?.result || { ok: false, message: 'Portalから応答がありません。' };
}
async function handle(packet, sender, requestId) {
  if (
    sender.frameId !== 0 ||
    !Number.isInteger(sender.tab?.id) ||
    !['https://chatgpt.com', 'https://chat.openai.com'].includes(new URL(sender.url).origin)
  )
    throw Error('ChatGPTのメイン画面から操作してください。');
  // Read the actual top-frame URL, not the potentially stale sender URL after SPA navigation.
  const [live] = await timed(
    chrome.scripting.executeScript({
      target: { tabId: sender.tab.id, frameIds: [0] },
      world: 'ISOLATED',
      func: () => location.href,
    }),
    5000,
    '会話URLの確認がタイムアウトしました。ChatGPTを再読み込みしてください。',
  );
  if (!live || typeof live.result !== 'string')
    throw Error('現在の会話URLを取得できませんでした。');
  checkPacket(packet, sender, { url: live.result, documentId: live.documentId });
  if (typeof requestId !== 'string' || !requestId || requestId.length > 100)
    throw Error('登録操作の識別子が不正です。');
  if (running || batchRunning) throw Error('別の登録処理中です。');
  running = true;
  try {
    const portal = await portalTab();
    const outcome = await registerInPortal(portal, [packet], false);
    if (!outcome.ok) return outcome;
    const result = outcome.outcomes[0];
    if (result.kind === 'gate')
      return { ok: false, message: '登録コードとPortalの保存仕様を照合できませんでした。' };
    outcome.message = '新規 ' + result.added + '件／登録済み ' + result.skipped + '件';
    if (!outcome.closeEligible || result.skipped)
      return {
        ...outcome,
        keptReason: '登録済みの対象があるか、登録先へ移動できなかったためタブを残しました。',
      };
    // Only close the original top-frame document after a fresh check. No other tab is touched.
    try {
      if (!live.documentId)
        return { ...outcome, keptReason: '会話文書を識別できないため、タブを残しました。' };
      // Capture the return preference before the final document check, not after it.
      let returnToPortal = false;
      try {
        const active = await chrome.tabs.get(sender.tab.id);
        returnToPortal = active.active === true;
      } catch (_) {}
      const [last] = await timed(
        chrome.scripting.executeScript({
          target: { tabId: sender.tab.id, frameIds: [0] },
          world: 'ISOLATED',
          func: (id) => {
            const panel = document.getElementById('sp263-panel');
            const visible = (n) =>
              !!n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden';
            const generating = Array.from(
              document.querySelectorAll(
                'button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],button[aria-label="回答を停止"]',
              ),
            ).some(visible);
            // Do not re-scan every form/control at completion: ChatGPT may keep hidden
            // or decorative contenteditable nodes in the composer. The toolbar records
            // a real, trusted user edit (or pre-existing draft) before this final check.
            return {
              url: location.href,
              sameRequest:
                panel?.dataset.nexusRequest === id && panel.dataset.nexusSending === 'yes',
              generating,
              initialDraft: panel?.dataset.nexusInitialDraft === 'yes',
              visible: document.visibilityState === 'visible',
              edited: panel?.dataset.nexusEdited === 'yes',
            };
          },
          args: [requestId],
        }),
        5000,
        '会話の再確認がタイムアウトしました。',
      );
      if (
        !last ||
        last.documentId !== live.documentId ||
        last.result?.url !== live.result ||
        !last.result?.sameRequest ||
        last.result.generating ||
        last.result.initialDraft ||
        last.result.edited
      )
        return {
          ...outcome,
          keptReason: !last
            ? '会話の状態を再確認できないため、タブを残しました。'
            : last.result?.generating
              ? '回答生成中のため、タブを残しました。'
              : last.result?.initialDraft
                ? '送信前から未送信の入力があったため、タブを残しました。'
                : last.result?.edited
                  ? '登録中に入力が変更されたため、タブを残しました。'
                  : '会話または登録操作の識別子が変わったため、タブを残しました。',
        };
      // No extra asynchronous lookup between the final document check and close.
      await chrome.tabs.remove(sender.tab.id);
      let returned = false;
      if (returnToPortal) {
        try {
          const currentPortal = await chrome.tabs.get(portal.id);
          if (currentPortal.url === portal.url) {
            await chrome.tabs.update(portal.id, { active: true });
            returned = true;
          }
        } catch (_) {}
      }
      return { ...outcome, closed: true, returned };
    } catch (e) {
      return {
        ...outcome,
        keptReason: '登録は成功しましたが、自動で閉じられませんでした：' + String(e.message || e),
      };
    }
  } finally {
    running = false;
  }
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type !== 'nexus-toolbar-126') return;
  handle(msg.packet, sender, msg.requestId).then(sendResponse, (e) =>
    sendResponse({ ok: false, message: String(e.message || e) }),
  );
  return true;
});

function showNexusToolbar() {
  const ID = 'sp263-panel';
  // Capture whether the composer already contains an unsent draft at toolbar open.
  // Only inspect likely ChatGPT composer nodes, never the whole form tree at close.
  const composerSelector =
    '#prompt-textarea,textarea[data-testid="prompt-textarea"],form [contenteditable="true"],form textarea';
  const visibleComposer = (n) =>
    !!n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden';
  const composerNodes = () =>
    Array.from(document.querySelectorAll(composerSelector))
      .filter(visibleComposer)
      .sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
  const composerDraftPresent = () => {
    const n = composerNodes()[0];
    return !!n && String(n.value ?? n.innerText ?? n.textContent ?? '').trim().length > 0;
  };
  const attachmentPresent = () =>
    Array.from(document.querySelectorAll('input[type="file"]')).some((n) => n.files?.length > 0);
  const initialDraft = composerDraftPresent() || attachmentPresent();
  const oldPanel = document.getElementById(ID);
  if (oldPanel) {
    oldPanel._nexusCleanup?.();
    oldPanel.remove();
  }
  const panel = document.createElement('div');
  panel.id = ID;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Study Portal');
  panel.style.cssText =
    'position:fixed;top:12px;right:12px;z-index:2147483647;width:min(440px,calc(100vw - 24px));max-height:85vh;overflow:auto;padding:16px;box-sizing:border-box;background:#fff;color:#172520;border:2px solid #35745d;border-radius:12px;box-shadow:0 4px 24px #0005;font:14px/1.55 sans-serif;text-align:left;';
  const head = document.createElement('div');
  head.textContent = 'NEXUS｜直接登録（拡張 1.7.0）';
  head.style.cssText = 'font-weight:bold;margin-bottom:8px';
  panel.append(head);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '閉じる';
  close.style.cssText =
    'float:right;padding:4px 8px;color:#172520;background:#eee;border:1px solid #aaa;border-radius:5px';
  close.onclick = () => {
    panel._nexusCleanup?.();
    panel.remove();
  };
  head.prepend(close);
  const status = document.createElement('div');
  status.textContent = '登録コードを貼り付けるか、ChatGPT上で選択してください。';
  status.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
  panel.append(status);
  const controls = document.createElement('div');
  controls.style.cssText = 'margin-top:8px';
  panel.append(controls);
  panel.dataset.nexusInitialDraft = initialDraft ? 'yes' : 'no';
  document.body.append(panel);
  // A trusted edit made while registration is in flight cancels auto-close.
  const markComposerEdit = (event) => {
    if (panel.dataset.nexusSending !== 'yes' || !event.isTrusted) return;
    const target = event.target;
    if (
      target instanceof Element &&
      (target.closest(composerSelector) || target.matches('input[type="file"]'))
    ) {
      panel.dataset.nexusEdited = 'yes';
    }
  };
  document.addEventListener('input', markComposerEdit, true);
  document.addEventListener('change', markComposerEdit, true);
  panel._nexusCleanup = () => {
    document.removeEventListener('input', markComposerEdit, true);
    document.removeEventListener('change', markComposerEdit, true);
  };
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText =
      'display:block;width:100%;margin:6px 0;padding:9px;color:#172520;background:#e6f1e9;border:1px solid #8ba899;border-radius:6px;cursor:pointer;text-align:left';
    b.onclick = fn;
    controls.append(b);
    return b;
  };
  const textarea = (value, placeholder) => {
    const t = document.createElement('textarea');
    t.value = value;
    t.placeholder = placeholder;
    t.style.cssText =
      'display:block;width:100%;box-sizing:border-box;min-height:130px;margin:8px 0;padding:8px;color:#172520;background:#fff;border:1px solid #8ba899;border-radius:4px';
    controls.append(t);
    return t;
  };
  const batchStatus = document.createElement('div');
  batchStatus.style.whiteSpace = 'pre-wrap';
  batchStatus.setAttribute('role', 'status');
  controls.append(batchStatus);
  const progress = document.createElement('progress');
  progress.max = 100;
  controls.append(progress);
  const port = chrome.runtime.connect({ name: 'nexus-sync-140' });
  const sendBatch = (action) => {
    try {
      port.postMessage(action);
    } catch (_) {
      batchStatus.textContent = '接続が切れました。拡張機能を開き直してください。';
    }
  };
  const start = button('直近5日分を一括同期', (event) => {
    if (event.isTrusted) sendBatch('start');
  });
  const stop = button('同期を中断', (event) => {
    if (event.isTrusted) sendBatch('stop');
  });
  const retry = button('失敗分・未処理分を再試行', (event) => {
    if (event.isTrusted) sendBatch('retry');
  });
  stop.disabled = retry.disabled = true;
  port.onMessage.addListener((job) => {
    if (!job) return;
    if (job.error) {
      batchStatus.textContent = job.error;
      return;
    }
    const {
      period,
      active,
      phase,
      discovered,
      processed,
      added,
      skipped,
      outside,
      gate,
      failures,
      percent,
      message,
    } = job;
    batchStatus.textContent =
      period.start +
      ' ～ ' +
      period.end +
      '（日本時間）｜' +
      phase +
      '\n会話の調査 ' +
      discovered +
      '件／処理済み ' +
      processed +
      '件' +
      '\n新規登録 ' +
      added +
      '件／登録済みスキップ ' +
      skipped +
      '件' +
      '\n対象外 ' +
      outside +
      '件／照合不合格 ' +
      gate +
      '件／失敗 ' +
      failures +
      '件' +
      '\n進捗 ' +
      percent +
      '%' +
      (message ? '\n' + message : '');
    progress.value = percent;
    start.disabled = active;
    stop.disabled = !active;
    retry.disabled = active || !job.retry;
  });
  port.onDisconnect.addListener(() => {
    batchStatus.textContent = '接続が切れました。拡張機能を開き直してください。';
    start.disabled = stop.disabled = retry.disabled = true;
  });
  const cleanup = panel._nexusCleanup;
  panel._nexusCleanup = () => {
    cleanup();
    port.disconnect();
  };
  if (!/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(location.pathname)) {
    status.textContent = '個別登録はChatGPTの会話ページから実行できます。';
    return;
  }
  const url = location.origin + location.pathname;
  const { extract, unique, generating, readAnswers } = globalThis.nexusChat;
  const cardSummary = (row) => {
    if (!Array.isArray(row.cards)) return '';
    const counts = new Map(['基礎', '応用', '難問', '未分類'].map((level) => [level, 0]));
    let originals = 0;
    let reviews = 0;
    let validOriginals = 0;
    for (const card of row.cards) {
      const original = card?.kind === 'exam' || card?.kind === 'reference';
      if (original ? ++originals > 30 : ++reviews > 30) continue;
      if (typeof card?.q !== 'string' || !card.q.trim()) continue;
      if (original) {
        validOriginals++;
        continue;
      }
      if (typeof card.a !== 'string' || !card.a.trim()) continue;
      const level = counts.has(card.difficulty) ? card.difficulty : '未分類';
      counts.set(level, counts.get(level) + 1);
    }
    const prefix = validOriginals ? ' 過去問' + validOriginals + '件' : '';
    return (
      prefix + Array.from(counts, ([level, count]) => (count ? ' ' + level + count : '')).join('')
    );
  };
  const label = (m) =>
    m.type === 'dailyDiary'
      ? '日記｜' + m.rows[0].date
      : m.type === 'textbookStudy'
        ? 'テキスト｜' + m.rows.map((r) => r.book + ' ' + r.section + ' P' + r.pages).join(' ／ ')
        : m.type === 'municipalPractice'
          ? '実務｜' + m.rows.map((r) => r.name).join(' ／ ')
          : m.mode
            ? '論文 ' + m.mode + '｜' + m.rows.map((r) => r.titleJa || r.title).join(' ／ ')
            : m.scope +
              '｜' +
              m.rows.map((r) => '問' + r.q + ' ' + r.genre + cardSummary(r)).join(' ／ ');
  const copy = (m) => {
    const packet = 'SP26:' + JSON.stringify({ url, meta: m });
    const t = textarea(packet, '');
    t.readOnly = true;
    t.focus();
    t.select();
    status.textContent =
      '直接登録できない分類です。結合済みデータをコピーして従来方式で登録してください。';
  };
  const sendDirect = (m) => {
    if (generating()) {
      status.textContent = '回答が生成中です。完了してから登録してください。';
      return;
    }
    if (
      (!m.scope && !['textbookStudy', 'dailyDiary'].includes(m.type)) ||
      m.type === 'municipalPractice'
    ) {
      copy(m);
      return;
    }
    const packet = 'SP26:' + JSON.stringify({ url, meta: m });
    if (packet.length > 250000) {
      status.textContent = '登録データが長すぎます。';
      return;
    }
    if (panel.dataset.nexusSending === 'yes') return;
    panel.dataset.nexusSending = 'yes';
    const requestId = crypto.randomUUID();
    panel.dataset.nexusRequest = requestId;
    close.disabled = true;
    status.textContent = '登録先を確認しています…\n' + label(m);
    chrome.runtime.sendMessage({ type: 'nexus-toolbar-126', packet, requestId }, (r) => {
      const error = chrome.runtime.lastError?.message;
      delete panel.dataset.nexusSending;
      delete panel.dataset.nexusRequest;
      close.disabled = false;
      if (!panel.isConnected) return;
      status.textContent =
        error || !r?.ok
          ? '登録完了を確認できませんでした。\n' + (error || r?.message || '応答がありません。')
          : (r.cloud ? 'クラウドと端末で保存を確認しました。' : '端末保存を確認しました。') +
            '\n' +
            r.message +
            (r.keptReason ? '\n' + r.keptReason : '');
    });
  };
  const metaText = (m) =>
    (m.type === 'dailyDiary'
      ? 'STUDY_PORTAL_DIARY_META '
      : m.type === 'textbookStudy'
        ? 'STUDY_PORTAL_TEXT_META '
        : m.type === 'municipalPractice'
          ? 'STUDY_PORTAL_PRACTICE_META '
          : m.scope
            ? 'STUDY_PORTAL_META '
            : 'STUDY_PORTAL_PAPER_META ') + JSON.stringify(m);
  const submitOne = (raw) => {
    const a = unique(extract(raw));
    if (a.length !== 1) {
      status.textContent = a.length
        ? '登録コードが複数あります。1件ずつ貼り付けてください。'
        : '有効な登録コードを認識できません。STUDY_PORTAL_META からJSON末尾まで貼り付けてください。';
      return;
    }
    status.textContent = '登録先：' + label(a[0]);
    if (a[0].scope || ['textbookStudy', 'dailyDiary'].includes(a[0].type)) sendDirect(a[0]);
    else copy(a[0]);
  };
  const input = textarea('', 'STUDY_PORTAL_META { ... } をここへ貼り付け');
  button('貼り付けたコードを解析・登録', () => submitOne(input.value));
  button('クリップボードから取得', async () => {
    try {
      const raw = await navigator.clipboard.readText();
      input.value = raw;
      submitOne(raw);
    } catch (e) {
      status.textContent = 'クリップボードを読めません。上の欄に Ctrl+V で貼り付けてください。';
      input.focus();
    }
  });
  button('選択中のテキストを解析', () => {
    const raw = String(window.getSelection?.()?.toString() || '');
    if (!raw) {
      status.textContent = 'ChatGPTのメッセージ内で登録コードを選択してから押してください。';
      return;
    }
    input.value = raw;
    submitOne(raw);
  });
  const choose = (found, reason) => {
    status.textContent =
      reason + '\n登録する資格・科目・年度・問題番号を確認してください。候補は自動送信しません。';
    for (const m of found.slice().reverse().slice(0, 10))
      button('登録：' + label(m), () => {
        input.value = metaText(m);
        sendDirect(m);
      });
  };
  try {
    const result = readAnswers(null, true);
    if (result.status !== 'ready') {
      status.textContent = '完了した最新の回答を確認できません。回答完了後に再試行してください。';
    } else if (result.gate) {
      status.textContent = '最新の回答の照合ゲートまたは分類コードを確認できません。';
    } else if (result.answers.length === 1) {
      input.value = metaText(result.answers[0]);
      sendDirect(result.answers[0]);
    } else if (result.answers.length) {
      choose(result.answers, '最新の回答に複数の分類コードがあります。');
    } else {
      status.textContent = '最新の回答に登録コードがありません。';
    }
  } catch (_) {
    status.textContent = '最新の回答を取得できませんでした。';
  }
}
// Explicit click on the NEXUS toolbar icon prepares a new, unsent conversation.
// These functions must remain standalone for scripting.executeScript.
function readStudyPrompt() {
  if (
    location.origin !== 'https://satoshisuzuki3104.github.io' ||
    !location.pathname.startsWith('/study-portal/')
  )
    return { ok: false, message: 'NEXUS公開版を開いてください。' };
  if (
    typeof mode40 === 'undefined' ||
    mode40 !== 'qual' ||
    !window.portalDB?.ready ||
    window.portalDB.fault ||
    busy40 ||
    !$('storageStartup').hidden ||
    $('global40').inert
  )
    return { ok: false, message: '資格学習画面の準備完了後に操作してください。' };
  if (!window.portalHasDraft || window.portalHasDraft())
    return { ok: false, message: '未保存の入力を保存してから操作してください。' };
  const prompt = $('prompt')?.value;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 150000)
    return { ok: false, message: 'プロンプトが空か長すぎます。' };
  return { ok: true, prompt, url: state.chat[qual().id] || 'https://chatgpt.com/' };
}
function freshChatUrl(value) {
  const u = new URL(value);
  if (
    !['https://chatgpt.com', 'https://chat.openai.com'].includes(u.origin) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !/^\/(?:g\/[a-zA-Z0-9_-]+(?:\/project)?\/?)?$/.test(u.pathname)
  )
    throw Error(
      '新規ChatGPT画面またはプロジェクトURLのみ対応します。従来のコピー方式を使用してください。',
    );
  return u.href;
}
function insertStudyPrompt(text, expected) {
  if (location.href !== expected)
    return { status: 'blocked', message: '移動先が変更されました。手動で入力してください。' };
  const visible = (n) => !!n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden';
  if (document.visibilityState !== 'visible')
    return { status: 'blocked', message: 'ChatGPTタブを表示してください。' };
  const nodes = Array.from(
    document.querySelectorAll('#prompt-textarea,textarea[data-testid="prompt-textarea"]'),
  ).filter(visible);
  if (nodes.length === 0) return { status: 'waiting' };
  if (nodes.length !== 1) return { status: 'blocked', message: '入力欄を一意に識別できません。' };
  const n = nodes[0],
    value = () => String(n.value ?? n.innerText ?? n.textContent ?? '');
  const hasDraft = () => {
    if (n.tagName === 'TEXTAREA') return value().length > 0;
    if (n.textContent.length > 0) return true;
    // An empty ProseMirror paragraph can contain a single structural BR.
    if (n.childNodes.length === 0) return false;
    if (n.childNodes.length !== 1) return true;
    const child = n.firstChild;
    return !(
      child.nodeType === 1 &&
      (child.tagName === 'BR' ||
        (child.tagName === 'P' &&
          (child.childNodes.length === 0 ||
            (child.childNodes.length === 1 && child.firstChild.nodeName === 'BR'))))
    );
  };
  const blocked = () =>
    hasDraft() ||
    n.disabled ||
    n.readOnly ||
    n.getAttribute('aria-disabled') === 'true' ||
    n.getAttribute('aria-readonly') === 'true' ||
    !!n.closest('[inert]') ||
    Array.from(document.querySelectorAll('input[type="file"]')).some((e) => e.files?.length) ||
    Array.from(
      document.querySelectorAll(
        'form [data-testid*="attachment"],form [data-testid*="file-preview"],button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],button[aria-label="回答を停止"]',
      ),
    ).some(visible);
  if (blocked()) return { status: 'blocked', message: '既存の入力・添付・生成を保護しました。' };
  if (!n.isContentEditable && n.tagName !== 'TEXTAREA')
    return { status: 'blocked', message: '未対応の入力欄です。' };
  n.focus({ preventScroll: true });
  if (!n.isConnected || blocked() || document.activeElement !== n)
    return { status: 'blocked', message: '入力欄または状態が変更されたため停止しました。' };
  try {
    if (n.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(n, text);
      n.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      if (!document.execCommand('insertText', false, text))
        return { status: 'blocked', message: '自動入力できませんでした。手動で入力してください。' };
    }
    const normalize = (v) => v.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');
    const paragraphs = () =>
      n.isContentEditable &&
      n.childNodes.length > 0 &&
      Array.from(n.childNodes).every((e) => e.nodeName === 'P')
        ? Array.from(n.childNodes)
            .map((e) =>
              e.childNodes.length === 1 && e.firstChild.nodeName === 'BR' ? '' : e.innerText,
            )
            .join('\n')
        : null;
    const paragraphText = paragraphs();
    if (
      normalize(value()) !== normalize(text) &&
      (paragraphText === null || normalize(paragraphText) !== normalize(text))
    )
      return { status: 'blocked', message: '入力内容を確認できません。送信せず確認してください。' };
    return { status: 'inserted' };
  } catch (_) {
    return { status: 'blocked', message: '入力に失敗しました。内容を確認してください。' };
  }
}
async function launchStudy(tab) {
  const [read] = await timed(
    chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      world: 'MAIN',
      func: readStudyPrompt,
    }),
    5000,
    'NEXUSの入力取得がタイムアウトしました。',
  );
  if (read?.result?.ok !== true)
    throw Error(read?.result?.message || 'NEXUSから応答がありません。');
  const url = freshChatUrl(read.result.url),
    prompt = read.result.prompt;
  const fresh = await chrome.tabs.create({ url, active: true, openerTabId: tab.id });
  if (!Number.isInteger(fresh.id)) throw Error('新規タブを識別できません。');
  // A short bounded wait; never retry a partially edited composer.
  try {
    for (let i = 0; i < 30; i++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const current = await chrome.tabs.get(fresh.id);
      if (!current.active) throw Error('別タブに移動したため自動入力を停止しました。');
      if (current.status !== 'complete') continue;
      const [result] = await timed(
        chrome.scripting.executeScript({
          target: { tabId: fresh.id, frameIds: [0] },
          world: 'ISOLATED',
          func: insertStudyPrompt,
          args: [prompt, url],
        }),
        3000,
        '入力確認がタイムアウトしました。',
      );
      if (result?.result?.status === 'inserted') {
        await chrome.action.setTitle({
          tabId: fresh.id,
          title: 'NEXUS 1.7.0：入力済み・内容を確認して送信してください',
        });
        return;
      }
      if (result?.result?.status !== 'waiting')
        throw Error(result?.result?.message || '入力欄の確認に失敗しました。');
    }
    throw Error('入力欄の準備が完了しませんでした。');
  } catch (e) {
    await chrome.action.setBadgeText({ tabId: fresh.id, text: '!' });
    await chrome.action.setTitle({
      tabId: fresh.id,
      title: 'NEXUS 1.7.0：' + String(e.message || e).slice(0, 180),
    });
    throw e;
  }
}
let studyLaunching = false;
// Toolbar clicks inject a fresh isolated-world script; no persistent content-script listener.
async function launch(tab) {
  if (!Number.isInteger(tab?.id)) return;
  try {
    const u = new URL(tab.url || '');
    if (
      u.origin === 'https://satoshisuzuki3104.github.io' &&
      u.pathname.startsWith('/study-portal/')
    ) {
      if (studyLaunching) throw Error('新規依頼の準備中です。');
      studyLaunching = true;
      try {
        await launchStudy(tab);
        await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
      } finally {
        studyLaunching = false;
      }
      return;
    }
    if (!['https://chatgpt.com', 'https://chat.openai.com'].includes(u.origin))
      throw Error('NEXUS資格学習またはChatGPTの会話を表示してから押してください。');
    await injectChat(tab.id);
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      world: 'ISOLATED',
      func: showNexusToolbar,
    });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'NEXUS 1.7.0：現在の解説を登録' });
  } catch (e) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({
      tabId: tab.id,
      title: 'NEXUS 1.7.0：' + String(e.message || e).slice(0, 200),
    });
  }
}
chrome.action.onClicked.addListener(launch);
importScripts('history-worker.js');
