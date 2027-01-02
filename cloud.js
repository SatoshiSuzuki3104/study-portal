/* Study Portal 2.0 — Supabase REST/Auth, optimistic concurrency, offline-first. */
(async () => {
  'use strict';
  const PREFIX = 'techStudyPortal.v2.',
    CFG = PREFIX + 'config',
    AUTH = PREFIX + 'session',
    GUEST = 'techStudyPortal.v1';
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const plain = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  function eq(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b))
      return a.length === b.length && a.every((v, i) => eq(v, b[i]));
    if (plain(a) && plain(b)) {
      const k = Object.keys(a);
      return (
        k.length === Object.keys(b).length && k.every((x) => Object.hasOwn(b, x) && eq(a[x], b[x]))
      );
    }
    return false;
  }
  function clean(x, depth = 0) {
    if (depth > 80) throw Error('データの階層が深すぎます');
    if (Array.isArray(x)) return x.map((v) => clean(v, depth + 1));
    if (plain(x)) {
      let o = {};
      for (const k of Object.keys(x)) {
        if (['__proto__', 'constructor', 'prototype'].includes(k))
          throw Error('不正なキーを含むデータです');
        o[k] = clean(x[k], depth + 1);
      }
      return o;
    }
    return x;
  }
  function defaults() {
    return {
      sel: { id: 'den', sub: 0, year: '2024', q: 1 },
      records: {},
      answers: {},
      answerViews: {},
      dailyActivity: {},
      paperStudy: { items: {}, fields: {}, events: {}, aliases: {}, reviews: {} },
      practiceStudy: { items: {}, events: {}, projects: {} },
      textStudy: { items: {}, requests: {} },
      diaryStudy: { items: {} },
      urls: {},
      prompts: {},
      chat: {},
      fav: [],
      recent: [],
      common: baseCommon,
      opts: { visual: true, practical: true, detail: true },
      actuaryCounts: {},
      theme: 'dark',
      v15: normalizeV15({}),
    };
  }
  function normalize(x) {
    x = clean(x);
    if (!plain(x)) throw Error('JSON形式が不正です');
    const d = defaults(),
      o = { ...d, ...x };
    for (const k of [
      'records',
      'answers',
      'answerViews',
      'dailyActivity',
      'urls',
      'prompts',
      'chat',
      'actuaryCounts',
    ])
      if (!plain(o[k])) throw Error(k + ' の形式が不正です');
    for (const k of ['fav', 'recent'])
      if (!Array.isArray(o[k])) throw Error(k + ' の形式が不正です');
    if (!plain(o.sel) || !data.some((a) => a.id === o.sel.id)) throw Error('選択資格が不正です');
    const a = data.find((a) => a.id === o.sel.id);
    if (!Number.isInteger(o.sel.sub) || !a.subjects[o.sel.sub]) o.sel.sub = 0;
    if (typeof o.common !== 'string') throw Error('共通プロンプトの形式が不正です');
    o.opts = { ...d.opts, ...(plain(o.opts) ? o.opts : {}) };
    if (o.birdSightings !== undefined) o.birdSightings = birdMap(o.birdSightings);
    o.v15 = normalizeV15(o.v15);
    o.paperStudy = normalizePaperStudy(o.paperStudy);
    o.practiceStudy = normalizePractice(o.practiceStudy);
    o.textStudy = {
      ...text417Map(o.textStudy),
      items: text417Map(o.textStudy?.items),
      requests: text417Map(o.textStudy?.requests),
    };
    o.diaryStudy = { ...text417Map(o.diaryStudy), items: text417Map(o.diaryStudy?.items) };
    return o;
  }
  function snapshot(x) {
    const o = normalize(x);
    delete o.sel;
    return o;
  }
  function full(x, sel) {
    return normalize({ ...x, sel: sel || defaults().sel });
  }
  function read(k, f = null) {
    if (k !== CFG && k !== AUTH) return window.portalDB.read(k, f);
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') ?? f;
    } catch (_) {
      return f;
    }
  }
  function write(k, v) {
    if (k === CFG || k === AUTH) localStorage.setItem(k, JSON.stringify(v));
    else return window.portalDB.put(k, v);
  }
  function remove(k) {
    localStorage.removeItem(k);
  }
  function validConfig(url, key) {
    let u;
    try {
      u = new URL(url);
    } catch (_) {
      throw Error('Supabase URLを確認してください');
    }
    if (
      u.protocol !== 'https:' ||
      !u.hostname.endsWith('.supabase.co') ||
      u.port ||
      u.username ||
      u.password ||
      u.pathname !== '/' ||
      u.search ||
      u.hash
    )
      throw Error('https://xxxxx.supabase.co のProject URLを入力してください');
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
      try {
        let p = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (p.role !== 'anon') throw Error();
      } catch (_) {
        throw Error(
          'Publishable key または anon key のみ使用できます。secret/service_roleは禁止です',
        );
      }
    }
    return { url: u.origin, key };
  }
  let config = read(CFG),
    session = read(AUTH),
    meta = null,
    accountKey = null,
    confirmedRemote = null,
    stamp = null,
    conflict = null,
    busy = false,
    transition = false,
    restoreInFlight = false,
    restoreSaving = false,
    restoreSyncPending = false,
    blocked = false,
    pausedStorage = false,
    timer = null,
    failures = 0,
    draft = new Set(),
    seq = 0,
    rendering = false;
  if (config) {
    try {
      config = validConfig(config.url, config.key);
    } catch (_) {
      config = null;
    }
  }
  if (!config || session?.project !== config.url || !session?.user?.id) session = null;
  const uuid = () =>
    crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  // An account without a confirmed revision has not completed its first cloud restore.
  function restorePending() {
    return !!session && meta?.revision == null;
  }
  function restoreBlocked(allowConflict = false) {
    const confirmingCloud =
      allowConflict &&
      conflict?.kind === 'sync' &&
      Number.isSafeInteger(conflict.rev) &&
      conflict.rev >= 0;
    return (
      busy ||
      transition ||
      blocked ||
      pausedStorage ||
      (restorePending() && !confirmingCloud) ||
      !window.portalDB.ready ||
      !!window.portalDB.fault ||
      (!allowConflict && !!conflict)
    );
  }
  function updateRestoreControls() {
    $('guestImport').disabled = !session || restoreInFlight || restoreBlocked();
    $('conflictApply').disabled = !conflict || restoreInFlight || restoreBlocked(true);
  }
  function label(s, d = '') {
    const pending = restorePending();
    if (s === '同期済み') window.portalRecommendSynced?.();
    else window.portalRecommendStatus?.(s);
    $('syncBadge').textContent = pending ? s + '・履歴未復元' : s;
    $('cloudPanel').dataset.syncCompact = String(
      !pending && ['同期待ち', '同期中', '同期済み'].includes(s),
    );
    const notice = ' ／ 履歴未復元：表示件数は未確定です。';
    $('syncDetail').textContent = pending ? d + notice : d;
    $('resetStudy').disabled =
      pending ||
      busy ||
      transition ||
      blocked ||
      pausedStorage ||
      !!conflict ||
      !window.portalDB.ready;
    $('syncTime').textContent = meta?.syncedAt
      ? '最終同期：' + new Date(meta.syncedAt).toLocaleString('ja-JP')
      : '最終同期：未実施';
    $('syncNow').disabled =
      !session || busy || transition || blocked || pausedStorage || !!conflict;
    updateRestoreControls();
    $('cloudLogin').disabled = !!session || busy || transition || pausedStorage;
    $('cloudConfig').disabled = !!session || busy || transition || pausedStorage;
    $('cloudLogout').disabled = busy || transition || pausedStorage;
    $('cloudLogout').hidden = !session;
    $('cloudIdentity').textContent = session
      ? '利用者：' + (session.user.email || session.user.id) + '（端末データはアカウント別に保存）'
      : 'ログインしていません。ローカルモードです。';
    window.dispatchEvent(new Event('nexus-discovery-context'));
  }
  function download(name, obj) {
    let u = URL.createObjectURL(
        new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  async function archive(reason, obj) {
    try {
      return await window.portalDB.archive({
        reason,
        date: new Date().toISOString(),
        project: config?.url || null,
        user: session?.user?.id || null,
        ...obj,
      });
    } catch (e) {
      label('退避保存エラー', '退避データを保存できません。JSONをダウンロードしてください。');
      return false;
    }
  }
  function account() {
    return PREFIX + 'account.' + encodeURIComponent(config.url) + '.' + session.user.id;
  }
  function store(x) {
    if (restoreSaving) {
      if (rendering) return;
      throw Error('復元の保存中です。完了後に再試行してください。');
    }
    if (blocked || pausedStorage || !window.portalDB.ready || window.portalDB.fault)
      throw Error('端末保存停止中。バックアップしてください');
    if (!session || !accountKey) {
      write(GUEST, x);
      if (!rendering) seq++;
      return;
    }
    const old = read(accountKey);
    if ((old?.stamp ?? null) !== stamp) {
      blocked = true;
      archive('別タブの同時編集', { local: clone(x), previous: old?.state });
      label('別タブと競合', 'バックアップ後、他タブを閉じて再読み込みしてください。');
      throw Error('同時編集');
    }
    const next = { ...meta, state: clone(x) };
    const same =
      old && eq(old.state, next.state) && eq(old.base, next.base) && old.revision === next.revision;
    if (same) {
      meta = { ...next, stamp };
      return;
    }
    next.stamp = uuid();
    write(accountKey, next);
    meta = next;
    stamp = next.stamp;
    if (!rendering) {
      seq++;
      schedule(15000);
    }
  }
  async function durable() {
    const scope = restoreScope();
    const checkTarget = () => {
      if (!eq(scope, restoreScope())) throw Error('保存対象が変更されました。再確認してください。');
    };
    await window.portalDB.flush();
    checkTarget();
    await window.portalDB.verify(scope.key);
    checkTarget();
  }
  window.portalStore = store;
  // Read-only Discovery context: no access/refresh tokens or account state exposed.
  window.portalDiscoveryContext = () => {
    const db = window.portalDB;
    if (!db?.ready || db.fault || transition || blocked || pausedStorage) return null;
    if (session && (!accountKey || accountKey !== account())) return null;
    const scope = accountKey || 'guest';
    let completed = null;
    if (!restorePending() && !db.stats().pending) {
      const record = accountKey
        ? db.read(accountKey, null)?.state
        : db.read('techStudyPortal.v1', null);
      const learning = record?.v15?.learning;
      completed = Object.values(plain(learning) ? learning : {}).filter(
        (item) => item?.completed === true && /^\d{4}-\d{2}-\d{2}$/.test(item.completedDate || ''),
      ).length;
    }
    return { scope, completed };
  };
  // EXP uses the existing account authority and committed account envelope.
  function expOwner() {
    const target = restoreScope();
    return target.user &&
      !transition &&
      !blocked &&
      !pausedStorage &&
      !restorePending() &&
      !conflict &&
      window.portalDB.ready &&
      !window.portalDB.fault &&
      sameRestoreScope(target)
      ? target.user
      : null;
  }
  function canSyncStudy(scope) {
    return scope && scope === accountKey && expOwner() && !restoreInFlight && !rendering;
  }
  // Only the server-confirmed replica participates in ordinary account merges.
  // Bind the write to the exact account row read by this synchronization round.
  let groveCache = null;
  window.portalGroveStore = (scope) => {
    if (!canSyncStudy(scope)) return null;
    const user = session.user.id;
    let row;
    function check(target) {
      if (
        target !== scope ||
        !canSyncStudy(scope) ||
        session.user.id !== user ||
        account() !== scope
      )
        throw Error('森の保存対象が変わりました');
    }
    async function send(target, path, options) {
      check(target);
      const access = await token();
      check(target);
      const result = await request(path, { ...options, token: access, redirect: 'error' });
      check(target);
      return result;
    }
    return {
      async read(target) {
        row = null;
        const path = '/rest/v1/study_portal_state?user_id=eq.' + encodeURIComponent(user);
        const cached = groveCache?.scope === scope ? groveCache.row : null;
        let rows;
        if (cached) {
          const versions = await send(target, path + '&select=revision,updated_at');
          if (
            Array.isArray(versions) &&
            versions.length === 1 &&
            versions[0]?.revision === cached.revision &&
            versions[0].updated_at === cached.updated_at
          )
            rows = [cached];
        }
        rows ??= await send(target, path + '&select=revision,payload,updated_at');
        if (
          !Array.isArray(rows) ||
          rows.length !== 1 ||
          !plain(rows[0]?.payload) ||
          !Number.isSafeInteger(rows[0].revision) ||
          rows[0].revision < 1
        )
          return undefined;
        row = rows[0];
        groveCache = typeof row.updated_at === 'string' && row.updated_at ? { scope, row } : null;
        if (!Object.hasOwn(row.payload, 'groveReplica')) return null;
        if (!plain(row.payload.groveReplica)) throw Error('森の保存形式が不正です');
        return clone(row.payload.groveReplica);
      },
      async cas(target, { expectedRevision, backup }) {
        const prior = row;
        row = null;
        if (
          !prior ||
          backup.scope !== scope ||
          (prior.payload.groveReplica?.revision ?? 0) !== expectedRevision
        )
          return { ok: false };
        const revision = expectedRevision + 1;
        const payload = { ...prior.payload, groveReplica: { revision, backup } };
        // Leave room for other study records in the shared 4 MiB row.
        if (new TextEncoder().encode(JSON.stringify(payload)).length > 3 * 1024 * 1024)
          throw Error('同期容量を確認してください');
        const result = await send(target, '/rest/v1/rpc/study_portal_commit', {
          method: 'POST',
          body: { p_expected: prior.revision, p_payload: payload },
        });
        groveCache = null;
        confirmedRemote = null;
        if (!result?.ok || result.revision !== prior.revision + 1) return { ok: false };
        schedule();
        return { ok: true, revision };
      },
    };
  };

  window.portalTimerHistory = (scope, sessions, onConflict) => {
    if (!canSyncStudy(scope)) return null;
    const current = state.timerHistory ?? {};
    if (!plain(current)) throw Error('学習履歴の形式を確認してください');
    const next = { ...current };
    let changed = false;
    // Each edit appends the entire previous interval. Counts alone cannot distinguish forks.
    function descendsFrom(record, base) {
      const chain = record.revisions || [];
      const prefix = base.revisions || [];
      if (record.mode !== base.mode || chain.length <= prefix.length) return false;
      function matches(offset) {
        const prior = chain[offset + prefix.length];
        return (
          ['start', 'end', 'subject', 'qualification', 'review'].every(
            (field) => prior[field] === base[field],
          ) && eq(chain.slice(offset, offset + prefix.length), prefix)
        );
      }
      // Each resolved candidate ends with a snapshot tagged with its own history length.
      // Relative lengths survive nesting when a third device reconnects.
      return (
        matches(0) ||
        chain.some(
          ({ branchLength }, index) =>
            Number.isSafeInteger(branchLength) &&
            branchLength >= prefix.length &&
            branchLength < index &&
            matches(index - branchLength),
        )
      );
    }
    for (const session of sessions) {
      const key = 'session:' + session.id;
      const old = current[key];
      if (old) {
        if (eq(old, session) || descendsFrom(old, session)) continue;
        if (!descendsFrom(session, old)) {
          if (!onConflict) throw Error('学習履歴の修正が競合しています');
          onConflict(session, clone(old));
          continue;
        }
      }
      next[key] = session;
      changed = true;
    }
    if (changed) {
      store({ ...state, timerHistory: next });
      state.timerHistory = next;
      if (!busy) label('同期待ち', '学習履歴を端末に保存しました。');
    }
    return Object.values(next);
  };
  // Publish only immutable exam results.
  // A null entry prevents an older device from re-importing a deleted result.
  window.portalExamHistory = (scope, rows, removed) => {
    if (!canSyncStudy(scope)) return null;
    const current = state.examHistory ?? {};
    if (!plain(current)) throw Error('受験履歴の保存形式を確認してください');
    const next = { ...current };
    for (const id of removed) next['exam:' + id] = null;
    for (const { id, qualification, year, passed } of rows) {
      if (
        typeof id !== 'string' ||
        !id ||
        id.length > 100 ||
        typeof qualification !== 'string' ||
        !Number.isInteger(year) ||
        typeof passed !== 'boolean'
      )
        throw Error('受験記録を確認してください');
      const key = 'exam:' + id;
      const entry = { id, qualification, year, passed };
      if (!Object.hasOwn(next, key)) next[key] = entry;
      else if (next[key] !== null && !eq(next[key], entry))
        throw Error('同じ受験記録IDの内容が異なります');
    }
    if (!eq(current, next)) {
      store({ ...state, examHistory: next });
      state.examHistory = next;
      if (!busy) label('同期待ち', '受験履歴を端末に保存しました。');
    }
    return clone(next);
  };
  function expReadableOwner() {
    return !restoreInFlight && !window.portalDB.stats().pending ? expOwner() : null;
  }
  function expState(scope) {
    return scope && expReadableOwner() === scope ? (read(accountKey)?.state ?? null) : null;
  }
  window.portalExpansionAccount = {
    owner: expOwner,
    readableOwner: expReadableOwner,
    read: expState,
  };
  window.portalExpansionCheckpoint = {
    read({ scope, id }) {
      const saved = expState(scope);
      if (!saved) return { status: 'unavailable' };
      return saved.practiceStudy?.expCheckpoints?.[id] ?? { status: 'empty' };
    },
    async commit({ record, expectedRevision, revision }) {
      const scope = record?.scope;
      if (!expState(scope) || !/^w:ojt-trouble-(01|03|04|11)$/.test(record.id))
        return { status: 'unavailable' };
      const current = state.practiceStudy?.expCheckpoints?.[record.id];
      if ((current?.revision ?? 0) !== expectedRevision || revision !== expectedRevision + 1)
        return { status: 'conflict' };
      const stored = { status: 'stored', revision, record: clone(record) };
      const next = normalize(state);
      next.practiceStudy.expCheckpoints[record.id] = stored;
      const result = await withRestoreOperation(async () => {
        await commitRestore(next, {}, (saved) => {
          state = saved;
        });
        return stored;
      });
      return expOwner() === scope && result ? result : { status: 'unavailable' };
    },
  };
  // Immutable bird sightings use the existing account payload and normal sync schedule.
  // Device-local guest sightings are never published automatically.
  // Counter edits join the existing account outbox and revision checks.
  window.portalCounterState = (scope, expected, next) => {
    if (!canSyncStudy(scope)) return null;
    const current = state.lifeCounters === undefined ? {} : state.lifeCounters;
    if (!plain(current)) throw Error('カウンターの保存形式を確認してください');
    if (next === undefined) return clone(current);
    if (!plain(next) || !eq(current, expected)) return null;
    store({ ...state, lifeCounters: next });
    state.lifeCounters = next;
    if (!busy) label('同期待ち', '人生の残り回数を端末に保存しました。');
    return true;
  };
  window.portalBirdHistory = (scope, rows) => {
    if (!scope || scope !== accountKey || !expOwner() || restoreInFlight || rendering || busy)
      return null;
    if (!Array.isArray(rows)) throw Error('野鳥観察記録の形式が不正です');
    const current = birdMap(state.birdSightings);
    const next = { ...current };
    for (const row of rows) {
      if (row?.scope !== scope) throw Error('観察記録の保存先が異なります');
      const key = 'bird:' + row?.id;
      const entry = birdEntry(key, row);
      if (next[key] && next[key].species !== entry.species)
        throw Error('同じ観察IDの野鳥が異なります');
      if (!next[key] || entry.foundAt < next[key].foundAt) next[key] = entry;
    }
    if (!eq(current, next)) {
      store({ ...state, birdSightings: next });
      state.birdSightings = next;
      if (!busy) label('同期待ち', '野鳥観察記録を端末に保存しました。');
    }
    return clone(Object.values(next));
  };
  // Seven consecutive HOME activations. Never trust cached user claims.
  const brand = document.querySelector('.sp41brand');
  const home = $('homePane');
  if (brand && home) {
    let taps = 0,
      last = 0,
      originRequest,
      originGeneration = 0,
      archiveDialog;
    brand.tabIndex = 0;
    brand.setAttribute('role', 'button');
    brand.setAttribute('aria-label', 'NEXUS');
    brand.style.touchAction = 'manipulation';
    brand.style.userSelect = 'none';
    function resetOrigin() {
      taps = 0;
      originGeneration++;
      originRequest?.abort();
      originRequest = undefined;
      brand.removeAttribute('aria-busy');
      archiveDialog?.close();
    }
    new MutationObserver(resetOrigin).observe(home, {
      attributes: true,
      attributeFilter: ['hidden'],
    });
    window.addEventListener('pagehide', resetOrigin);
    window.addEventListener('storage', (event) => {
      if (!event.key || event.key === AUTH || event.key === CFG) resetOrigin();
    });
    brand.addEventListener('keydown', (event) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) brand.click();
      }
    });
    brand.addEventListener('click', async () => {
      if (originRequest || archiveDialog?.open || home.hidden) return;
      const now = performance.now();
      taps = now - last > 1500 ? 1 : taps + 1;
      last = now;
      if (taps < 7) return;
      taps = 0;
      if (!session) return toast('「設定・ログイン」からログインしてください。');
      if (restorePending() || transition || blocked || pausedStorage)
        return toast('同期・復元・端末保存の状態を確認してください。');
      const pending = new AbortController();
      const timeout = setTimeout(() => pending.abort(), 20000);
      originRequest = pending;
      brand.setAttribute('aria-busy', 'true');
      const generation = originGeneration;
      const scope = restoreScope();
      const valid = () =>
        generation === originGeneration &&
        !home.hidden &&
        !transition &&
        !blocked &&
        !pausedStorage &&
        !restorePending() &&
        sameRestoreScope(scope);
      let loadingArchive = false;
      try {
        if (!valid()) return;
        // Pin the existing WORLD_SUPABASE_URL deployment before sending credentials.
        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(scope.project),
        );
        const project = Array.from(new Uint8Array(digest), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join('');
        if (!valid()) return;
        if (project !== '0335fc01dd0cca2cb3629f5206e77adf9e3b8199b42ddf2a46f80a74ea7f93a7')
          return toast('クラウドの接続先が一致しません。');
        const archive = await api('/functions/v1/nexus-origin', {
          signal: pending.signal,
          redirect: 'error',
        });
        if (!valid()) return;
        if (archive?.owner !== scope.user || !Array.isArray(archive.days))
          return toast('本人確認の応答を確認できませんでした。');
        loadingArchive = true;
        const { openOrigin } = await import('./frontend/origin/archive.mjs');
        if (!valid()) return;
        archiveDialog = openOrigin(
          archive.days,
          scope.key + '.origin',
          window.portalDiscoveryContext()?.completed,
          valid,
          archive,
        );
      } catch (error) {
        if (!valid()) return;
        if (loadingArchive) return toast('展示ファイルの読み込みに失敗しました。');
        const status = Number.isInteger(error?.status) ? '（HTTP ' + error.status + '）' : '';
        toast('本人確認に失敗しました' + status + '。');
      } finally {
        clearTimeout(timeout);
        if (originRequest === pending) {
          originRequest = undefined;
          brand.removeAttribute('aria-busy');
        }
      }
    });
  }
  function redraw(s) {
    window.dispatchEvent(new Event('nexus-exp-state-replacing'));
    state = normalize(s);
    answerEdit = null;
    answerFormKey = null;
    dictEditing = null;
    draft.clear();
    window.portalRemoteRender = true;
    rendering = true;
    try {
      render();
    } finally {
      rendering = false;
      window.portalRemoteRender = false;
    }
  }
  function setAccount() {
    accountKey = account();
    confirmedRemote = null;
    let prior = read(accountKey);
    stamp = prior?.stamp ?? null;
    meta = prior
      ? { ...prior }
      : {
          state: defaults(),
          base: snapshot(defaults()),
          revision: null,
          syncedAt: null,
          stamp: null,
        };
    blocked = false;
    pausedStorage = false;
    conflict = null;
    $('syncConflict').hidden = true;
    let initial = normalize(meta.state);
    if (initial.sel.id === 'gasC') initial.sel = { ...initial.sel, id: 'gasK' };
    redraw(initial);
    window.portalRecommendStart?.(true);
    const detail = prior ? '端末記録を読み込みました。' : 'クラウド履歴を確認します。';
    label('同期待ち', detail);
  }
  function dirty(navigationControl = null) {
    const active = document.activeElement;
    return (
      !!$('packet40')?.value.trim() ||
      !!$('conversation40')?.value.trim() ||
      !!$('paperDiscoveryEditor')?.open ||
      !!$('paperPacket')?.value.trim() ||
      !!$('paperUrl')?.value.trim() ||
      draft.size > 0 ||
      (active !== navigationControl &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(active?.tagName) &&
        active.closest('main') &&
        !active.matches('#homeReview input[type="checkbox"]') &&
        ![
          'filter',
          'answerSearch',
          'viewFilter',
          'dictSearch',
          'dictFilter',
          'simX',
          'simR',
          'simModel',
          'activityDate',
          'activityPeriod',
          'sp32ReviewFilter',
          'sp32KnowledgeSearch',
          'sp32KnowledgeSelect',
          'sp32CardFilter',
          'sp32HeatYear',
          'sp32PlanQual',
          'text417BookFilter',
          'text417Filter',
          'text417Search',
          'diary418Period',
          'diary418Metric',
          'diary418Source',
          'diary418Month',
          'diary418Search',
          'diary418Length',
        ].includes(active.id))
    );
  }
  window.portalHasDraft = (navigationControl) => dirty(navigationControl);
  window.sp414RegistrationBlock = () => {
    if (
      !window.portalDB.ready ||
      window.portalDB.fault ||
      blocked ||
      pausedStorage ||
      conflict ||
      transition ||
      busy
    )
      return '同期・保存の準備中、または競合があります。Portalの状態を確認してください。';
    if (session) {
      const a = read(AUTH);
      if (!a || a.user?.id !== session.user.id || a.project !== session.project)
        return 'ログイン状態が変わりました。Portalを確認してください。';
    } else if (read(AUTH)?.user?.id)
      return '別タブでログイン状態が変わりました。Portalを確認してください。';
    return '';
  };
  const drafts = new Set([
    'workMemo',
    'note',
    'prompt',
    'common',
    'subjectOriginal',
    'customUrl',
    'chatUrl',
    'answerTitle',
    'answerUrl',
    'answerKeepPrompt',
    'actCountInput',
    'checkedExplanation',
    'completedStudy',
    'topicInput',
    'understanding',
    'dictKind',
    'dictName',
    'dictReading',
    'dictQual',
    'dictSub',
    'dictYear',
    'dictQ',
    'dictGrade',
    'dictDefinition',
    'dictCompare',
    'dictPractice',
    'dictSource',
    'dictImage',
    'dictImageType',
    'sp32ExamDate',
    'sp32StartDate',
    'sp32Goal',
    'sp32GoalType',
    'sp32CardQ',
    'sp32CardA',
    'sp32CardHint',
    'paperPacket',
    'paperUrl',
  ]);
  window.sp40DraftConflicts = (source) => {
    const allowed =
      source === 'answerUrl'
        ? ['answerUrl', 'answerTitle', 'answerKeepPrompt']
        : source === 'paperPacket'
          ? ['paperPacket', 'paperUrl']
          : [];
    return [...draft].filter((x) => !allowed.includes(x));
  };
  const groups = {
    workMemoSave: ['workMemo'],
    paperImport: ['paperPacket', 'paperUrl'],
    sp32PlanSave: ['sp32ExamDate', 'sp32StartDate', 'sp32Goal', 'sp32GoalType'],
    sp32PlanReset: ['sp32ExamDate', 'sp32StartDate', 'sp32Goal', 'sp32GoalType'],
    sp32CardSave: ['sp32CardQ', 'sp32CardA', 'sp32CardHint'],
    saveNote: ['note'],
    saveChat: ['chatUrl'],
    saveAnswer: ['answerTitle', 'answerUrl', 'answerKeepPrompt'],
    cancelAnswerEdit: ['answerTitle', 'answerUrl', 'answerKeepPrompt'],
    saveLearning: ['checkedExplanation', 'completedStudy', 'topicInput', 'understanding'],
    correctAttempt: ['checkedExplanation', 'completedStudy', 'topicInput', 'understanding'],
    wrongAttempt: ['checkedExplanation', 'completedStudy', 'topicInput', 'understanding'],
    dictSave: [...drafts].filter((x) => x.startsWith('dict')),
    dictCancel: [...drafts].filter((x) => x.startsWith('dict')),
    copy: ['prompt'],
    chat: ['prompt'],
  };
  document.addEventListener('input', (e) => {
    if (drafts.has(e.target.id)) draft.add(e.target.id);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'sp32PlanQual') {
      for (const x of ['sp32ExamDate', 'sp32StartDate', 'sp32Goal', 'sp32GoalType'])
        draft.delete(x);
    } else if (e.target.id === 'note') queueMicrotask(() => draft.delete('note'));
    else if (drafts.has(e.target.id)) draft.add(e.target.id);
  });
  document.addEventListener('click', (e) => {
    const id = e.target.closest('button')?.id;
    if (groups[id])
      queueMicrotask(() => {
        for (const x of groups[id]) draft.delete(x);
        // Answer saves share the store debounce and the 20-second poll.
        if (!['correctAttempt', 'wrongAttempt', 'saveLearning'].includes(id)) schedule(300);
      });
  });
  // Original render replaces form content; clear only after an explicit original render or remote redraw.
  const origRender = render;
  render = function () {
    origRender();
    draft.clear();
    if (document.querySelector('aside')?.classList.contains('mobile-closed'))
      $('mobileNav').textContent = '資格一覧を表示（' + qual().n + '）';
  };
  async function request(
    path,
    { method = 'GET', body, token, auth = false, signal, redirect } = {},
  ) {
    const headers = { apikey: config.key, Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    else if (auth && config.key.split('.').length === 3)
      headers.Authorization = 'Bearer ' + config.key;
    let res;
    try {
      res = await fetch(config.url + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
        signal: signal ?? (AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined),
        redirect,
      });
    } catch (e) {
      throw Error('通信できません。ネットワークまたはSupabaseの状態を確認してください。');
    }
    let obj = null;
    try {
      obj = await res.json();
    } catch (_) {}
    if (!res.ok) {
      let e = Error(
        (obj?.msg || obj?.message || obj?.error_description || 'HTTP ' + res.status)
          .toString()
          .slice(0, 250),
      );
      e.status = res.status;
      if (path === '/functions/v1/nexus-ai-insight' && res.status === 429) e.code = obj?.error;
      throw e;
    }
    return obj;
  }
  // DISCOVERY uses the owner-only, free-tier Edge Function.
  const discoveryAiReleaseApproved = true;
  window.portalAskDiscovery = async (scope, payload, signal) => {
    if (!config)
      throw Object.assign(Error('Discovery configuration missing'), {
        status: 503,
        code: 'DISCOVERY_UNCONFIGURED',
      });
    if (!discoveryAiReleaseApproved) throw Object.assign(Error('AI unavailable'), { status: 503 });
    if (
      !session?.access ||
      session.project !== config.url ||
      session.expires <= Date.now() ||
      scope === 'guest' ||
      window.portalDiscoveryContext()?.scope !== scope
    )
      throw Object.assign(Error('AI login required'), { status: 401 });
    return request('/functions/v1/nexus-ai-insight', {
      method: 'POST',
      body: payload,
      token: session.access,
      signal,
      redirect: 'error',
    });
  };
  function saveSession(r) {
    if (!r?.access_token || !r?.refresh_token || !r?.user?.id) throw Error('認証応答が不正です');
    session = {
      project: config.url,
      user: { id: r.user.id, email: r.user.email },
      access: r.access_token,
      refresh: r.refresh_token,
      expires: Date.now() + Number(r.expires_in || 3600) * 1000,
    };
    write(AUTH, session);
  }
  async function token(force = false) {
    if (!session) throw Error('ログインしてください');
    if (!force && session.expires > Date.now() + 60000) return session.access;
    const newer = read(AUTH);
    if (
      newer?.project === session.project &&
      newer.user?.id === session.user.id &&
      newer.refresh !== session.refresh
    ) {
      session = newer;
      if (!force && session.expires > Date.now() + 60000) return session.access;
    }
    try {
      const r = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        auth: true,
        body: { refresh_token: session.refresh },
      });
      if (r.user.id !== session.user.id) throw Error('ユーザーIDが一致しません');
      saveSession(r);
      return session.access;
    } catch (e) {
      if (e.status === 400 || e.status === 401) {
        e.message =
          'ログイン期限が切れました。ログアウト後、同じアカウントで再ログインしてください。';
        e.authExpired = true;
      }
      throw e;
    }
  }
  async function api(path, opt = {}) {
    try {
      return await request(path, { ...opt, token: await token() });
    } catch (e) {
      if (e.status !== 401 || e.authExpired) throw e;
      return request(path, { ...opt, token: await token(true) });
    }
  }
  // Narrow, account-bound access for the separate phone steps RPCs.
  window.portalStepsCloud = async (scope, action, payload = {}) => {
    const target = restoreScope();
    const check = () => {
      if (
        !target.user ||
        scope !== target.key ||
        window.portalDiscoveryContext()?.scope !== scope ||
        !sameRestoreScope(target)
      )
        throw Error('歩数連携には同じアカウントでのログインが必要です。');
    };
    const paths = {
      pair: 'nexus_phone_steps_pair',
      revoke: 'nexus_phone_steps_revoke',
      read: 'nexus_phone_steps_read',
      test: 'nexus_phone_steps_receive',
    };
    if (!Object.hasOwn(paths, action)) throw Error('歩数連携の操作が無効です。');
    if (
      action === 'test' &&
      (payload.p_test !== true ||
        Object.keys(payload).some((key) => !['p_token', 'p_test'].includes(key)))
    )
      throw Error('接続テストでは歩数を送信できません。');
    check();
    const access = action === 'test' ? null : await token();
    check();
    const result = await request('/rest/v1/rpc/' + paths[action], {
      method: 'POST',
      body: payload,
      token: access,
      auth: action === 'test',
      redirect: 'error',
    });
    check();
    return action === 'pair'
      ? {
          url: config.url + '/rest/v1/rpc/nexus_phone_steps_receive',
          key: config.key,
        }
      : result;
  };
  // Three-way merge. Missing key = deletion. Arrays are atomic except recency list.
  function epoch(x) {
    return typeof x?.historyEpoch === 'string' && /^\d{16}-[A-Za-z0-9-]+$/.test(x.historyEpoch)
      ? x.historyEpoch
      : '';
  }
  function clearHistory(x, e) {
    const o = clone(x);
    for (const k of ['records', 'answers', 'answerViews', 'dailyActivity', 'chat', 'urls'])
      o[k] = {};
    o.recent = [];
    o.v15 = {
      ...o.v15,
      learning: {},
      dictionary: [],
      sp32: { plans: clone(o.v15?.sp32?.plans || {}) },
    };
    delete o.homeReviewProgress;
    o.historyEpoch = e;
    return o;
  }
  function birdEntry(key, row) {
    if (
      !plain(row) ||
      typeof row.id !== 'string' ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(row.id) ||
      key !== 'bird:' + row.id ||
      typeof row.species !== 'string' ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(row.species) ||
      !Number.isSafeInteger(row.foundAt) ||
      row.foundAt < 0 ||
      row.foundAt > 8640000000000000
    )
      throw Error('野鳥観察記録の形式が不正です');
    return { id: row.id, species: row.species, foundAt: row.foundAt };
  }
  function birdMap(value) {
    if (value === undefined) return {};
    if (!plain(value)) throw Error('野鳥観察記録の形式が不正です');
    return Object.fromEntries(
      Object.entries(value).map(([key, row]) => [key, birdEntry(key, row)]),
    );
  }
  function reviewNavigationWinner(base, local, remote) {
    if (local.homeReviewMode === remote.homeReviewMode) return undefined;
    const baseMode = base?.homeReviewMode ?? 'due';
    const localMode = local.homeReviewMode ?? 'due';
    const remoteMode = remote.homeReviewMode ?? 'due';
    if (![localMode, remoteMode].every((mode) => ['due', 'retry', 'all'].includes(mode)))
      return undefined;
    // A cursor only makes sense in the mode that created it.
    if (localMode !== remoteMode) {
      if (localMode === baseMode) return remote;
      if (remoteMode === baseMode) return local;
    }
    const updated = (state) =>
      Number.isFinite(state.homeReviewProgress?.updated) ? state.homeReviewProgress.updated : 0;
    return updated(local) > updated(remote) ? local : remote;
  }
  function reviewDeck(state) {
    const mode = ['all', 'retry'].includes(state.homeReviewMode) ? state.homeReviewMode : 'due';
    const filters = state.homeReviewFilters;
    const defaultLevels =
      typeof difficultyColors === 'undefined' ? [] : Object.keys(difficultyColors);
    const levels =
      Array.isArray(filters?.levels) &&
      filters.levels.every((level) => defaultLevels.includes(level))
        ? defaultLevels.filter((level) => filters.levels.includes(level))
        : defaultLevels;
    const excluded = Array.isArray(filters?.excluded)
      ? [...new Set(filters.excluded.filter((id) => typeof id === 'string'))].sort()
      : [];
    return [mode, levels, excluded];
  }
  function merge(b, l, r, path = [], items = [], choices = {}) {
    if (!path.length && plain(b) && plain(l) && plain(r)) {
      // A cached account snapshot must never roll back the dedicated CAS writer.
      l = { ...l };
      if (Object.hasOwn(r, 'groveReplica')) l.groveReplica = r.groveReplica;
      else delete l.groveReplica;
      const e = [epoch(b), epoch(l), epoch(r)].sort().at(-1);
      if (e) {
        if (epoch(b) !== e) b = clearHistory(b, e);
        if (epoch(l) !== e) l = clearHistory(l, e);
        if (epoch(r) !== e) r = clearHistory(r, e);
      }
      // Carry the append-only map through root fast paths, including old backups
      // that omit the optional field. All other fields retain their prior semantics.
      if ([b, l, r].some((value) => value.birdSightings !== undefined)) {
        const birdSightings = merge(
          b.birdSightings,
          l.birdSightings,
          r.birdSightings,
          ['birdSightings'],
          items,
          choices,
        );
        b = { ...b, birdSightings };
        l = { ...l, birdSightings };
        r = { ...r, birdSightings };
      }
    }
    // Append-only sightings converge by immutable ID, not by adding counters.
    if (path.length === 1 && path[0] === 'birdSightings') {
      const maps = [b, l, r].map(birdMap);
      const out = {};
      for (const key of new Set(maps.flatMap(Object.keys))) {
        const entries = maps.map((map) => map[key]).filter(Boolean);
        if (entries.every((entry) => entry.species === entries[0].species)) {
          out[key] = entries.reduce((first, row) => (row.foundAt < first.foundAt ? row : first));
        } else {
          // Conflicting species under the same ID indicate corrupted or incompatible records.
          // Preserve the existing explicit conflict-selection flow.
          const local = maps[1][key] || maps[0][key];
          const remote = maps[2][key] || maps[0][key];
          const itemPath = [...path, key];
          const id = JSON.stringify(itemPath);
          if (!Object.hasOwn(choices, id))
            items.push({
              id,
              path: itemPath,
              base: clone(maps[0][key]),
              local: clone(local),
              remote: clone(remote),
            });
          out[key] = clone((choices[id] === 'remote' ? remote : local) || entries[0]);
        }
      }
      return out;
    }
    if (eq(l, r)) return clone(l);
    if (eq(l, b)) return clone(r);
    if (eq(r, b)) return clone(l);
    // Concurrent first sync of an old copy and a deletion: deletion wins.
    if (path.length === 2 && path[0] === 'examHistory' && (l === null || r === null)) return null;
    // Each device increments its own cumulative counter. Adding replicas counts shared views twice.
    if (
      path.length === 6 &&
      path[0] === 'v15' &&
      path[1] === 'sp32' &&
      path[2] === 'cards' &&
      path[4] === 'viewCounts' &&
      [l, r].every((count) => Number.isSafeInteger(count) && count >= 0)
    ) {
      return Math.max(l, r);
    }
    // Keep shuffle seed and cursor together. Navigation must not block learning sync.
    if (path.length === 1 && path[0] === 'homeReviewProgress' && plain(l) && plain(r)) {
      return clone(l.updated > r.updated ? l : r);
    }
    if (
      path.length === 2 &&
      path[0] === 'homeReviewFilters' &&
      (path[1] === 'levels' || path[1] === 'excluded')
    ) {
      const levels = path[1] === 'levels';
      const defaultLevels =
        levels && typeof difficultyColors !== 'undefined' ? Object.keys(difficultyColors) : [];
      const baseline = b === undefined ? defaultLevels : b;
      const valid = (value) =>
        Array.isArray(value) &&
        value.every((key) => typeof key === 'string' && (!levels || defaultLevels.includes(key)));
      if ([baseline, l, r].every(valid)) {
        // A preference edit changes membership, not the whole selection array.
        const previous = new Set(baseline);
        const local = new Set(l);
        const remote = new Set(r);
        const keys = levels ? defaultLevels : [...new Set([...baseline, ...l, ...r])].sort();
        return keys.filter((key) =>
          local.has(key) === previous.has(key) ? remote.has(key) : local.has(key),
        );
      }
    }
    if (path.length === 1 && path[0] === 'recent' && Array.isArray(l) && Array.isArray(r)) {
      let m = new Map();
      for (const x of [...l, ...r]) if (x?.k && !m.has(x.k)) m.set(x.k, x);
      return clone([...m.values()].slice(0, 15));
    }
    const atomicRecord =
      (path[0] === 'lifeCounters' &&
        ((path.length === 4 && path[2] === 'weeks') ||
          (path.length === 3 && path[2] === 'settings'))) ||
      (path.length === 2 && path[0] === 'timerHistory') ||
      (path.length === 3 &&
        ((path[0] === 'practiceStudy' && path[1] === 'expCheckpoints') ||
          (path[0] === 'paperStudy' && path[1] === 'discoveryNotes')));
    // A field-level merge could hide the chosen edit behind the other device's deletion.
    const diaryDeletion =
      path.length === 3 &&
      path[0] === 'diaryStudy' &&
      path[1] === 'items' &&
      Boolean(l?.deleted) !== Boolean(r?.deleted);
    if (!atomicRecord && !diaryDeletion && plain(l) && plain(r) && (plain(b) || b === undefined)) {
      let out = {};
      const root = !path.length;
      const navigation = root && reviewNavigationWinner(b, l, r);
      for (const k of new Set([...Object.keys(b || {}), ...Object.keys(l), ...Object.keys(r)])) {
        if (root && k === 'homeReviewProgress') continue;
        const v =
          navigation && k === 'homeReviewMode'
            ? clone(navigation[k])
            : merge(b?.[k], l[k], r[k], [...path, k], items, choices);
        if (v !== undefined) out[k] = v;
      }
      if (root) {
        const deck = reviewDeck(out);
        const localMatches = eq(reviewDeck(l), deck);
        const remoteMatches = eq(reviewDeck(r), deck);
        // A combined filter selection may create a deck neither device has seen.
        const progress =
          localMatches && remoteMatches
            ? merge(
                b?.homeReviewProgress,
                l.homeReviewProgress,
                r.homeReviewProgress,
                ['homeReviewProgress'],
                items,
                choices,
              )
            : clone(
                localMatches
                  ? l.homeReviewProgress
                  : remoteMatches
                    ? r.homeReviewProgress
                    : undefined,
              );
        if (progress !== undefined) out.homeReviewProgress = progress;
      }
      return out;
    }
    let id = JSON.stringify(path);
    if (Object.hasOwn(choices, id)) return clone(choices[id] === 'remote' ? r : l);
    items.push({ id, path, base: clone(b), local: clone(l), remote: clone(r) });
    return clone(l);
  }
  function showConflict(c) {
    conflict = c;
    archive('競合検知時', { conflict: clone(c) });
    let root = $('conflictList');
    root.replaceChildren();
    for (const item of c.items) {
      let box = el('div', '', 'conflict-row'),
        title = el('strong', item.path.join(' › ')),
        pair = el('div', '', 'pair');
      for (const [n, v] of [
        ['この端末', item.local],
        [c.kind === 'import' ? '移行データ' : 'クラウド', item.remote],
      ]) {
        let d = el('div', '');
        d.append(
          el('div', n, 'muted'),
          el('pre', v === undefined ? '（削除／存在しない）' : JSON.stringify(v, null, 2)),
        );
        pair.append(d);
      }
      let s = document.createElement('select');
      s.dataset.conflict = item.id;
      s.append(
        new Option('選択してください', ''),
        new Option('この端末を採用', 'local'),
        new Option((c.kind === 'import' ? '移行データ' : 'クラウド') + 'を採用', 'remote'),
      );
      box.append(title, pair, s);
      root.append(box);
    }
    $('syncConflict').hidden = false;
    label(
      '競合・確認待ち',
      c.items.length + '項目。双方を保存しています。選択完了までクラウドへの書き込みを停止します。',
    );
  }
  function clearConflict() {
    conflict = null;
    $('syncConflict').hidden = true;
    $('conflictList').replaceChildren();
  }
  function schedule(delay = 1500) {
    if (restoreInFlight) {
      restoreSyncPending = true;
      return;
    }
    clearTimeout(timer);
    if (!session || blocked || pausedStorage || conflict || !window.portalDB.ready) return;
    timer = setTimeout(() => sync(), delay);
  }
  function persistMeta(next, s) {
    const previous = meta,
      was = rendering;
    meta = { ...meta, ...next };
    rendering = true;
    try {
      store(s);
    } catch (e) {
      meta = previous;
      throw e;
    } finally {
      rendering = was;
    }
  }
  function adopt(next, remote, revision, syncedAt) {
    const s = full(next, state.sel);
    persistMeta({ base: clone(remote), revision, syncedAt }, s);
    if (!eq(snapshot(state), next)) redraw(s);
    else state = s;
    // Retire the unscoped preference only once a cloud copy is confirmed.
    if (remote.homeReviewFilters && typeof legacyFilterKey === 'string') {
      try {
        localStorage.removeItem(legacyFilterKey);
      } catch {
        // Storage may be blocked.
      }
    }
  }
  // Project only additions onto the exact remote payload. Older records may carry
  // fields that the current Portal normalizes away when displaying them.
  function appendExtensionChanges(before, after, remote, additions) {
    if (eq(before, after)) return remote;
    if (before === undefined && remote === undefined) return after;
    if (!plain(before) || !plain(after) || (remote !== undefined && !plain(remote)))
      throw Error('既存データに変更が必要なため登録を停止しました。');
    const next = { ...remote };
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (eq(before[key], after[key])) continue;
      if (before[key] === undefined && remote?.[key] === undefined) {
        additions[key] = after[key];
        next[key] = after[key];
        continue;
      }
      const nested = {};
      next[key] = appendExtensionChanges(before[key], after[key], remote?.[key], nested);
      additions[key] = nested;
    }
    return next;
  }
  let extensionScope;
  let extensionContext;
  let extensionRemote;
  window.sp140Context = () => {
    const scope = restoreScope();
    if (!eq(scope, extensionScope)) {
      extensionScope = scope;
      extensionContext = crypto.randomUUID();
      extensionRemote = null;
    }
    return extensionContext;
  };
  // Recheck the source on the exact revision used by study_portal_append.
  // A stale preview must never recreate a deleted link or replace another device's work.
  function planPastExams(draft, packets) {
    const study = (draft.v15.sp32 ??= {});
    const meta = (study.meta ??= {});
    if (!plain(study) || !plain(meta)) throw Error('過去問の保存先を確認してください。');
    const outcomes = [];
    for (const packet of packets) {
      const { key, url, exam } = JSON.parse(packet);
      const links = draft.answers?.[key];
      const old = meta[key];
      if (
        typeof key !== 'string' ||
        key.split('|').length !== 4 ||
        !url ||
        chatAnswerUrl(url) !== url ||
        !Array.isArray(links) ||
        !links.some((link) => chatAnswerUrl(link?.url) === url) ||
        (old !== undefined && (!plain(old) || Object.hasOwn(old, 'exam')))
      )
        throw Error('登録状況が変化しました。同期して再調査してください。');
      if (!Array.isArray(exam) || !exam.length || exam.length > 30)
        throw Error('大問ごとに1〜30件を選択してください。');
      const seen = new Set();
      const entries = exam.map(({ q, a }) => {
        if (
          typeof q !== 'string' ||
          !q.trim() ||
          q.length > 160 ||
          typeof a !== 'string' ||
          a.length > 240 ||
          seen.has(q.trim())
        )
          throw Error('問題文の重複または文字数を確認してください。');
        seen.add(q.trim());
        return { q: q.trim(), a: a.trim(), url };
      });
      meta[key] = { ...old, exam: entries };
      outcomes.push({ kind: 'checked', added: 1, skipped: 0 });
    }
    return { outcomes, firstTarget: true };
  }
  window.sp140Register = (packets, batch, context) =>
    registerExtension(packets, batch, context, sp140Plan);
  window.registerPastExams = (packets, context) =>
    registerExtension(packets, false, context, planPastExams);
  async function registerExtension(packets, batch, context, plan) {
    const currentContext = window.sp140Context();
    if ((batch || plan === planPastExams) && context !== currentContext)
      throw Error('登録先のPortalまたはアカウントが変わりました。新しい同期を開始してください。');
    const unavailable = () =>
      window.sp414RegistrationBlock() ||
      (restoreInFlight || dirty() || busy40
        ? 'Portalの準備または入力の保存を確認してください。'
        : '');
    const block = unavailable();
    if (block) throw Error(block);
    if (
      !Array.isArray(packets) ||
      !packets.length ||
      packets.length > 500 ||
      packets.some((x) => typeof x !== 'string' || x.length > 250000)
    )
      throw Error('登録データの件数または長さが上限を超えています。');
    if (!session && batch) throw Error('一括同期にはPortalのクラウドログインが必要です。');
    if (session && (restorePending() || !navigator.onLine))
      throw Error('クラウド履歴の復元とネット接続を確認してください。');
    const scope = restoreScope();
    const sequence = seq;
    const isCurrent = () => sameRestoreScope(scope) && sequence === seq && !dirty();
    const requireCurrent = () => {
      if (!isCurrent())
        throw Error('Portalの入力またはアカウントが変わりました。再試行してください。');
    };
    const restoreTimer = () => {
      if (session && sequence !== seq) schedule();
    };
    busy = true;
    clearTimeout(timer);
    let verifiedCloud = false;
    try {
      await durable();
      requireCurrent();
      const local = snapshot(state);
      let staged;
      let report;
      if (!session) {
        staged = clone(state);
        report = plan(staged, packets, false);
        appendExtensionChanges(local, snapshot(staged), local, {});
        if (report.firstTarget) {
          persistMeta({}, staged);
          await durable();
          requireCurrent();
          redraw(staged);
        }
      } else {
        if (!eq(local, meta.base)) {
          schedule();
          throw Error('Portalで未同期の変更を保存してから再試行してください。');
        }
        const path = '/rest/v1/study_portal_state?user_id=eq.' + encodeURIComponent(scope.user);
        let row;
        if (extensionRemote) {
          const versions = await api(path + '&select=revision,updated_at');
          if (
            Number(versions?.[0]?.revision) === Number(extensionRemote.revision) &&
            versions[0].updated_at === extensionRemote.updated_at
          )
            row = extensionRemote;
        }
        if (!row) {
          const rows = await api(path + '&select=revision,payload,updated_at');
          if (!Array.isArray(rows) || rows.length !== 1 || !plain(rows[0].payload))
            throw Error('クラウドの登録済みデータを確認できません。');
          [row] = rows;
        }
        if (typeof row.updated_at !== 'string' || !row.updated_at)
          throw Error('クラウドの保存日時を確認できません。');
        const revision = Number(row.revision);
        if (!Number.isSafeInteger(revision) || revision < 1)
          throw Error('クラウドの保存版を確認できません。');
        requireCurrent();
        staged = full(row.payload, state.sel);
        const before = snapshot(staged);
        report = plan(staged, packets, batch);
        let payload = row.payload;
        let confirmed = row;
        if (report.firstTarget) {
          const additions = {};
          payload = appendExtensionChanges(before, snapshot(staged), payload, additions);
          extensionRemote = null;
          const write = await api('/rest/v1/rpc/study_portal_append', {
            method: 'POST',
            body: { p_expected: revision, p_updated_at: row.updated_at, p_additions: additions },
          });
          if (!write?.ok || Number(write.revision) !== revision + 1 || !write.updated_at)
            throw Error('クラウドへの保存を確認できません。登録済みを照合して再試行してください。');
          const versions = await api(path + '&select=revision,updated_at');
          confirmed = versions?.[0];
          if (
            Number(confirmed?.revision) !== Number(write.revision) ||
            confirmed?.updated_at !== write.updated_at
          )
            throw Error(
              '保存後のクラウド版を確認できません。登録済みを照合して再試行してください。',
            );
        }
        requireCurrent();
        // Adopt the same verified version as the next normal sync base.
        adopt(
          snapshot(staged),
          snapshot(full(payload)),
          Number(confirmed.revision),
          new Date().toISOString(),
        );
        await durable();
        requireCurrent();
        confirmedRemote = {
          base: meta.base,
          revision: meta.revision,
          updatedAt: confirmed.updated_at,
        };
        extensionRemote = { ...confirmed, payload };
        verifiedCloud = true;
      }
      let navigated = false;
      if (plan !== planPastExams && !batch && report.firstTarget) {
        // Use the same rendering mode as cloud adoption so opening the saved
        // target does not change the user's recent-study list or enqueue a write.
        window.portalRemoteRender = true;
        rendering = true;
        try {
          sp40Move(report.firstTarget);
          navigated = true;
        } catch (_) {
          // Verified save still counts. Leave the source tab open if navigation failed.
        } finally {
          rendering = false;
          window.portalRemoteRender = false;
        }
      }
      return { ok: true, outcomes: report.outcomes, closeEligible: navigated, cloud: !!session };
    } finally {
      busy = false;
      if (verifiedCloud) label('同期済み', '拡張機能の登録結果をクラウドと端末で確認しました。');
      restoreTimer();
    }
  }
  async function sync(manual = false) {
    if (restoreInFlight) {
      restoreSyncPending = true;
      return;
    }
    if (!session || busy || transition || blocked || pausedStorage || conflict) return;
    if (!navigator.onLine) {
      label('オフライン・端末保存', '未送信の変更は再接続時に同期します。');
      return;
    }
    if (dirty()) {
      label(
        '入力中・同期待機',
        '編集中の内容を守るため、保存して入力欄から離れるまで同期を保留します。',
      );
      schedule(5000);
      return;
    }
    clearTimeout(timer);
    busy = true;
    label('同期中', 'クラウドの変更と端末の変更を確認しています。');
    try {
      await durable();
      const statePath =
        '/rest/v1/study_portal_state?user_id=eq.' + encodeURIComponent(session.user.id);
      for (let retry = 0; retry < 4; retry++) {
        let row, remote;
        const confirmed = confirmedRemote;
        if (
          !manual &&
          retry === 0 &&
          confirmed &&
          confirmed.base === meta.base &&
          confirmed.revision === meta.revision
        ) {
          // Reuse only an in-session base confirmed with both server version fields.
          const versions = await api(statePath + '&select=revision,updated_at');
          if (!Array.isArray(versions)) throw Error('DB応答が不正です');
          const version = versions[0];
          if (
            Number(version?.revision) === confirmed.revision &&
            version?.updated_at === confirmed.updatedAt
          ) {
            row = version;
            remote = meta.base;
          }
        }
        if (!row) {
          const rows = await api(statePath + '&select=revision,payload,updated_at');
          if (!Array.isArray(rows)) throw Error('DB応答が不正です');
          row = rows[0];
          if (row && !plain(row.payload)) throw Error('クラウドデータ形式が不正です');
          if (meta.revision !== null && !row)
            throw Error('クラウド記録が見つかりません。削除や設定変更を確認してください。');
          remote = row ? snapshot(full(row.payload)) : snapshot(defaults());
        }
        const rev = row ? Number(row.revision) : 0;
        const local = snapshot(state),
          base = meta.base ?? snapshot(defaults()),
          items = [];
        let merged = merge(base, local, remote, [], items);
        if (items.length) {
          showConflict({ kind: 'sync', items, base, local, remote, rev, updated: row?.updated_at });
          return;
        }
        // Only seed a legacy device preference after checking the account for an existing one.
        if (!merged.homeReviewFilters && !base.homeReviewFilters) {
          const legacy = window.legacyHomeReviewFilters?.();
          if (legacy) merged.homeReviewFilters = legacy;
        }
        if (row && eq(merged, remote)) {
          if (dirty()) {
            schedule(3000);
            return;
          }
          adopt(merged, remote, rev, new Date().toISOString());
          await durable();
          confirmedRemote =
            Number.isSafeInteger(rev) &&
            rev > 0 &&
            typeof row.updated_at === 'string' &&
            row.updated_at
              ? { base: meta.base, revision: rev, updatedAt: row.updated_at }
              : null;
          failures = 0;
          label('同期済み', '端末とクラウドの内容を確認しました。');
          return;
        }
        if (dirty()) {
          schedule(3000);
          return;
        }
        await durable();
        const sent = clone(merged);
        const result = await api('/rest/v1/rpc/study_portal_commit', {
          method: 'POST',
          body: { p_expected: rev, p_payload: sent },
        });
        confirmedRemote = null;
        if (!result?.ok) {
          if (result?.conflict) {
            continue;
          }
          throw Error('保存応答が不正です');
        }
        const nowLocal = snapshot(state),
          laterItems = [],
          final = merge(local, nowLocal, sent, [], laterItems);
        if (laterItems.length) {
          showConflict({
            kind: 'sync',
            items: laterItems,
            base: local,
            local: nowLocal,
            remote: sent,
            rev: Number(result.revision),
            updated: result.updated_at,
          });
          return;
        }
        if (dirty()) {
          // retain current unsaved forms; update base only if current state equals the saved state, otherwise retry after editing.
          if (eq(final, nowLocal))
            persistMeta(
              {
                base: clone(sent),
                revision: Number(result.revision),
                syncedAt: new Date().toISOString(),
              },
              state,
            );
          await durable();
          schedule(3000);
          label('保存済み・入力中', '入力を保存すると再確認します。');
          return;
        }
        adopt(final, sent, Number(result.revision), new Date().toISOString());
        await durable();
        failures = 0;
        label(eq(final, sent) ? '同期済み' : '未送信の変更あり', 'クラウド保存を確認しました。');
        if (!eq(final, sent)) schedule(300);
        return;
      }
      throw Error('他端末で更新が続いています。少し後に再試行します。');
    } catch (e) {
      if (window.portalDB.fault || pausedStorage || blocked) return;
      failures++;
      label('同期エラー', String(e.message || e) + ' ／端末記録は保持します。');
      if (!e.authExpired) schedule(Math.min(120000, 5000 * 2 ** Math.min(failures, 5)));
    } finally {
      busy = false;
      $('syncNow').disabled = !session || blocked || pausedStorage || !!conflict;
      updateRestoreControls();
      $('cloudLogout').disabled = false;
      $('resetStudy').disabled =
        restorePending() || blocked || pausedStorage || !!conflict || !window.portalDB.ready;
    }
  }
  function restoreScope() {
    return { key: accountKey || GUEST, user: session?.user?.id, project: config?.url };
  }
  function sameRestoreScope(scope) {
    const current = restoreScope();
    if (!eq(scope, current)) return false;
    if (!scope.user) return scope.key === GUEST;
    const auth = read(AUTH);
    return (
      accountKey === account() &&
      auth?.user?.id === scope.user &&
      auth.project === scope.project &&
      read(CFG)?.url === scope.project
    );
  }
  function restoreUnchanged(checkpoint) {
    return (
      sameRestoreScope(checkpoint.scope) &&
      checkpoint.seq === seq &&
      checkpoint.stamp === stamp &&
      checkpoint.revision === meta?.revision &&
      checkpoint.conflict === conflict &&
      eq(checkpoint.state, state) &&
      !restoreBlocked(!!checkpoint.conflict) &&
      !dirty()
    );
  }
  async function prepareRestore(reason, detail) {
    const checkpoint = {
      scope: restoreScope(),
      seq,
      stamp,
      revision: meta?.revision,
      conflict,
      state: clone(state),
    };
    await durable();
    if (!restoreUnchanged(checkpoint))
      throw Error('状態が変化しました。復元内容を再確認してください。');
    if (!(await archive(reason, { local: checkpoint.state, ...detail })))
      throw Error('現在の記録を退避できません。復元を停止しました。');
    if (!restoreUnchanged(checkpoint))
      throw Error('状態が変化しました。復元内容を再確認してください。');
  }
  async function withRestoreOperation(run, allowConflict = false) {
    if (restoreInFlight || restoreBlocked(allowConflict))
      return toast(
        restorePending()
          ? 'クラウド履歴の復元完了後に移行してください。'
          : '同期・保存の完了と競合の状態を確認してから再試行してください。',
      );
    if (dirty()) return toast('学習入力を保存してから復元してください。');
    restoreInFlight = true;
    updateRestoreControls();
    try {
      return await run();
    } catch (e) {
      toast('復元を完了できません：' + e.message);
    } finally {
      restoreInFlight = false;
      updateRestoreControls();
      if (restoreSyncPending) {
        restoreSyncPending = false;
        schedule(100);
      }
    }
  }
  function readBackup(o) {
    if (!plain(o)) throw Error('学習記録JSONの形式が不正です。');
    if (o.format === 'study-portal-device-v1') {
      if (
        o.completeness !== 'complete' ||
        !Array.isArray(o.reasons) ||
        o.reasons.length ||
        Object.hasOwn(o, 'legacyAtExportStart')
      )
        throw Error('完全性を確認できない端末バックアップです。保全用として保存してください。');
      if (!Array.isArray(o.entries) || !Array.isArray(o.legacyStillLocal))
        throw Error('端末バックアップの記録一覧が不正です。');
      const rows = [...o.entries, ...o.legacyStillLocal];
      if (
        rows.some(
          (entry) =>
            !plain(entry) || typeof entry.key !== 'string' || typeof entry.raw !== 'string',
        )
      )
        throw Error('端末バックアップの記録形式が不正です。');
      const key = accountKey || GUEST;
      const values = new Set(rows.filter((entry) => entry.key === key).map((entry) => entry.raw));
      if (!values.size) throw Error('現在のアカウントまたはゲストに対応する記録がありません。');
      if (values.size !== 1) throw Error('保存元に異なる記録があり、安全に選択できません。');
      const record = JSON.parse(values.values().next().value);
      o = accountKey ? record?.state : record;
    }
    if (
      !plain(o) ||
      Object.hasOwn(o, 'format') ||
      Object.hasOwn(o, 'completeness') ||
      !Object.hasOwn(o, 'sel') ||
      !plain(o.sel) ||
      !Object.hasOwn(o, 'records') ||
      !plain(o.records) ||
      Object.values(o.records).some((record) => !plain(record)) ||
      !Object.hasOwn(o, 'prompts') ||
      !plain(o.prompts) ||
      (Object.hasOwn(o, 'historyEpoch') && o.historyEpoch !== '' && !epoch(o))
    )
      throw Error('学習記録JSONの形式が不正です。');
    const incoming = normalize(o);
    const { cards, cardReviews, reviews } = incoming.v15?.sp32 || {};
    if (
      (cards !== undefined &&
        (!plain(cards) ||
          Object.values(cards).some(
            (card) =>
              !plain(card) ||
              ![card.key, card.q, card.a].every(
                (value) => typeof value === 'string' && value.trim(),
              ),
          ))) ||
      [cardReviews, reviews].some(
        (entries) =>
          entries !== undefined &&
          (!plain(entries) ||
            Object.values(entries).some(
              (review) =>
                !plain(review) ||
                typeof review.correct !== 'boolean' ||
                ![review.key, review.date, review.time].every(
                  (value) => typeof value === 'string' && value.trim(),
                ),
            )),
      )
    )
      throw Error('暗記カード・復習記録・自力解答の形式が不正です。');
    const hasContent = (value) =>
      plain(value) || Array.isArray(value)
        ? Object.values(value).some(hasContent)
        : value != null && value !== '';
    if (
      ![
        incoming.records,
        incoming.birdSightings,
        incoming.answers,
        incoming.answerViews,
        incoming.dailyActivity,
        incoming.prompts,
        incoming.chat,
        incoming.urls,
        incoming.fav,
        incoming.actuaryCounts,
        incoming.paperStudy,
        incoming.practiceStudy,
        incoming.textStudy,
        incoming.diaryStudy,
        incoming.v15?.learning,
        incoming.v15?.dictionary,
        incoming.v15?.sp32?.plans,
        cards,
        cardReviews,
        reviews,
      ].some(hasContent)
    )
      throw Error('復元できる学習記録がありません。');
    if (epoch(incoming) !== epoch(state)) throw Error('初期化世代が異なるため復元できません。');
    return incoming;
  }
  async function commitRestore(next, synced, publish = redraw) {
    const scope = restoreScope();
    const saved = normalize(next);
    const nextMeta = session ? { ...meta, ...synced, state: saved, stamp: uuid() } : null;
    const controls = [
      ...document.querySelectorAll('main, header, aside, #cloudPanel, #global40'),
    ].filter((node) => !node.inert);
    restoreSaving = true;
    for (const node of controls) node.inert = true;
    try {
      // The existing IndexedDB compare-and-set must commit before the restored view is published.
      await window.portalDB.put(scope.key, nextMeta || saved, { afterCommit: true });
      if (!sameRestoreScope(scope))
        throw Error('保存対象が変化しました。再読み込みして確認してください。');
      if (nextMeta) {
        meta = nextMeta;
        stamp = nextMeta.stamp;
      }
      publish(saved);
      clearConflict();
      if (session) schedule(100);
      else label('ローカルモード', '復元した記録を端末に保存しました。');
    } finally {
      restoreSaving = false;
      for (const node of controls) node.inert = false;
    }
  }
  // Legacy single-state files carry no account identity. Always confirm the destination.
  async function importDataCore(o, confirmTarget = true) {
    const incoming = readBackup(o);
    const destination = session
      ? 'ログイン中のアカウント（' + (session.user.email || session.user.id) + '）'
      : 'この端末のゲスト記録';
    if (
      confirmTarget &&
      !confirm(destination + 'に学習記録を統合しますか？ 現在の記録を退避します。')
    )
      return;
    const l = snapshot(state),
      r = snapshot(incoming),
      b = snapshot(defaults()),
      items = [];
    const merged = merge(b, l, r, [], items);
    await prepareRestore('復元前', { incoming: clone(incoming) });
    if (items.length) {
      showConflict({ kind: 'import', items, base: b, local: l, remote: r });
      return;
    }
    await commitRestore(full(merged, state.sel));
    toast('記録を統合しました');
  }
  const importData = (o) => withRestoreOperation(() => importDataCore(o));
  window.portalImport = importData;
  $('conflictExport').onclick = () => {
    if (conflict) download('study-portal-conflict.json', conflict);
  };
  $('conflictApply').onclick = () =>
    withRestoreOperation(async () => {
      const c = conflict;
      if (!c) return;
      if (!eq(snapshot(state), c.local)) {
        clearConflict();
        label('変更を再確認', '選択中にデータが変更されたため、競合を再計算します。');
        if (c.kind === 'import') await importDataCore(full(c.remote), false);
        else schedule(100);
        return;
      }
      const choices = {};
      for (const s of $('conflictList').querySelectorAll('select')) {
        if (!s.value) return toast('すべての競合項目を選択してください');
        choices[s.dataset.conflict] = s.value;
      }
      await prepareRestore('競合解消前', { conflict: clone(c), choices });
      const merged = c.pending || merge(c.base, c.local, c.remote, [], [], choices);
      await commitRestore(
        full(merged, state.sel),
        c.kind === 'sync'
          ? { base: clone(c.remote), revision: c.rev, syncedAt: new Date().toISOString() }
          : undefined,
      );
    }, true);
  $('cloudToggle').onclick = () => ($('cloudSettings').open = !$('cloudSettings').open);
  $('cloudSettings').addEventListener('toggle', () => {
    $('cloudToggle').setAttribute('aria-expanded', String($('cloudSettings').open));
  });
  $('cloudConfig').onclick = () => {
    if (session || restoreInFlight) return;
    try {
      config = validConfig($('cloudUrl').value.trim(), $('cloudKey').value.trim());
      write(CFG, config);
      label('接続設定済み', 'メールアドレスとパスワードでログインしてください。');
    } catch (e) {
      toast(e.message);
    }
  };
  $('cloudLogin').onclick = async () => {
    if (busy || transition || session || pausedStorage || restoreInFlight) return;
    if (!config) {
      toast('接続設定を先に保存してください');
      return;
    }
    if (!navigator.onLine) {
      toast('初回ログインには通信が必要です');
      return;
    }
    if (
      dirty() &&
      !confirm('未保存の入力があります。保存してからログインする場合はキャンセルしてください。')
    )
      return;
    transition = true;
    label('認証中', 'Supabaseに接続しています。');
    let pass = $('cloudPassword').value;
    $('cloudPassword').value = '';
    try {
      await durable();
      const r = await request('/auth/v1/token?grant_type=password', {
        method: 'POST',
        auth: true,
        body: { email: $('cloudEmail').value.trim(), password: pass },
      });
      saveSession(r);
      window.paperResetInputs?.();
      window.sp40AccountReset?.();
      setAccount();
      await durable();
      $('cloudSettings').open = false;
      label('ログイン済み', 'このアカウントのデータを同期します。');
    } catch (e) {
      if (session && !window.portalDB.fault) {
        remove(AUTH);
        session = null;
        accountKey = null;
        meta = null;
      }
      label('ログインエラー', e.message);
    } finally {
      pass = '';
      transition = false;
      if (session) {
        label('同期待ち', 'アカウントのクラウド記録を確認します。');
        schedule(0);
      } else label('未接続', $('syncDetail').textContent);
    }
  };
  $('cloudLogout').onclick = async () => {
    if (!session || busy || transition || pausedStorage || restoreInFlight) return;
    if (
      dirty() &&
      !confirm('未保存の入力があります。ログアウトすると画面入力は破棄されます。続けますか？')
    )
      return;
    if (
      !confirm(
        'この端末からログアウトしますか？ 同期待ちの記録はこのアカウント用の端末保存に残ります。',
      )
    )
      return;
    transition = true;
    clearTimeout(timer);
    try {
      await durable();
    } catch (e) {
      transition = false;
      updateRestoreControls();
      schedule(0);
      toast('端末保存を確認できません。先にバックアップしてください。');
      return;
    }
    try {
      if (navigator.onLine) {
        try {
          await request('/auth/v1/logout?scope=local', { method: 'POST', token: session.access });
        } catch (_) {}
      }
    } finally {
      remove(AUTH);
      session = null;
      meta = null;
      accountKey = null;
      stamp = null;
      blocked = false;
      pausedStorage = false;
      clearConflict();
      transition = false;
      window.paperResetInputs?.();
      window.sp40AccountReset?.();
      redraw(normalize(read('techStudyPortal.v1', defaults())));
      window.portalRecommendStart?.(false);
      label('ローカルモード', 'ログアウトしました。アカウント記録は分離して端末に保存しています。');
    }
  };
  $('guestImport').onclick = () => {
    if (!session) return;
    const guest = read(GUEST);
    if (!guest) return toast('端末の旧版記録がありません。JSONバックアップをご利用ください。');
    return importData(guest);
  };
  $('cloudRecovery').onclick = async () => {
    try {
      const all = await window.portalDB.recovery();
      const list = all
        .filter(
          (x) =>
            x.data?.user === (session?.user?.id || null) &&
            x.data?.project === (config?.url || null),
        )
        .map((x) => x.data);
      download('study-portal-recovery.json', {
        current: clone(state),
        backups: list,
        conflict: clone(conflict),
      });
    } catch (e) {
      toast('退避の出力に失敗：' + e.message);
    }
  };
  async function renderRecoveryList() {
    const root = $('recoveryRows');
    root.textContent = '読み込み中…';
    try {
      const rows = (await window.portalDB.recovery())
        .filter(
          (x) =>
            x.data?.user === (session?.user?.id || null) &&
            x.data?.project === (config?.url || null),
        )
        .sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)));
      root.replaceChildren();
      root.append(el('p', rows.length + '件（旧版退避を含みます。自動整理は新規退避のみ）'));
      for (const x of rows) {
        const d = el('div', '', 'row');
        d.append(
          el(
            'span',
            (x.key.startsWith(PREFIX + 'legacy.') ? '旧版 ｜ ' : '新規 ｜ ') +
              (x.data.date ? new Date(x.data.date).toLocaleString('ja-JP') : '日時不明') +
              ' ｜ ' +
              (x.data.reason || '保全記録') +
              ' ｜ ' +
              ((JSON.stringify(x.data).length * 2) / 1024).toFixed(1) +
              ' KiB',
          ),
        );
        const b = el('button', '個別JSON出力', 'small');
        b.onclick = () => download('study-portal-recovery-item.json', x.data);
        d.append(b);
        root.append(d);
      }
    } catch (e) {
      root.textContent = '一覧取得エラー：' + e.message;
    }
  }
  $('recoveryRefresh').onclick = renderRecoveryList;
  $('recoveryManager').addEventListener('toggle', () => {
    if ($('recoveryManager').open) renderRecoveryList();
  });
  $('deviceExport').onclick = async () => {
    try {
      const all = await window.portalDB.exportAll();
      const complete = all.completeness === 'complete';
      download(complete ? 'study-portal-device-backup.json' : 'study-portal-device-PARTIAL.json', {
        ...all,
        current: clone(state),
        conflict: clone(conflict),
      });
      if (!complete) toast('部分バックアップ：全データの保存は未確認です。');
    } catch (e) {
      toast('端末バックアップ出力失敗：' + e.message);
    }
  };
  function storageStatus() {
    let n;
    try {
      n = window.portalDB.stats();
    } catch (e) {
      $('cloudPanel').dataset.storageQuiet = 'false';
      $('storageStatus').textContent = '保存領域を取得できません';
      return;
    }
    $('cloudPanel').dataset.storageQuiet = String(n.ready && !n.fault && !n.remaining);
    const mb = (x) => (x / 1048576).toFixed(3) + ' MiB';
    $('storageStatus').textContent =
      (n.fault
        ? '保存停止：バックアップしてください'
        : !n.ready
          ? '保存領域準備中'
          : n.pending
            ? 'IndexedDBへ保存中（' + n.pending + '件）'
            : 'IndexedDB保存待ちなし') +
      ' ｜ IndexedDB概算 ' +
      mb(n.bytes) +
      ' ｜ localStorage概算 ' +
      mb(n.localBytes) +
      ' ｜ 新規退避 ' +
      n.active +
      '件・旧退避等 ' +
      n.legacy +
      '件' +
      (n.migrated
        ? ' ｜ 今回移行 ' + n.migrated + '件（旧領域から除去 ' + n.removed + '件）'
        : '') +
      (n.remaining && n.ready
        ? ' ｜ 旧領域に ' + n.remaining + '件残存：旧版を閉じて保全用JSONを出力してください'
        : '');
    $('storageStatus').style.color = n.fault ? 'var(--danger)' : '';
  }
  window.portalDB.onStatus(storageStatus);
  window.portalDB.onError((e) => {
    pausedStorage = true;
    clearTimeout(timer);
    storageOK = false;
    label(
      '端末保存停止',
      'IndexedDBへの保存に失敗しました（別タブとの競合・容量など）。画面を閉じずバックアップを保存してください。',
    );
    if (window.portalDB.ready)
      archive('端末保存失敗', { local: clone(state), error: String(e.message || e) });
  });
  $('persistStorage').onclick = async () => {
    try {
      const ok = await navigator.storage?.persist?.();
      toast(
        ok
          ? '端末保存の永続化が許可されました'
          : 'ブラウザから永続化は許可されませんでした。JSONバックアップも利用してください。',
      );
    } catch (_) {
      toast('このブラウザでは要求できません');
    }
  };
  $('resetStudy').onclick = async () => {
    if (restorePending()) return toast('クラウド履歴の復元完了後に初期化してください');
    if (restoreInFlight || restoreBlocked())
      return toast('同期完了・競合解消後に初期化してください');
    if (session && !navigator.onLine)
      return toast('クラウドの履歴も消すにはオンラインで実行してください');
    const scope = session
      ? 'ログイン中のアカウント（クラウド同期対象）'
      : 'この端末のローカル／ゲスト記録';
    if (
      prompt(
        scope +
          'の資格学習の解説URL、分類、閲覧・正誤・日別履歴、暗記カード、学習メモ、個別問題URLを全て初期化します。論文探究の記録・設定・試験計画・退避JSONは保持します。実行する場合は「全削除」と入力してください。',
      ) !== '全削除'
    )
      return;
    transition = true;
    clearTimeout(timer);
    $('resetStudy').disabled = true;
    let changed = false;
    try {
      await durable();
      let remoteEpoch = '';
      if (session) {
        const rows = await api(
          '/rest/v1/study_portal_state?select=revision,payload&user_id=eq.' +
            encodeURIComponent(session.user.id),
        );
        if (
          !Array.isArray(rows) ||
          (rows[0] && !plain(rows[0].payload)) ||
          (meta.revision !== null && !rows[0])
        )
          throw Error('クラウド記録を確認できません');
        remoteEpoch = epoch(rows[0]?.payload);
      }
      const n =
        Math.max(
          Date.now(),
          Number(epoch(state).slice(0, 16)) || 0,
          Number(remoteEpoch.slice(0, 16)) || 0,
          Number(epoch(meta?.base).slice(0, 16)) || 0,
        ) + 1;
      const e = String(n).padStart(16, '0') + '-' + uuid();
      const clean = clearHistory(state, e);
      draft.clear();
      redraw(clean);
      changed = true;
      await durable();
      window.portalRecommendStart?.(!!session);
      label(
        session ? '初期化済み・同期待ち' : '初期化済み',
        session
          ? 'クラウドにも初期化を反映します。同期済みまで画面を閉じないでください。'
          : '端末の学習履歴を初期化しました。',
      );
      toast('学習履歴を初期化しました' + (session ? '。同期を確認してください。' : ''));
    } catch (e) {
      toast('初期化の確認に失敗：' + e.message);
      if (changed)
        label('初期化の保存未確認', '画面を閉じずバックアップと保存状況を確認してください。');
    } finally {
      transition = false;
      $('resetStudy').disabled = restorePending() || blocked || pausedStorage;
      if (changed && session) schedule(0);
    }
  };
  $('syncNow').onclick = () => {
    if (dirty()) {
      toast('未保存の入力を保存してから同期してください');
      return;
    }
    sync(true);
  };
  window.addEventListener('online', () => schedule(100));
  window.addEventListener('offline', () => {
    if (session) label('オフライン・端末保存', '再接続時に同期します。');
  });
  window.addEventListener('focus', () => schedule(300));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule(100);
  });
  window.addEventListener('storage', (e) => {
    if (blocked || pausedStorage) return;
    if (session && e.key === AUTH) {
      let a = read(AUTH);
      if (!a || a.user?.id !== session.user.id || a.project !== session.project) {
        clearTimeout(timer);
        blocked = true;
        archive('別タブでログイン変更', { local: clone(state) });
        label(
          '別タブで認証変更',
          'このタブは同期を停止しました。バックアップ後に再読み込みしてください。',
        );
        return;
      }
    }
    if (session && e.key === accountKey && e.newValue) {
      const other = read(accountKey);
      if (other?.stamp !== stamp) {
        clearTimeout(timer);
        blocked = true;
        archive('別タブ検知', { local: clone(state), other: other?.state });
        label(
          '別タブと競合',
          '他タブを閉じ、必要ならこのタブのバックアップを保存して再読み込みしてください。',
        );
      }
    }
  });
  setInterval(() => {
    if (!document.hidden && !busy) schedule(0);
  }, 20000);
  const side = document.querySelector('aside');
  function navOpen(open) {
    side.classList.toggle('mobile-closed', !open);
    $('mobileNav').setAttribute('aria-expanded', String(open));
    $('mobileNav').textContent = open ? '資格一覧を閉じる' : '資格一覧を表示（' + qual().n + '）';
  }
  navOpen(false);
  $('mobileNav').onclick = () => navOpen(side.classList.contains('mobile-closed'));
  $('nav').addEventListener('click', (e) => {
    if (e.target.closest('button') && matchMedia('(max-width:900px)').matches) navOpen(false);
  });
  if (config) {
    $('cloudUrl').value = config.url;
    $('cloudKey').value = config.key;
  }
  try {
    await window.portalDB.init();
    if (session) {
      setAccount();
      await durable();
      schedule(0);
    } else {
      redraw(normalize(read('techStudyPortal.v1', defaults())));
      await durable();
      window.portalRecommendStart?.(false);
      label('ローカルモード', 'IndexedDBに端末保存します。ログインするとクラウド同期できます。');
    }
  } catch (e) {
    pausedStorage = true;
    try {
      if (session) {
        accountKey = account();
        meta = read(accountKey);
        if (meta?.state) redraw(normalize(meta.state));
      } else redraw(normalize(read('techStudyPortal.v1', defaults())));
    } catch (_) {}
    label(
      '端末保存・移行エラー',
      '既存データを保護するため保存と同期を停止しました。バックアップを保存してください。 ' +
        String(e.message || e),
    );
    $('storageStatus').textContent = 'IndexedDB初期化・移行失敗：' + String(e.message || e);
  } finally {
    updateRestoreControls();
    $('resetStudy').disabled =
      restorePending() || blocked || pausedStorage || !window.portalDB.ready;
    document.getElementById('storageStartup').hidden = true;
    document.querySelector('main').inert = false;
    document.querySelector('aside').inert = false;
    document.querySelector('header').inert = false;
    document.querySelector('#cloudPanel').inert = false;
    $('global40').inert = false;
  }
  if ('serviceWorker' in navigator && window.isSecureContext) {
    const registerPortalWorker = () =>
      navigator.serviceWorker
        .register('./sw.js')
        .catch(() =>
          toast('オフライン用のアプリ登録に失敗しました。HTTPS公開を確認してください。'),
        );
    if (document.readyState === 'complete') registerPortalWorker();
    else window.addEventListener('load', registerPortalWorker, { once: true });
  }
})();
