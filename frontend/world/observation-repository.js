/* Public observations repository. Owns Supabase requests and local cache. */
function createObservationRepository() {
  let dbPromise;
  const publicRunCodes = new Set([
    'TIMEOUT',
    'NETWORK_ERROR',
    'INVALID_DATA',
    'COLLECTION_ERROR',
    'PARTIAL_COVERAGE',
  ]);
  function sanitizeRunErrors(rows) {
    if (!Array.isArray(rows)) return rows;
    let changed = false;
    const sanitized = rows.map((row) => {
      const error = row?.error;
      if (
        error == null ||
        publicRunCodes.has(error) ||
        (typeof error === 'string' && error.length === 8 && /^HTTP_[1-5][0-9]{2}$/.test(error))
      )
        return row;
      changed = true;
      return {
        ...row,
        error: row.status === 'partial' ? 'PARTIAL_COVERAGE' : 'COLLECTION_ERROR',
      };
    });
    return changed ? sanitized : rows;
  }
  function sanitizeCachedDay(item) {
    const runs = sanitizeRunErrors(item?.runs);
    return runs === item?.runs ? item : { ...item, runs };
  }
  function cfg() {
    try {
      let c = JSON.parse(localStorage.getItem('techStudyPortal.v2.config') || 'null');
      if (!c || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(c.url) || typeof c.key !== 'string')
        return null;
      if (!/^sb_publishable_[\w-]+$/.test(c.key)) {
        let part = c.key.split('.')[1];
        if (!part || JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))).role !== 'anon')
          return null;
      }
      return { root: c.url.replace(/\/$/, ''), key: c.key };
    } catch (_) {
      return null;
    }
  }
  // Limit public read concurrency; shared in-flight requests never retain credentials after completion.
  const MAX_ACTIVE = 4;
  let active = 0;
  const waiting = [];
  const pending = new Map();
  function drain() {
    while (active < MAX_ACTIVE && waiting.length) {
      const task = waiting.shift();
      active++;
      task
        .run()
        .then(task.resolve, task.reject)
        .finally(() => {
          active--;
          drain();
        });
    }
  }
  function scheduled(run) {
    return new Promise((resolve, reject) => {
      waiting.push({ run, resolve, reject });
      drain();
    });
  }
  async function readOnce(table, params, c, signal) {
    if (!c) throw Error('既存Supabaseの接続設定が必要です');
    let h = { apikey: c.key, Accept: 'application/json' };
    if (c.key.split('.').length === 3) h.Authorization = 'Bearer ' + c.key;
    if (signal?.aborted) throw signal.reason;
    const ctl = new AbortController();
    const abort = () => ctl.abort();
    const timer = setTimeout(abort, 12000);
    try {
      signal?.addEventListener('abort', abort, { once: true });
      let r = await fetch(c.root + '/rest/v1/' + table + '?' + new URLSearchParams(params), {
        headers: h,
        signal: ctl.signal,
        cache: 'no-store',
      });
      if (!r.ok) {
        const error = Error('世界観測DB未導入または接続失敗（HTTP ' + r.status + '）');
        error.status = r.status;
        error.retryAfter = r.headers?.get('Retry-After');
        throw error;
      }
      let j = await r.json();
      if (ctl.signal.aborted) throw ctl.signal.reason;
      if (!Array.isArray(j)) throw Error('応答形式不正');
      return table === 'world500_runs' ? sanitizeRunErrors(j) : j;
    } finally {
      signal?.removeEventListener('abort', abort);
      clearTimeout(timer);
    }
  }
  function retryDelay(error) {
    if (error.retryAfter === undefined || ![429, 502, 503, 504].includes(error.status)) return null;
    if (error.retryAfter == null || error.retryAfter === '') return 400;
    const raw = String(error.retryAfter).trim();
    const delay = /^\d+$/.test(raw) ? Number(raw) * 1000 : Date.parse(raw) - Date.now();
    // Respect longer provider backoffs by surfacing the error, not retrying early.
    if (!Number.isFinite(delay) || delay > 2000) return null;
    return Math.max(400, delay);
  }
  async function readWithRetry(table, params, c) {
    try {
      return await scheduled(() => readOnce(table, params, c));
    } catch (error) {
      const delay = retryDelay(error);
      if (delay === null) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return scheduled(() => readOnce(table, params, c));
    }
  }
  async function req(table, params, c, signal) {
    if (signal) return readOnce(table, params, c, signal);
    return sharedRead(table, params, c, readWithRetry);
  }
  // Pages keep their single-attempt policy, separate from retryable reads.
  async function sharedRead(table, params, c, read) {
    if (!c) throw Error('既存Supabaseの接続設定が必要です');
    const query = new URLSearchParams(params);
    query.sort();
    const key = JSON.stringify([read === readOnce, c.root, c.key, table, query.toString()]);
    let request = pending.get(key);
    if (!request) {
      request = read(table, query, c);
      pending.set(key, request);
      const clear = () => {
        if (pending.get(key) === request) pending.delete(key);
      };
      request.then(clear, clear);
    }
    return JSON.parse(JSON.stringify(await request));
  }
  async function allRows(table, params, c, max = 30000, { share = true } = {}) {
    if (!Number.isSafeInteger(max) || max < 1) throw Error('表示上限の設定不正');
    const page = (limit, offset) => {
      const query = { ...params, limit, offset };
      return share ? sharedRead(table, query, c, readOnce) : readOnce(table, query, c);
    };
    const out = [];
    while (out.length < max) {
      const limit = Math.min(500, max - out.length);
      const rows = await page(limit, out.length);
      if (rows.length > limit) throw Error('ページ応答件数不正');
      out.push(...rows);
      if (rows.length < limit) return out;
    }
    // Distinguish exactly max rows from truncation (including multiples of 500).
    const extra = await page(1, max);
    if (extra.length) throw Error('表示上限を超えました。期間を短くしてください。');
    return out;
  }
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const r = indexedDB.open('study-portal-world500-cache', 3);
        let blocked = false;
        r.onupgradeneeded = (event) => {
          const store = r.result.objectStoreNames.contains('days')
            ? r.transaction.objectStore('days')
            : r.result.createObjectStore('days', { keyPath: 'key' });
          if (!store.indexNames.contains('cachedAt')) store.createIndex('cachedAt', 'cachedAt');
          if (event.oldVersion > 0) {
            const pending = store.openCursor();
            pending.onsuccess = () => {
              const cursor = pending.result;
              if (!cursor) return;
              const item = cursor.value;
              const sanitized = sanitizeCachedDay(item);
              if (sanitized !== item) cursor.update(sanitized);
              cursor.continue();
            };
          }
        };
        r.onblocked = () => {
          blocked = true;
          reject(Error('Observation cache upgrade blocked'));
        };
        r.onsuccess = () => {
          const connection = r.result;
          if (blocked) {
            connection.close();
            return;
          }
          connection.onversionchange = () => {
            connection.close();
            dbPromise = undefined;
          };
          resolve(connection);
        };
        r.onerror = () => reject(r.error);
      }).catch((error) => {
        dbPromise = undefined;
        throw error;
      });
    }
    return dbPromise;
  }
  async function cacheGet(key) {
    try {
      let d = await db();
      return await new Promise((resolve, reject) => {
        let r = d.transaction('days').objectStore('days').get(key);
        r.onsuccess = () => resolve(sanitizeCachedDay(r.result));
        r.onerror = () => reject(r.error);
      });
    } catch (_) {
      return null;
    }
  }
  async function cachePut(item) {
    try {
      let d = await db();
      await new Promise((resolve, reject) => {
        let t = d.transaction('days', 'readwrite'),
          s = t.objectStore('days');
        s.put(sanitizeCachedDay(item));
        // Indexed keys only: never deserialize every cached observation to prune.
        const r = s.index('cachedAt').openKeyCursor(null, 'prev');
        let skipped = false;
        r.onsuccess = () => {
          const cursor = r.result;
          if (!cursor) return;
          if (!skipped) {
            skipped = true;
            cursor.advance(30);
            return;
          }
          s.delete(cursor.primaryKey);
          cursor.continue();
        };
        t.oncomplete = resolve;
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    } catch (_) {
      /* public cache only; personal data unaffected */
    }
  }
  return { cfg, req, allRows, cacheGet, cachePut };
}

/* Share automatic observation loads without changing their observation timestamps. */
function createObservationLoadGate(now = Date.now) {
  const ttl = 5 * 60 * 1000;
  let active = null;
  function run(key, task, force = false) {
    if (active?.key === key) {
      if (active.pending) return active.promise;
      if (!force && active.success && now() - active.started < ttl) return active.promise;
    }
    const entry = { key, started: now(), pending: true, success: false, promise: null };
    active = entry;
    entry.promise = Promise.resolve()
      .then(() => (active === entry ? task() : false))
      .then((success) => {
        entry.success = success === true;
        return success;
      })
      .finally(() => {
        entry.pending = false;
      });
    return entry.promise;
  }
  return { run };
}

/* Short-lived, bounded historical snapshots. Never persist credentials or extend timestamps. */
function createHistoricalOverviewCache(now = Date.now) {
  const entries = new Map();
  const ttl = 120000;
  const retention = 30 * 60 * 1000;
  let scope = null;
  let epoch = 0;
  let rows = 0;
  function clear() {
    entries.clear();
    rows = 0;
    epoch++;
  }
  function useConnection(c) {
    const next = JSON.stringify([c?.root, c?.key]);
    if (next !== scope) {
      clear();
      scope = next;
    }
  }
  function remove(key) {
    const entry = entries.get(key);
    if (!entry) return;
    rows -= entry.value.rows.length;
    entries.delete(key);
  }
  async function read(date, c, preferred, task, historical) {
    useConnection(c);
    if (!c || !historical) return task();
    const key = JSON.stringify([date, [...preferred].sort(([a], [b]) => a.localeCompare(b))]);
    const started = now();
    for (const [k, entry] of entries) {
      if (started < entry.started || started - entry.started >= retention) remove(k);
    }
    const existing = entries.get(key);
    if (existing && started - existing.started < ttl) {
      entries.delete(key);
      entries.set(key, existing);
      return { ...existing.value, reused: true };
    }
    const generation = epoch;
    const value = await task(existing?.value);
    if (generation !== epoch || now() - started >= ttl || value.rows.length > 8000) return value;
    const current = entries.get(key);
    if (current && current.started > started) return value;
    remove(key);
    entries.set(key, { started, value });
    rows += value.rows.length;
    while (entries.size > 8 || rows > 8000) remove(entries.keys().next().value);
    return value;
  }
  return { read, clear, useConnection };
}

/* Compare complete revision manifests; never treat a failed scan as an empty result. */
async function fetchHistoricalDelta(previous, readIndex, readChanged, full) {
  function index(rows) {
    const result = new Map();
    for (const row of rows) {
      if (
        typeof row.record_id !== 'string' ||
        !row.record_id ||
        !Number.isInteger(row.revision) ||
        row.revision < 1 ||
        typeof row.fetched_at !== 'string' ||
        !row.fetched_at ||
        result.has(row.record_id)
      )
        throw Error('Invalid observation revision manifest');
      result.set(row.record_id, row);
    }
    return result;
  }
  function same(a, b) {
    return a && b && a.revision === b.revision && a.fetched_at === b.fetched_at;
  }
  try {
    const old = index(previous);
    const manifest = index(await readIndex());
    const changed = [...manifest.keys()].filter((id) => !same(old.get(id), manifest.get(id)));
    if (changed.length > manifest.size / 2) throw Error('Full refresh more appropriate');
    const updates = index(changed.length ? await readChanged(changed) : []);
    if (
      updates.size !== changed.length ||
      changed.some((id) => !same(updates.get(id), manifest.get(id)))
    )
      throw Error('Changed observations do not match manifest');
    const confirmed = index(await readIndex());
    if (
      confirmed.size !== manifest.size ||
      [...manifest].some(([id, row]) => !same(row, confirmed.get(id)))
    )
      throw Error('Observation manifest changed during refresh');
    return [...manifest.keys()].map((id) => updates.get(id) || old.get(id));
  } catch (_) {
    // A complete ordinary read is the existing recovery path; its errors propagate.
    return full();
  }
}

/* A generation owns one optional request. Reset never accepts an old completion. */
function createObservationDemand() {
  let active = null;
  function reset() {
    active = null;
  }
  function run(key, task) {
    if (active?.key === key) return active.promise;
    const entry = { key, promise: null };
    active = entry;
    entry.promise = Promise.resolve()
      .then(() => (active === entry ? task(() => active === entry) : false))
      .then((ok) => {
        if (active !== entry) return false;
        if (ok !== true) active = null;
        return ok === true;
      })
      .catch(() => {
        if (active === entry) active = null;
        return false;
      });
    return entry.promise;
  }
  return { run, reset };
}

/* Completed historical graph queries can satisfy a narrower encyclopedia history query. */
function createSharedObservationHistory(now = Date.now) {
  let scope = null;
  let epoch = 0;
  let entries = [];
  function clear() {
    epoch++;
    entries = [];
  }
  function use(c) {
    const key = JSON.stringify([c?.root, c?.key]);
    if (key !== scope) {
      clear();
      scope = key;
    }
    return epoch;
  }
  function prune() {
    const time = now();
    entries = entries.filter((e) => time >= e.at && time - e.at < 60000);
  }
  function remember(ticket, q, rows) {
    if (ticket !== epoch || !rows.length || rows.length >= 5000) return;
    const ids = new Set();
    for (const r of rows) {
      if (
        !r ||
        typeof r.record_id !== 'string' ||
        !r.record_id ||
        ids.has(r.record_id) ||
        !q.metrics.includes(r.metric_id) ||
        !q.locations.includes(r.location_id) ||
        (q.kind !== 'AUTO' && r.data_type !== q.kind) ||
        typeof r.source_id !== 'string' ||
        typeof r.local_date !== 'string' ||
        r.local_date < q.start ||
        r.local_date > q.end ||
        !r.payload
      )
        return;
      ids.add(r.record_id);
    }
    prune();
    entries.unshift({ q, rows, at: now() });
    while (entries.length > 4 || entries.reduce((n, e) => n + e.rows.length, 0) > 8000)
      entries.pop();
  }
  function find(c, q) {
    use(c);
    prune();
    const entry = entries.find(
      (e) =>
        e.q.start <= q.start &&
        e.q.end >= q.end &&
        e.q.metrics.includes(q.metric) &&
        e.q.locations.includes(q.location) &&
        (e.q.kind === 'AUTO' || e.q.kind === q.kind),
    );
    if (!entry) return null;
    return entry.rows.filter(
      (r) =>
        r.metric_id === q.metric &&
        r.location_id === q.location &&
        r.source_id === q.source &&
        r.data_type === q.kind &&
        r.local_date >= q.start &&
        r.local_date <= q.end,
    );
  }
  return { use, clear, remember, find };
}
