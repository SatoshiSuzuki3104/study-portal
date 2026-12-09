const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

function verifyAccess(api, assert, makeDiscovery) {
  const owner = 'techStudyPortal.v2.account.synthetic.owner';
  let date = '2026-01-01';
  let pending = 0;
  let fault = null;
  let reads = 0;
  let currentScope = owner;
  const state = { diaryStudy: { items: {} }, v15: { learning: {} } };
  const db = {
    ready: true,
    get fault() {
      return fault;
    },
    stats: () => ({ pending }),
    read: (key) => {
      reads++;
      return key === currentScope ? { state } : null;
    },
  };
  const getDiscoveryContext = makeDiscovery
    ? makeDiscovery(db, () => currentScope)
    : () => ({ scope: currentScope, completed: pending ? null : 0 });
  const access = api.createPortalAccess({
    getDiscoveryContext,
    getDatabase: () => db,
    getDate: () => date,
    now: () => Date.parse('2026-01-03T00:00:00Z'),
  });
  assert.equal(access.getContext(), null);
  assert.equal(reads, 0);
  access.refresh();
  const first = access.getContext();
  assert.equal(first.scope, owner);
  assert.equal(first.date, date);
  assert.equal(access.getState(), state);
  pending = 1;
  assert.equal(access.getContext(), null);
  assert.equal(access.getState(), null);
  pending = 0;
  currentScope = 'techStudyPortal.v2.account.synthetic.other';
  assert.equal(access.getState(), null);
  access.refresh();
  assert.equal(access.getContext().scope, currentScope);
  assert.ok(access.getContext().generation > first.generation);
  date = '2026-01-02';
  assert.equal(access.getContext(), null);
  access.refresh();
  assert.equal(access.getContext().date, date);
  fault = Error('storage');
  assert.equal(access.getState(), null);
  fault = null;
  currentScope = 'guest';
  access.refresh();
  assert.equal(access.getContext(), null);
  currentScope = owner;
  access.refresh();
  access.clear();
  assert.equal(access.getState(), null);
  let snapshot = {
    date,
    loaded: true,
    loadedAt: '2026-01-02T00:00:00Z',
    rows: [],
  };
  const read = api.createCurrentObservationReader(() => snapshot);
  const q = { date, asOf: '2026-01-03T00:00:00Z' };
  assert.equal(read(q).coverage, 'representative-cache');
  assert.equal(read({ ...q, date: '2026-01-01' }), null);
  snapshot = { ...snapshot, loaded: false };
  assert.equal(read(q), null);
  snapshot = { ...snapshot, loaded: true, loadedAt: '2026-01-04T00:00:00Z' };
  assert.equal(read(q), null);
}

test('EXP-beta portal access and current observation coverage', async () => {
  const api = await import('../../frontend/expansion/world/portal-runtime.mjs');
  const cloud = fs.readFileSync('cloud.js', 'utf8');
  const start = cloud.indexOf('  window.portalDiscoveryContext = () => {');
  const end = cloud.indexOf('\n  function redraw(', start);
  assert.ok(start >= 0 && end > start);
  // Test only: evaluate the existing private closure with synthetic dependencies.
  const makeDiscovery = new Function(
    'db',
    'getScope',
    `const window={portalDB:db};
    const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
    const transition=false,blocked=false,pausedStorage=false;
    let session=true; const account=()=>getScope();
    return ()=>{const accountKey=getScope(); ${cloud.slice(start,end)};
    return window.portalDiscoveryContext();};`,
  );
  verifyAccess(api, assert, makeDiscovery);
});
