/* Public observations repository. Owns Supabase requests and local cache. */
function createObservationRepository() {
let dbPromise;
function cfg(){try{let c=JSON.parse(localStorage.getItem('techStudyPortal.v2.config')||'null');if(!c||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(c.url)||typeof c.key!=='string')return null;if(!/^sb_publishable_[\w-]+$/.test(c.key)){let part=c.key.split('.')[1];if(!part||JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/'))).role!=='anon')return null}return {root:c.url.replace(/\/$/,''),key:c.key}}catch(_){return null}}
// Limit public read concurrency; shared in-flight requests never retain credentials after completion.
const MAX_ACTIVE = 4;
let active = 0;
const waiting = [];
const pending = new Map();
function drain() {
    while (active < MAX_ACTIVE && waiting.length) {
        const task = waiting.shift();
        active++;
        Promise.resolve().then(task.run).then(task.resolve, task.reject).finally(() => {
            active--;
            drain();
        });
    }
}
function scheduled(run) {
    return new Promise((resolve, reject) => {
        waiting.push({run, resolve, reject});
        drain();
    });
}
async function readOnce(url, headers) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12000);
    try {
        const response = await fetch(url, {headers, signal:ctl.signal, cache:'no-store'});
        if (!response.ok) {
            const error = Error('世界観測DB未導入または接続失敗（HTTP '+response.status+'）');
            error.status = response.status;
            error.retryAfter = response.headers?.get?.('Retry-After');
            throw error;
        }
        const rows = await response.json();
        if (!Array.isArray(rows)) throw Error('応答形式不正');
        return rows;
    } finally {
        clearTimeout(timer);
    }
}
function retryDelay(error) {
    if (![429, 502, 503, 504].includes(error.status)) return null;
    if (error.retryAfter == null || error.retryAfter === '') return 400;
    const raw = String(error.retryAfter).trim();
    const delay = /^\d+$/.test(raw) ? Number(raw)*1000 : Date.parse(raw)-Date.now();
    // Respect longer provider backoffs by surfacing the error, not retrying early.
    if (!Number.isFinite(delay) || delay > 2000) return null;
    return Math.max(400, delay);
}
async function readWithRetry(url, headers) {
    try {
        return await scheduled(() => readOnce(url, headers));
    } catch (error) {
        const delay = retryDelay(error);
        if (delay === null) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        return scheduled(() => readOnce(url, headers));
    }
}
async function req(table, params, c) {
    if (!c) throw Error('既存Supabaseの接続設定が必要です');
    const query = new URLSearchParams(params);
    query.sort();
    const url = c.root+'/rest/v1/'+table+'?'+query;
    const key = JSON.stringify([c.key,url]);
    let request = pending.get(key);
    if (!request) {
        const headers = {apikey:c.key,Accept:'application/json'};
        if (c.key.split('.').length===3) headers.Authorization='Bearer '+c.key;
        request = readWithRetry(url,headers);
        pending.set(key,request);
        // Delete only our own promise; do not leave unhandled rejected finally chains.
        const clear = () => { if (pending.get(key)===request) pending.delete(key); };
        request.then(clear,clear);
    }
    // Consumers may sort/mutate their results independently.
    return JSON.parse(JSON.stringify(await request));
}
async function allRows(table,params,c,max=30000) {
    if (!Number.isSafeInteger(max) || max < 1) throw Error('表示上限の設定不正');
    const out = [];
    while (out.length < max) {
        const limit = Math.min(500,max-out.length);
        const rows = await req(table,{...params,limit,offset:out.length},c);
        if (rows.length > limit) throw Error('ページ応答件数不正');
        out.push(...rows);
        if (rows.length < limit) return out;
    }
    // Distinguish exactly max rows from truncation (including multiples of 500).
    const extra = await req(table,{...params,limit:1,offset:max},c);
    if (extra.length) throw Error('表示上限を超えました。期間を短くしてください。');
    return out;
}
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{let r=indexedDB.open('study-portal-world500-cache',1);r.onupgradeneeded=()=>r.result.createObjectStore('days',{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return dbPromise}
async function cacheGet(key){try{let d=await db();return await new Promise((resolve,reject)=>{let r=d.transaction('days').objectStore('days').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}catch(_){return null}}
async function cachePut(item){try{let d=await db();await new Promise((resolve,reject)=>{let t=d.transaction('days','readwrite'),s=t.objectStore('days');s.put(item);let r=s.getAll();r.onsuccess=()=>{let all=r.result.sort((a,b)=>b.cachedAt.localeCompare(a.cachedAt));for(let x of all.slice(30))s.delete(x.key)};t.oncomplete=resolve;t.onerror=()=>reject(t.error)})}catch(_){/* public cache only; personal data unaffected */}}
return {cfg, req, allRows, cacheGet, cachePut};
}
