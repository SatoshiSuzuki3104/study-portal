'use strict';

const CHAT_ORIGINS = ['https://chatgpt.com', 'https://chat.openai.com'];
const CHECKPOINT = 'nexus140.sync';
const CONVERSATION_LIMIT = 150;
const syncPorts = new Map();
let batchRunning = false;
let batchJob;
let crawlerTab;

function recentPeriod(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'short',
  });
  return {
    start: formatter.format(new Date(+now - 4 * 86400000)),
    end: formatter.format(now),
  };
}

function publish() {
  if (!batchJob) return;
  const { period, phase, entries, limited, outside, message, listing, origin } = batchJob;
  const processed = entries.filter((entry) => entry.done && !entry.pending).length;
  const payload = {
    period,
    phase,
    message,
    active: batchRunning,
    discovered: entries.length + outside,
    processed: processed + outside,
    added: entries.reduce((sum, entry) => sum + (entry.added || 0), 0),
    skipped: entries.reduce((sum, entry) => sum + (entry.skipped || 0), 0),
    gate: entries.reduce((sum, entry) => sum + (entry.gate || 0), 0),
    outside: outside + entries.filter((entry) => entry.outside).length,
    failures:
      entries.filter((entry) => entry.failed && !entry.pending).length +
      Number(listing === 'failed'),
    percent:
      entries.length + outside
        ? Math.round((100 * (processed + outside)) / (entries.length + outside))
        : listing === 'ready' && !batchRunning
          ? 100
          : 0,
    retry: listing === 'failed' || entries.some((entry) => !entry.done || entry.failed),
  };
  if (limited) payload.message += ' 履歴の調査上限に達しました。';
  for (const [port, source] of syncPorts) {
    if (source !== origin) continue;
    try {
      port.postMessage(payload);
    } catch (_) {
      syncPorts.delete(port);
    }
  }
}

async function checkpoint() {
  publish();
  await chrome.storage.session.set({ [CHECKPOINT]: batchJob });
}

const loadCheckpoint = chrome.storage.session.get(CHECKPOINT).then((data) => {
  batchJob = data[CHECKPOINT];
  if (batchJob?.active) {
    batchJob.active = false;
    batchJob.phase = '中断';
    batchJob.message = '前回の同期が中断されました。未処理分を再試行できます。';
    if (batchJob.listing !== 'ready') batchJob.listing = 'failed';
    for (const entry of batchJob.entries) delete entry.pending;
  }
});

function injectChat(tabId) {
  return chrome.scripting.executeScript({
    target: { tabId, frameIds: [0] },
    world: 'ISOLATED',
    files: ['chatgpt.js'],
  });
}

function releaseCrawlerTab(tabId) {
  if (crawlerTab?.id === tabId) crawlerTab.released = true;
}
// Once a person takes a crawler tab it is theirs, even if they switch away.
chrome.tabs.onActivated.addListener(({ tabId }) => releaseCrawlerTab(tabId));
chrome.tabs.onDetached.addListener(releaseCrawlerTab);

