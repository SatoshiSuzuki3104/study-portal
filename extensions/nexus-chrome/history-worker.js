'use strict';
// This function runs in the Portal's main world. Recheck the account and links before writing.
async function pastExamPortal(action, context, cards) {
  try {
    if (typeof window.registerPastExams !== 'function')
      throw Error('公開版Portalを再読み込みしてください。');
    const block = window.sp414RegistrationBlock();
    if (block) throw Error(block);
    const current = window.sp140Context();
    if (action !== 'list' && current !== context)
      throw Error('Portalまたはアカウントが変わりました。再調査してください。');
    const available = (key) => {
      const meta = sp32Read('meta')[key];
      return !meta || !Object.hasOwn(meta, 'exam');
    };
    if (action === 'list') {
      const groups = new Map();
      for (const key of Object.keys(state.answers || {})) {
        if (!available(key)) continue;
        const { sel } = keyMeta(key);
        if (sel.sub < 0 || !Number.isInteger(sel.q)) continue;
        const scope = key.slice(0, key.lastIndexOf('|'));
        const number = sel.id === 'energy' ? Number(questionLabel(sel.q, sel)) : sel.q;
        if (!Number.isInteger(number)) continue;
        for (const entry of answerEntries(key)) {
          const url = chatAnswerUrl(entry.url);
          const u = new URL(url);
          const path = u.origin + u.pathname;
          if (!groups.has(path)) groups.set(path, new Map());
          groups.get(path).set(key, { key, url, scope, number, label: activityDateLabel(key) });
        }
      }
      return {
        ok: true,
        value: {
          context: current,
          groups: Array.from(groups, ([url, items]) => ({ url, items: [...items.values()] })),
        },
      };
    }
    if (action === 'check') return { ok: true };
    const packets = new Map();
    for (const { key, url, q, a } of cards) {
      if (!available(key) || !answerEntries(key).some((e) => chatAnswerUrl(e.url) === url))
        throw Error('登録状況が変化しました。再調査してください。');
      if (!q.trim() || q.length > 160 || a.length > 240) throw Error('文字数を確認してください。');
      if (!packets.has(key)) packets.set(key, { key, url, exam: [] });
      const packet = packets.get(key);
      if (packet.url !== url) throw Error('同じ大問は出典を1つ選んでください。');
      const list = packet.exam;
      if (list.some((c) => c.q === q && c.a !== a)) throw Error('同じ問題文で答えが異なります。');
      if (!list.some((c) => c.q === q)) list.push({ q, a });
      if (list.length > 30) throw Error('大問ごとに30件以内で選択してください。');
    }
    const raw = Array.from(packets.values(), (packet) => JSON.stringify(packet));
    if (!raw.length || raw.length > 500) throw Error('一度に500大問まで選択できます。');
    const result = await window.registerPastExams(raw, current);
    if (!result.ok || result.outcomes.some((o) => o.kind !== 'checked' || o.added !== 1))
      throw Error('一部の追加を確認できませんでした。');
    return {
      ok: true,
      value: {
        count: result.outcomes.length,
        total: Array.from(packets.values()).reduce((n, p) => n + p.exam.length, 0),
      },
    };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

// Only consider assistant text. Never infer an answer from a generic review card.
function pastExamCandidates(group) {
  if (location.origin + location.pathname !== group.url) throw Error('会話が変わりました。');
  const { extract, generating } = globalThis.nexusChat;
  const nodes = [
    ...document.querySelectorAll(
      'main [data-message-author-role="assistant"],[role="main"] [data-message-author-role="assistant"]',
    ),
  ];
  if (!nodes.length || generating()) return null;
  const found = new Map();
  function add(item, question, answer, code, reference = false) {
    if (typeof question !== 'string' || !question.trim()) return;
    let q = question.trim();
    let a = typeof answer === 'string' ? answer.trim() : '';
    if (
      reference ||
      q.length > 160 ||
      a.length > 240 ||
      q.includes('一部省略') ||
      (!code && /計算|図[表中]|次の図|求めよ|論ぜよ|記述せよ/.test(q))
    ) {
      q = q.includes('一部省略') && q.length <= 160 ? q : q.slice(0, 150) + '（一部省略）';
      a = '';
    } else if (!a) return;
    const id = JSON.stringify([item.key, q, a]);
    if (code || !found.has(id)) found.set(id, { ...item, q, a, code });
  }
  for (const node of nodes) {
    const text = node.innerText;
    if (!text || /事前照合で停止|事前照合不合格/.test(text.slice(0, 800))) continue;
    const metadata = extract(text).filter((m) => m.scope);
    for (const meta of metadata)
      for (const row of meta.rows) {
        const item = group.items.find((i) => i.scope === meta.scope && i.number === row.q);
        if (!item || !Array.isArray(row.cards)) continue;
        for (const card of row.cards) {
          if (card?.kind === 'exam' || card?.kind === 'reference')
            add(item, card.q, card.a, true, card.kind === 'reference');
        }
      }
    // Older answers may contain one explicit problem/answer pair or sections 01 and 02.
    const body = text.split('STUDY_PORTAL_META')[0].replace(/\r/g, '');
    const matches = [
      ...body.matchAll(
        /^(?:第?問\s*(\d+)\s*[:：]?\s*)?(?:問題文|設問|問題|Q)[ \t]*[:：]\s*([^\n]+)\n\s*(?:正答|解答|答え|A)[ \t]*[:：]\s*([^\n]+)/gim,
      ),
    ];
    const sections = body.match(
      /^(?:#+\s*)?01[ .．、　]+[^\n]*問題全文[^\n]*\n([\s\S]*?)^\s*(?:#+\s*)?02[ .．、　]+[^\n]*正答[^\n]*\n\s*(?:正答|解答|答え)[：:]\s*([^\n]+)/m,
    );
    if (sections && !matches.length) {
      const q = sections[1].replace(/^[\s\S]*?^\s*問題文[：:]\s*/m, '').trim();
      matches.push(['', null, q, sections[2]]);
    }
    for (const [, number, q, a] of matches) {
      const eligible = group.items.filter(
        (i) =>
          (number ? i.number === Number(number) : matches.length === 1) &&
          (!metadata.length ||
            metadata.some((m) => m.scope === i.scope && m.rows.some((r) => r.q === i.number))),
      );
      if (
        eligible.length === 1 &&
        ![...found.values()].some((c) => c.key === eligible[0].key && c.code)
      )
        add(eligible[0], q, a, false);
    }
  }
  return [...found.values()];
}

async function handlePastExam(message) {
  if (running || batchRunning) throw Error('別の登録処理中です。');
  running = true;
  try {
    const { historyAction: action, group, context, cards } = message;
    const portal = await portalTab();
    const [preflight] = await chrome.scripting.executeScript({
      target: { tabId: portal.id },
      world: 'MAIN',
      func: pastExamPortal,
      args: [action === 'read' ? 'check' : action, context ?? null, cards ?? null],
    });
    if (!preflight.result?.ok || action !== 'read') return preflight.result;
    const u = new URL(group.url);
    if (
      !CHAT_ORIGINS.includes(u.origin) ||
      u.origin + u.pathname !== group.url ||
      !/^\/(?:c|share|g\/[\w-]+\/c)\/[\w-]+\/?$/.test(u.pathname)
    )
      throw Error('会話URLを確認してください。');
    return await onCrawlerTab(
      group.url,
      async (tabId) => {
        for (let i = 0; i < 16; i++) {
          if (crawlerTab.released) throw Error('巡回タブの操作を検出しました。');
          const [response] = await chrome.scripting.executeScript({
            target: { tabId },
            world: 'ISOLATED',
            func: pastExamCandidates,
            args: [group],
          });
          if (response.result?.length) return { ok: true, value: response.result };
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
        return { ok: true, value: [] };
      },
      { cancel: false },
    );
  } finally {
    running = false;
  }
}
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (
    sender.url !== chrome.runtime.getURL('history.html') ||
    !['list', 'read', 'save'].includes(msg?.historyAction)
  )
    return;
  handlePastExam(msg).then(send, (e) => send({ ok: false, message: e.message }));
  return true;
});
