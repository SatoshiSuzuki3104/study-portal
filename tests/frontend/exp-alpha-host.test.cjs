const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/study-portal-adapter.mjs';

function fixture() {
  let scope = 'owner';
  let events = new EventTarget();
  const api = {
    portalDiscoveryContext: () => (scope ? { scope } : null),
    todayJST: () => '2026-12-09',
    sp32ReviewRows: () => [{ k: 'q', due: '2026-12-09' }],
    sp40SearchRows: () => [
      { mode: 'qual', id: 'q', label: '気温問題', text: '気象' },
      { mode: 'qual', id: 'r', label: '気温未解説', text: '気象' },
    ],
    sp40Move: () => {},
    learn: () => ({}),
    activityDateLabel: () => '気温問題',
    paperRows: () => [],
    paperKeywords: () => [],
    paperDue: () => false,
    workRows: () => [],
    text417Rows: () => [],
    text417Label: () => '',
    hasDraft: () => false,
    confirm: () => true,
    newId: () => 'synthetic-id',
    now: () => '2026-12-09T00:00:00Z',
    events,
  };
  return {
    api,
    switchScope(value) {
      scope = value;
      events.dispatchEvent(new Event('nexus-discovery-context'));
    },
  };
}

test('EXP-alpha host adapter separates registered search assets from actual review candidates', async () => {
  const { createStudyPortalAlpha } = await import(path);
  const f = fixture();
  const runtime = createStudyPortalAlpha(f.api);
  assert.equal(runtime.search('気温').total, 2);
  assert.equal(runtime.search('気象').total, 2);
  assert.equal(runtime.recallSummary().total, 1);
  assert.equal(runtime.referenceSearch('未解説')[0].id, 'r');
  f.switchScope(null);
  assert.throws(() => runtime.search('気温'), /account unavailable/);
  f.switchScope('other');
  assert.equal(runtime.referenceSearch('未解説')[0].scope, 'other');
  runtime.dispose();
  assert.throws(() => runtime.search('気温'), /runtime disposed/);
});

test('EXP-alpha adapter requires the actual host callback contract', async () => {
  const { createStudyPortalAlpha } = await import(path);
  const f = fixture();
  delete f.api.sp40Move;
  assert.throws(() => createStudyPortalAlpha(f.api), /missing host callback/);
});