async function onCrawlerTab(url, operation, job = batchJob) {
  const tab = await chrome.tabs.create({ active: false, url: 'about:blank' });
  const owned = { id: tab.id, released: false };
  crawlerTab = owned;
  try {
    await chrome.tabs.update(tab.id, { url });
    for (let attempt = 0; attempt < 48; attempt++) {
      if (job.cancel || owned.released) throw Error('巡回を中断しました。');
      const current = await chrome.tabs.get(tab.id);
      if (current.active) {
        owned.released = true;
        throw Error('巡回タブをユーザーに引き渡しました。');
      }
      if (current.status === 'complete') {
        if (current.url !== url) throw Error('ChatGPTへのログインと会話URLを確認してください。');
        await injectChat(tab.id);
        return await operation(tab.id);
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw Error('ChatGPTの表示確認がタイムアウトしました。');
  } finally {
    try {
      const current = await chrome.tabs.get(tab.id);
      if (!owned.released && !current.active && !current.pinned) await chrome.tabs.remove(tab.id);
    } catch (_) {
      // A user may have already closed this tab.
    }
    crawlerTab = null;
  }
}

async function scanConversation(entry, period) {
  return onCrawlerTab(entry.url, async (tabId) => {
    for (let attempt = 0; attempt < 12; attempt++) {
      if (batchJob.cancel || crawlerTab?.released) throw Error('巡回を中断しました。');
      const [read] = await chrome.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: 'ISOLATED',
        func: (period, url) =>
          location.origin + location.pathname === url
            ? globalThis.nexusChat.readAnswers(period)
            : null,
        args: [period, entry.url],
      });
      if (!read?.result) throw Error('会話が切り替わりました。');
      if (read.result.status !== 'waiting') return read.result;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw Error('回答を読み込めませんでした。');
  });
}

async function runBatch(origin, retry) {
  await loadCheckpoint;
  if (batchRunning || running) throw Error('別の登録処理中です。');
  if (retry && batchJob?.origin !== origin) throw Error('再試行できる前回の同期がありません。');
  batchRunning = true;
  if (!retry)
    batchJob = {
      origin,
      period: recentPeriod(),
      entries: [],
      outside: 0,
      listing: 'pending',
      message: '',
    };
  batchJob.cancel = false;
  batchJob.active = true;
  batchJob.message = '';
  batchJob.phase = '会話を調査中';
  publish();
  try {
    const portal = await portalTab();
    const [probe] = await chrome.scripting.executeScript({
      target: { tabId: portal.id, frameIds: [0] },
      world: 'MAIN',
      func: () => window.sp140Context?.(),
    });
    if (!probe?.result) throw Error('NEXUS公開版を更新してから再試行してください。');
    if (retry && batchJob.context && batchJob.context !== probe.result)
      throw Error('登録先のPortalまたはアカウントが変わりました。新しい同期を開始してください。');
    batchJob.context = probe.result;
    await checkpoint();
    if (batchJob.listing !== 'ready') {
      const listing = await onCrawlerTab(origin + '/', async (tabId) => {
        const [read] = await chrome.scripting.executeScript({
          target: { tabId, frameIds: [0] },
          world: 'ISOLATED',
          func: (period, limit) => globalThis.nexusChat.listConversations(period, limit),
          args: [batchJob.period, CONVERSATION_LIMIT],
        });
        return read?.result;
      });
      if (!listing?.observed) {
        batchJob.listing = 'failed';
        throw Error('ChatGPTの履歴一覧を確認できません。ログインとサイドバーを確認してください。');
      }
      batchJob.entries = listing.urls.map((url) => ({ url }));
      batchJob.outside = listing.outside;
      batchJob.limited = listing.limited;
      batchJob.listing = 'ready';
      await checkpoint();
    }

    const queue = batchJob.entries.filter((entry) => !entry.done || entry.failed);
    const pending = [];
    let packetCount = 0;
    let packetBytes = 0;
    batchJob.phase = '回答を照合中';
    for (const entry of queue) {
      if (batchJob.cancel) break;
      delete entry.failed;
      delete entry.pending;
      entry.done = false;
      try {
        const read = await scanConversation(entry, batchJob.period);
        if (batchJob.cancel) break;
        entry.gate = read.gate || 0;
        entry.unknown = read.unknown;
        if (read.status !== 'ready') throw Error('回答が未完了です。');
        const packets = read.answers
          .filter((meta) => meta.scope || ['dailyDiary', 'textbookStudy'].includes(meta.type))
          .map((meta) => 'SP26:' + JSON.stringify({ url: entry.url, meta }));
        const bytes = packets.reduce(
          (sum, packet) => sum + new TextEncoder().encode(packet).length,
          0,
        );
        if (
          packets.some((packet) => packet.length > 250000) ||
          packetBytes + bytes > 8 * 1024 * 1024 ||
          packetCount + packets.length > 500
        )
          throw Error('登録データの容量または件数が上限を超えました。');
        packetBytes += bytes;
        packetCount += packets.length;
        if (packets.length) {
          delete entry.outside;
          entry.failed = true;
          entry.pending = true;
          pending.push({ entry, packets });
        } else if (entry.unknown) {
          entry.failed = true;
          batchJob.message = '回答日時を確認できない会話があります。';
        } else entry.outside = !entry.gate;
      } catch (error) {
        if (batchJob.cancel) break;
        entry.failed = true;
        batchJob.message = String(error.message || error);
      }
      entry.done = true;
      await checkpoint();
    }
    if (batchJob.cancel) {
      for (const { entry } of pending) entry.done = false;
      batchJob.phase = '中断';
      return;
    }
    if (pending.length) {
      batchJob.phase = 'Portalで照合・保存中';
      // Mark as unconfirmed until a version-matched readback succeeds. A restart
      // can then retry these conversations, even after a lost write response.
      for (const { entry } of pending) entry.failed = true;
      await checkpoint();
      if (batchJob.cancel) {
        batchJob.phase = '中断';
        return;
      }
      const result = await registerInPortal(
        portal,
        pending.flatMap((item) => item.packets),
        true,
        batchJob.context,
      );
      if (!result.ok) throw Error(result.message);
      let index = 0;
      for (const { entry, packets } of pending) {
        const outcomes = result.outcomes.slice(index, index + packets.length);
        index += packets.length;
        entry.added =
          (entry.added || 0) + outcomes.reduce((sum, outcome) => sum + (outcome.added || 0), 0);
        entry.skipped = outcomes.reduce((sum, outcome) => sum + (outcome.skipped || 0), 0);
        entry.gate += outcomes.filter((outcome) => outcome.kind === 'gate').length;
        entry.outside = outcomes.every((outcome) => outcome.kind === 'outside') && !entry.gate;
        entry.failed = entry.unknown;
      }
    }
    batchJob.phase =
      batchJob.entries.some((entry) => entry.failed) || batchJob.limited
        ? '要確認'
        : '表示履歴の同期完了';
  } catch (error) {
    if (batchJob.listing !== 'ready') batchJob.listing = 'failed';
    batchJob.phase = batchJob.cancel ? '中断' : '要確認';
    batchJob.message = String(error.message || error);
  } finally {
    for (const entry of batchJob.entries) delete entry.pending;
    batchRunning = batchJob.active = false;
    await checkpoint();
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'nexus-sync-140' || port.sender?.frameId !== 0 || !port.sender.tab) return;
  let origin;
  try {
    origin = new URL(port.sender.url).origin;
  } catch (_) {
    return;
  }
  if (!CHAT_ORIGINS.includes(origin)) return;
  syncPorts.set(port, origin);
  port.onDisconnect.addListener(() => syncPorts.delete(port));
  loadCheckpoint.then(publish);
  port.onMessage.addListener((action) => {
    if (action === 'stop' && batchJob?.origin === origin && batchRunning) {
      batchJob.cancel = true;
      batchJob.phase = '中断待ち';
      batchJob.message = '進行中の処理を確認してから停止します。';
      publish();
    } else if (action === 'start' || action === 'retry') {
      runBatch(origin, action === 'retry').catch((error) => {
        if (batchJob) publish();
        try {
          port.postMessage({ error: String(error.message || error) });
        } catch (_) {}
      });
    }
  });
});
