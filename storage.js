/* Study Portal 2.8.1: durable IndexedDB storage; credentials remain in localStorage. */
(() => {
  'use strict';
  const P = 'techStudyPortal.v2.',
    G = 'techStudyPortal.v1',
    R = P + 'recovery.',
    L = P + 'legacy.',
    A = P + 'account.';
  const managed = (k) => k === G || k.startsWith(A) || k.startsWith(R);
  const isState = (k) => k === G || k.startsWith(A);
  const legacyKey = (k) => L + k;
  let db = null,
    ready = false,
    initialization = null,
    fault = null,
    cache = new Map(),
    tail = Promise.resolve(),
    pending = 0,
    migrated = 0,
    removed = 0,
    onerror = () => {},
    onstatus = () => {};
  const rawSize = (k, v) => (k.length + String(v).length) * 2;
  const localEntries = (include = managed) =>
    Object.keys(localStorage)
      .filter(include)
      .map((k) => [k, localStorage.getItem(k)])
      .filter((x) => x[1] !== null);
  const txDone = (t) =>
    new Promise((res, rej) => {
      t.oncomplete = () => res();
      t.onabort = () => rej(t.error || Error('IndexedDB transaction aborted'));
      t.onerror = () => {};
    });
  const req = (q) =>
    new Promise((res, rej) => {
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error || Error('IndexedDB request failed'));
    });
  function transact(fn) {
    const t = db.transaction('kv', 'readwrite'),
      s = t.objectStore('kv'),
      done = txDone(t);
    let result;
    try {
      result = fn(s, t);
    } catch (e) {
      t.abort();
      return done.catch(() => {
        throw e;
      });
    }
    return done.then(() => (typeof result === 'function' ? result() : result));
  }
  async function entries() {
    const t = db.transaction('kv', 'readonly'),
      s = t.objectStore('kv');
    const done = txDone(t);
    const [keys, values] = await Promise.all([req(s.getAllKeys()), req(s.getAll()), done]);
    return keys.map((k, i) => [k, values[i]]);
  }
  function open() {
    return new Promise((res, rej) => {
      const name =
        'StudyPortal.v2.8.1' + (location.protocol === 'file:' ? '|' + location.pathname : '');
      const q = indexedDB.open(name, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      let blocked = false;
      q.onsuccess = () => {
        if (blocked) q.result.close();
        else res(q.result);
      };
      q.onerror = () => rej(q.error);
      q.onblocked = () => {
        blocked = true;
        rej(Error('別タブがデータベースを使用しています'));
      };
    });
  }
  function notify() {
    try {
      onstatus();
    } catch (_) {}
  }
  function init() {
    if (!initialization) initialization = initialize();
    return initialization;
  }
  async function initialize() {
    db = await open();
    db.onversionchange = () => {
      db.close();
      fail(Error('別タブでデータベースが更新されました'));
    };
    const original = localEntries();
    // All existing recovery snapshots are preserved separately, with no automatic expiry.
    // If an existing IDB state differs from a legacy state, preserve the latter too.
    const targets = [];
    await transact((s, t) => {
      for (const [k, v] of original) {
        const dest = k.startsWith(R) ? legacyKey(k) : k;
        const q = s.get(dest);
        q.onsuccess = () => {
          let target = dest;
          if (q.result !== undefined && q.result !== v) {
            target =
              legacyKey(k) + '.migration.' + Date.now() + '.' + Math.random().toString(36).slice(2);
          }
          if (q.result !== v) s.put(v, target);
          targets.push([k, v, target]);
        };
      }
    });
    const all = new Map(await entries());
    cache = all;
    // Verify the committed raw bytes before removing only matching legacy keys.
    for (const [, v, target] of targets) {
      if (all.get(target) !== v) throw Error('旧データの移行照合に失敗しました');
    }
    for (const [k, v] of targets) {
      migrated++;
      try {
        if (localStorage.getItem(k) === v) {
          localStorage.removeItem(k);
          removed++;
        }
      } catch (_) {}
    }
    ready = true;
    notify();
    return stats();
  }
  function fail(e) {
    if (!fault) {
      fault = e || Error('保存失敗');
      try {
        onerror(fault);
      } catch (_) {}
    }
    notify();
  }
  function read(k, f = null) {
    try {
      const raw = ready ? cache.get(k) : localStorage.getItem(k);
      return JSON.parse(raw ?? 'null') ?? f;
    } catch (_) {
      return f;
    }
  }
  function enqueue(work) {
    if (!ready || fault) throw fault || Error('IndexedDB準備中');
    pending++;
    notify();
    const p = tail.then(() => {
      if (fault) throw fault;
      return work();
    });
    tail = p.then(
      () => {
        pending--;
        notify();
      },
      (e) => {
        pending--;
        fail(e);
      },
    );
    return p;
  }
  function put(k, v, { afterCommit = false } = {}) {
    if (!isState(k)) throw Error('不正な保存キー');
    if (!ready || fault) throw fault || Error('IndexedDB準備中');
    const raw = JSON.stringify(v),
      previous = cache.get(k);
    if (raw === undefined) throw Error('保存データをJSONに変換できません');
    if (raw === previous) return;
    const p = enqueue(() =>
      transact((s, t) => {
        const q = s.get(k);
        q.onsuccess = () => {
          if (q.result !== previous) {
            t.abort();
            return;
          }
          s.put(raw, k);
        };
      }),
    );
    if (afterCommit) return p.then(() => cache.set(k, raw));
    cache.set(k, raw);
    p.catch(() => {});
    return p;
  }
  async function verify(k) {
    const expected = cache.get(k),
      t = db.transaction('kv', 'readonly'),
      done = txDone(t);
    const [raw] = await Promise.all([req(t.objectStore('kv').get(k)), done]);
    if (cache.get(k) === expected && raw !== expected) {
      const e = Error('別タブの更新を検知しました');
      fail(e);
      throw e;
    }
  }
  async function flush() {
    let t;
    do {
      t = tail;
      await t;
    } while (t !== tail);
    if (fault) throw fault;
    if (!ready) throw Error('保存準備中');
  }
  const signature = (r) =>
    JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'date')));
  function parse(v) {
    try {
      return JSON.parse(v);
    } catch (_) {
      return null;
    }
  }
  async function archive(r) {
    if (!ready) throw Error('退避保存が利用できません');
    const raw = JSON.stringify(r),
      sig = signature(r),
      k = R + Date.now() + '.' + (globalThis.crypto?.randomUUID?.() || Math.random());
    let kept = [];
    let deleted = [];
    // Separate transaction so conflict data can be archived even if main save is blocked.
    await transact((s) => {
      const q = s.openCursor();
      q.onsuccess = () => {
        const c = q.result;
        if (c) {
          if (String(c.key).startsWith(R)) {
            const v = parse(c.value);
            if (v && v.user === r.user && v.project === r.project) kept.push([c.key, c.value, v]);
          }
          c.continue();
          return;
        }
        const duplicate = kept.find((x) => signature(x[2]) === sig);
        if (!duplicate) {
          s.put(raw, k);
          kept.push([k, raw, r]);
        }
        kept.sort(
          (a, b) =>
            String(b[2].date).localeCompare(String(a[2].date)) ||
            String(b[0]).localeCompare(String(a[0])),
        );
        for (const x of kept.slice(5)) {
          s.delete(x[0]);
          deleted.push(x[0]);
        }
      };
    });
    for (const x of kept.slice(0, 5)) cache.set(x[0], x[1]);
    for (const x of deleted) cache.delete(x);
    notify();
    return true;
  }
  async function recovery() {
    const out = [];
    if (ready) {
      for (const [k, v] of await entries())
        if (k.startsWith(R) || k.startsWith(L)) {
          const parsed = parse(v);
          out.push({ key: k, data: parsed ?? v });
        }
    } else {
      for (const [k, v] of localEntries((key) => key.startsWith(R))) {
        out.push({ key: k, data: parse(v) ?? v });
      }
    }
    return out;
  }
  async function exportAll() {
    const reasons = [];
    let legacy = [];
    try {
      legacy = localEntries();
    } catch (_) {
      reasons.push('local-storage-read-failed');
    }
    let source = legacy;
    const initialTail = tail;
    const unsettled = pending > 0 || !!fault;
    if (!ready) reasons.push('indexeddb-not-ready');
    if (db) {
      try {
        source = await entries();
      } catch (_) {
        reasons.push('indexeddb-read-failed');
      }
    } else {
      reasons.push('indexeddb-unavailable');
    }
    if (unsettled || pending > 0 || fault || tail !== initialTail)
      reasons.push('writes-unconfirmed');
    let legacyAtExportStart;
    try {
      const latestLegacy = localEntries();
      const previous = new Map(legacy);
      if (
        latestLegacy.length !== legacy.length ||
        latestLegacy.some(([key, raw]) => previous.get(key) !== raw)
      ) {
        reasons.push('legacy-changed-during-export');
        legacyAtExportStart = legacy;
        legacy = latestLegacy;
      }
    } catch (_) {
      if (!reasons.includes('local-storage-read-failed')) reasons.push('local-storage-read-failed');
    }
    const persisted = new Map(source);
    if (legacy.some(([key, raw]) => persisted.has(key) && persisted.get(key) !== raw)) {
      reasons.push('legacy-snapshot-conflict');
    }
    if (ready && !reasons.includes('indexeddb-read-failed')) {
      const divergent = [...cache].some(([key, raw]) => isState(key) && persisted.get(key) !== raw);
      if (divergent) reasons.push('snapshot-divergence');
    }
    if (
      [...source, ...legacy, ...(legacyAtExportStart || [])].some(([, raw]) => {
        if (typeof raw !== 'string') return true;
        try {
          JSON.parse(raw);
          return false;
        } catch (_) {
          return true;
        }
      })
    )
      reasons.push('invalid-json-entry');
    const rawEntries = (rows) => rows.map(([key, raw]) => ({ key, raw }));
    return {
      format: 'study-portal-device-v1',
      date: new Date().toISOString(),
      completeness: reasons.length ? 'partial' : 'complete',
      reasons,
      entries: rawEntries(source),
      legacyStillLocal: rawEntries(legacy),
      ...(legacyAtExportStart ? { legacyAtExportStart: rawEntries(legacyAtExportStart) } : {}),
    };
  }
  function stats() {
    const vals = [...cache],
      local = localEntries(() => true);
    return {
      ready,
      pending,
      fault: fault?.message || '',
      migrated,
      removed,
      bytes: vals.reduce((n, [k, v]) => n + rawSize(k, v), 0),
      active: vals.filter(([k]) => k.startsWith(R)).length,
      legacy: vals.filter(([k]) => k.startsWith(L)).length,
      remaining: local.filter(([key]) => managed(key)).length,
      localBytes: local.reduce((n, [k, v]) => n + rawSize(k, v), 0),
    };
  }
  window.portalDB = {
    init,
    read,
    put,
    flush,
    verify,
    archive,
    recovery,
    exportAll,
    stats,
    get ready() {
      return ready;
    },
    get fault() {
      return fault;
    },
    onError: (fn) => (onerror = fn),
    onStatus: (fn) => (onstatus = fn),
  };
})();
