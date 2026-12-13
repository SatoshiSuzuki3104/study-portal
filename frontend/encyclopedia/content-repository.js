/* Static content retrieval, revision precedence, and verified offline cache. */
function createEncyclopediaRepository(BASE, VER, SCHEMA, bundled524, validator) {
  const { STATUS528, wiki528, valid528, validStatus528, path528, obj528, stable528 } = validator;
  const cache = new Map(),
    pending = new Map();
  const url = (path) =>
    new URL(path + '?v=' + (/^(items|status)\//.test(path) ? VER : '5.2.6'), BASE).href;
  const fallback524 = new Set();
  async function json(path) {
    if (cache.has(path)) return cache.get(path);
    if (!pending.has(path))
      pending.set(
        path,
        (async () => {
          try {
            const r = await fetch(url(path), { credentials: 'same-origin' });
            if (!r.ok) throw Error('解説ファイル HTTP ' + r.status + '：' + url(path));
            const v = await r.json();
            if (v.version !== SCHEMA || !v.items || typeof v.items !== 'object')
              throw Error('解説ファイルの版または構造不一致');
            cache.set(path, v);
            return v;
          } catch (e) {
            if (!Object.hasOwn(bundled524, path)) throw e;
            fallback524.add(path);
            console.warn('百科事典：同梱の5.2.6互換データを使用', path, e.message);
            return bundled524[path];
          }
        })().finally(() => pending.delete(path)),
      );
    return pending.get(path);
  }
  const meta528 = new Map(),
    TTL528 = 300000;
  async function fetch528(path) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 8000);
    try {
      const r = await fetch(url(path), {
        credentials: 'same-origin',
        cache: 'no-cache',
        signal: controller.signal,
      });
      if (r.status === 404) return null;
      if (!r.ok) throw Error('HTTP ' + r.status);
      const text = await r.text();
      if (text.length > (path.startsWith('status/') ? 4096 : 2000000))
        throw Error('解説ファイル容量超過');
      return JSON.parse(text);
    } finally {
      clearTimeout(timer);
    }
  }
  const verified528 = new Map(),
    warnings528 = new Map();
  async function previous528(m) {
    if (verified528.has(m.id)) return verified528.get(m.id);
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        r = await c.match(url(path528(m.id, 'items')));
      if (r) {
        const e = await r.json();
        if (valid528(e, m)) {
          verified528.set(m.id, e);
          return e;
        }
      }
    } catch (_) {}
    return null;
  }
  async function remember528(m, e) {
    verified528.set(m.id, e);
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1');
      await c.put(
        url(path528(m.id, 'items')),
        new Response(JSON.stringify(e), { headers: { 'Content-Type': 'application/json' } }),
      );
    } catch (_) {}
  }
  async function individual528(m) {
    warnings528.delete(m.id);
    const saved = await previous528(m);
    try {
      const v = await fetch528(path528(m.id, 'items'));
      if (v === null) {
        if (saved) warnings528.set(m.id, '公開個別ファイル未取得：前回確認済みの個別解説を使用');
        return saved;
      }
      const e = v.items?.[m.id];
      if (
        v.version !== SCHEMA ||
        v.contract_version !== 1 ||
        v.category !== m.category ||
        !obj528(v.items) ||
        Object.keys(v.items).length !== 1 ||
        !valid528(e, m)
      )
        throw Error('個別解説のデータ規格不一致');
      if (saved && saved.revision >= e.revision) {
        if (
          saved.revision > e.revision ||
          JSON.stringify(stable528(saved)) !== JSON.stringify(stable528(e))
        )
          warnings528.set(
            m.id,
            '公開版が古い、または同一改訂番号に異なる本文があるため保存済み版を使用',
          );
        return saved;
      }
      await remember528(m, e);
      return e;
    } catch (err) {
      if (saved) {
        warnings528.set(m.id, err.message + '：前回確認済みの個別解説を使用');
        return saved;
      }
      throw err;
    }
  }
  async function legacy528(m) {
    const mf = await json('manifest.json'),
      meta = mf.items[m.id];
    if (!meta?.file || meta.status === '未作成') return null;
    if (meta.file !== m.category + '.json' && meta.file !== m.id + '.json')
      throw Error('分類不一致');
    try {
      const e = (await json(meta.file)).items[m.id];
      if (!e || e.metric_id !== m.id) throw Error('解説ID不一致');
      return e;
    } catch (err) {
      if (meta.file === m.id + '.json') {
        const e = (await json(m.category + '.json')).items[m.id];
        if (e?.metric_id === m.id) return e;
      }
      throw err;
    }
  }
  async function resolve528(c) {
    let newer = null,
      older = null,
      error = '';
    try {
      newer = await individual528(c.m);
    } catch (e) {
      error = e.message;
    }
    try {
      older = await legacy528(c.m);
    } catch (e) {
      if (!newer) error += (error ? '／' : '') + e.message;
    }
    if (newer && (!older || newer.revision > (older.revision || 0)))
      return { entry: newer, error: warnings528.get(c.m.id) || '' };
    return {
      entry: older,
      error: error || (newer ? '個別解説が旧版より古いため既存版を使用' : ''),
    };
  }
  let metaLoaded528 = false;
  async function loadMeta528(catalog) {
    if (metaLoaded528) return;
    metaLoaded528 = true;
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        r = await c.match(new URL('status-cache-local.json', BASE).href);
      if (!r) return;
      const v = await r.json();
      for (const m of catalog) {
        const e = v[m.id];
        if (validStatus528(e, m) && !meta528.has(m.id))
          meta528.set(m.id, { time: 0, value: e, confirmed: false });
      }
    } catch (_) {}
  }
  async function saveMeta528() {
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        v = Object.fromEntries(
          [...meta528].filter(([k, x]) => x.value).map(([k, x]) => [k, x.value]),
        );
      await c.put(
        new URL('status-cache-local.json', BASE).href,
        new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } }),
      );
    } catch (_) {}
  }
  async function status528(m) {
    const old = meta528.get(m.id);
    if (old && Date.now() - old.time < TTL528) return old;
    const path = path528(m.id, 'status');
    try {
      let v;
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 5000);
      try {
        const head = await fetch(url(path), {
          method: 'HEAD',
          credentials: 'same-origin',
          cache: 'no-cache',
          signal: controller.signal,
        });
        if (head.status === 404) v = null;
      } catch (_) {
      } finally {
        clearTimeout(timer);
      }
      if (v === undefined) v = await fetch528(path);
      if (v !== null && !validStatus528(v, m)) throw Error('整備情報の規格不一致');
      if (
        old?.value &&
        (!v ||
          v.revision < old.value.revision ||
          (v.revision === old.value.revision && v.status !== old.value.status))
      )
        throw Error('整備情報の版が古い、または競合');
      const result = { time: Date.now(), value: v, confirmed: true };
      meta528.set(m.id, result);
      return result;
    } catch (e) {
      const result = { time: 0, value: old?.value || null, confirmed: false };
      meta528.set(m.id, result);
      return result;
    }
  }
  return { url, fallback524, json, meta528, resolve528, loadMeta528, saveMeta528, status528 };
}
