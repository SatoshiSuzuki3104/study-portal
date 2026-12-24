'use strict';

// Runs only in the extension's isolated world.
(() => {
  const validMeta = (m) => {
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
    const text = String(raw || ''),
      out = [];
    const re =
      /STUDY_PORTAL_(?:(PAPER|PRACTICE|TEXT|DIARY)_)?META\s*[:：]?\s*(?:```(?:json|text|plaintext)?\s*)?/gi;
    let hit;
    while ((hit = re.exec(text))) {
      const start = re.lastIndex;
      if (text[start] !== '{') continue;
      let depth = 0,
        quoted = false,
        escaped = false;
      for (let j = start; j < text.length && j - start < 250000; j++) {
        const c = text[j];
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
        else if (c === '}' && --depth === 0) {
          try {
            const m = JSON.parse(text.slice(start, j + 1));
            const kind = hit[1]?.toUpperCase();
            const matches =
              kind === 'DIARY'
                ? m.type === 'dailyDiary'
                : kind === 'TEXT'
                  ? m.type === 'textbookStudy'
                  : kind === 'PRACTICE'
                    ? m.type === 'municipalPractice'
                    : kind === 'PAPER'
                      ? !['municipalPractice', 'textbookStudy', 'dailyDiary'].includes(m.type) &&
                        !m.scope
                      : !!m.scope &&
                        !['municipalPractice', 'textbookStudy', 'dailyDiary'].includes(m.type);
            if (validMeta(m) && matches) out.push(m);
          } catch (_) {}
          re.lastIndex = j + 1;
          break;
        }
      }
    }
    return out;
  };
  const unique = (list) => [...new Map(list.map((m) => [JSON.stringify(m), m])).values()];
  const userSelector =
    '[data-message-author-role="user"],[data-testid="user-message"],[data-turn="user"]';
  const assistantSelector =
    '[data-message-author-role="assistant"],[data-testid="assistant-message"],[data-turn="assistant"]';
  const turnSelector = userSelector + ',' + assistantSelector;
  const stopSelector =
    'button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],button[aria-label="回答を停止"],[data-is-streaming="true"]';
  const marker = /STUDY_PORTAL_(?:(?:PAPER|PRACTICE|TEXT|DIARY)_)?META/i;
  const visible = (node) =>
    node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  const generating = () => Array.from(document.querySelectorAll(stopSelector)).some(visible);
  const markerText = (node) => String(node.innerText || node.textContent || '');
  const jstDay = (value) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
      const date = new Date(value + 'T00:00:00Z');
      return Number.isFinite(+date) && date.toISOString().startsWith(value) ? value : null;
    }
    if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value ?? '')) return null;
    const date = new Date(value);
    if (!Number.isFinite(+date)) return null;
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', dateStyle: 'short' }).format(
      date,
    );
  };
  const conversationId = (path) =>
    path.match(/^\/(?:g\/[A-Za-z0-9_-]+\/)?c\/([A-Za-z0-9_-]+)\/?$/)?.[1];
  const fromTimestamp = (node) => jstDay(node?.querySelector('time[datetime]')?.dateTime);
  const codeFrom = (node, raw = markerText(node)) =>
    unique([
      ...extract(raw),
      ...Array.from(node.querySelectorAll('pre,code'))
        .filter(visible)
        .flatMap((code) => extract(code.textContent)),
    ]);
  const gateStopped = (raw) =>
    /^(?:[\s#*【>]*)(?:事前照合で停止|事前照合不合格)/m.test(raw.slice(0, 800));
  const gatePassed = (raw, meta) =>
    !gateStopped(raw) &&
    (!meta.scope ||
      /^\s*(?:[#*【>]*\s*)?学習解説・ここから回答(?:[】*]*\s*)?$/m.test(raw.slice(0, 800)));

  function readAnswers(period, latestOnly = false) {
    if (generating()) return { status: 'generating', answers: [] };
    const root = document.querySelector('main,[role="main"]');
    const turns = Array.from(root?.querySelectorAll(turnSelector) || []).filter(
      (node) => visible(node) && !node.parentElement?.closest(turnSelector),
    );
    if (
      !turns.length ||
      turns.some((node) =>
        node.querySelector(node.matches(userSelector) ? assistantSelector : userSelector),
      )
    )
      return { status: 'waiting', answers: [] };
    if (turns.at(-1).matches(userSelector)) return { status: 'generating', answers: [] };
    const answers = [];
    let gate = 0;
    let unknown = false;
    const selected = latestOnly
      ? turns.slice(-1)
      : turns.filter((node) => node.matches(assistantSelector));
    for (const node of selected) {
      const raw = markerText(node);
      if (!marker.test(raw) && !gateStopped(raw)) continue;
      if (period) {
        const wrapper = node.closest('[data-testid^="conversation-turn"],[data-turn]') || node;
        // A timestamp in the answer body can be quoted or model-generated.
        const times = Array.from(wrapper.querySelectorAll('time[datetime]')).filter(
          (time) => !node.contains(time),
        );
        const day = times.length === 1 ? jstDay(times[0].dateTime) : null;
        if (!day) {
          unknown = true;
          continue;
        }
        if (day < period.start || day > period.end) continue;
      }
      const codes = codeFrom(node, raw);
      if (gateStopped(raw) || !codes.length || (period && codes.length !== 1)) {
        gate++;
        continue;
      }
      for (const code of codes) {
        if (gatePassed(raw, code)) answers.push(code);
        else gate++;
      }
    }
    return { status: 'ready', answers: unique(answers), gate, unknown };
  }

  async function listConversations(period, limit) {
    const found = new Map();
    let outside = 0;
    const old = new Set();
    let observed = false;
    let quiet = 0;
    let previous = -1;
    for (let attempt = 0; attempt < 30; attempt++) {
      const sidebar = document.querySelector(
        '#history, #ds-sidebar, #stage-slideover-sidebar, nav[aria-label*="history" i]',
      );
      const links = Array.from(sidebar?.querySelectorAll('a[href]') || []);
      for (const link of links) {
        const url = new URL(link.href);
        const id = url.origin === location.origin && conversationId(url.pathname);
        if (!id || found.has(id) || old.has(id) || !visible(link)) continue;
        observed = true;
        const day = fromTimestamp(link);
        if (day && (day < period.start || day > period.end)) {
          outside++;
          old.add(id);
        } else {
          found.set(id, url.origin + url.pathname.replace(/\/$/, ''));
        }
      }
      if (found.size >= limit) break;
      if (observed && previous === found.size + old.size) quiet++;
      else quiet = 0;
      if (quiet >= 3) break;
      previous = found.size + old.size;
      const last = links
        .filter((link) => conversationId(new URL(link.href).pathname) && visible(link))
        .at(-1);
      last?.scrollIntoView({ block: 'end' });
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    return {
      urls: Array.from(found.values()).slice(0, limit),
      outside,
      observed,
      limited: found.size >= limit || (observed && quiet < 3),
    };
  }

  globalThis.nexusChat = { extract, unique, generating, readAnswers, listConversations };
})();
