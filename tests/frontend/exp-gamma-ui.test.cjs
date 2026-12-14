const test = require('node:test');
const assert = require('node:assert/strict');

// A synthetic DOM contract, not a real-browser layout or accessibility test.
function rootFixture() {
  const document = {
    createElement(tag) {
      return {
        tag,
        textContent: '',
        children: [],
        style: {},
        value: '',
        append(...nodes) {
          this.children.push(...nodes);
        },
        replaceChildren() {
          this.children = [];
        },
        addEventListener(type, listener) {
          this[type] = listener;
        },
        setAttribute() {},
        focus() {},
      };
    },
  };
  return { ...document.createElement('section'), ownerDocument: document };
}

function find(root, predicate) {
  if (predicate(root)) return root;
  for (const child of root.children) {
    const result = find(child, predicate);
    if (result) return result;
  }
}

function click(root, title) {
  const node = find(root, (child) => child.tag === 'button' && child.textContent === title);
  assert.ok(node, title);
  return node.click();
}

test('EX04 DOM mount uses existing OJT rows and clears on scope change', async () => {
  const ui = await import('../../frontend/expansion/system/exp-gamma-ui.mjs');
  const root = rootFixture();
  let context = {
    authorized: true,
    scope: 'owner-a',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
  };
  const mount = ui.mountEngineeringLab(root, () => context);
  click(root, '非常用発電機の始動失敗');
  click(root, '立入・操作を制限し、責任者に連絡して影響を確認する。');
  click(root, '記録を出力する');
  const field = find(root, (node) => node.tag === 'textarea');
  assert.equal(JSON.parse(field.value).record.answers.length, 1);
  context = { ...context, scope: 'owner-b' };
  mount.refresh();
  assert.equal(find(root, (node) => node.tag === 'textarea').value, '');
  assert.ok(find(root, (node) => node.textContent === '非常用発電機の始動失敗'));
  mount.dispose();
  assert.equal(root.children.length, 0);
});

test('EX09 DOM mount reads storage only on demand and drops late results', async () => {
  const ui = await import('../../frontend/expansion/system/exp-gamma-ui.mjs');
  const root = rootFixture();
  let resolve;
  let calls = 0;
  let context = {
    authorized: true,
    scope: 'owner-a',
    now: Date.parse('2026-12-09T00:00:00Z'),
    maxAgeMs: 86400000,
    storage: {
      estimate() {
        calls++;
        return new Promise((done) => {
          resolve = done;
        });
      },
    },
  };
  const mount = ui.mountSystemMonitor(root, () => context);
  assert.equal(calls, 0);
  const pending = click(root, 'ブラウザ容量を計測する');
  assert.equal(calls, 1);
  context = { ...context, scope: 'owner-b' };
  mount.refresh();
  resolve({ usage: 123, quota: 1000 });
  await pending;
  assert.ok(find(root, (node) => node.textContent === 'ブラウザ容量：未計測'));
  const leaked = find(root, (node) => node.textContent.includes('123 bytes'));
  assert.equal(leaked, undefined);
  mount.dispose();
  assert.equal(root.children.length, 0);
});

test('EX10 stale home controls cannot navigate after a scope or date change', async () => {
  const ui = await import('../../frontend/expansion/system/nexus-today.mjs');
  const { mountNexusToday } = ui;
  const root = rootFixture();
  const routes = [];
  const context = {
    authorized: true,
    scope: 'owner-a',
    date: '2026-12-09',
    now: Date.parse('2026-12-09T12:00:00Z'),
    searchAvailable: true,
    summaries: [],
  };
  const readContext = () => context;
  const navigate = (id) => routes.push(id);
  const mount = mountNexusToday(root, readContext, navigate);
  click(root, '共通横断検索');
  assert.deepEqual(routes, ['EX01']);
  const old = find(root, (node) => node.tag === 'button');
  context.scope = 'owner-b';
  old.click();
  assert.deepEqual(routes, ['EX01']);
  mount.refresh();
  const next = find(root, (node) => node.tag === 'button');
  context.date = '2026-12-10';
  next.click();
  assert.deepEqual(routes, ['EX01']);
  mount.dispose();
  old.click();
  assert.equal(root.children.length, 0);
});

test('EXP gamma host disposes previous mounts and denies a changed account', async () => {
  const module = await import('../../frontend/expansion/system/exp-gamma-host.mjs');
  const { createExpansionHost } = module;
  const home = rootFixture();
  const monitor = rootFixture();
  const routes = [];
  let context = { authorized: true, scope: 'owner-a', searchAvailable: true };
  const readContext = () => context;
  const navigate = (id) => routes.push(id);
  const host = createExpansionHost(readContext, navigate);
  assert.equal(host.open('EX10', home), true);
  click(home, '共通横断検索');
  assert.deepEqual(routes, ['EX01']);
  assert.equal(host.open('EX09', monitor), true);
  assert.equal(home.children.length, 0);
  assert.ok(monitor.children.length > 0);
  context = { ...context, scope: 'owner-b' };
  host.refresh();
  assert.equal(monitor.children.length, 0);
  context = { ...context, authorized: false };
  assert.equal(host.open('EX10', home), false);
  host.dispose();
  assert.equal(host.open('EX09', monitor), false);
});

test('EX04 ignores detached stage controls after rerender', async () => {
  const ui = await import('../../frontend/expansion/system/exp-gamma-ui.mjs');
  const root = rootFixture();
  const context = {
    authorized: true,
    scope: 'owner-a',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
  };
  const mount = ui.mountEngineeringLab(root, () => context);
  click(root, '非常用発電機の始動失敗');
  const old = find(root, (node) => node.tag === 'button');
  old.click();
  old.click();
  click(root, '記録を出力する');
  const field = find(root, (node) => node.tag === 'textarea');
  assert.equal(JSON.parse(field.value).record.answers.length, 1);
  mount.dispose();
});

test('EX09 drops late results after context mutation', async () => {
  const ui = await import('../../frontend/expansion/system/exp-gamma-ui.mjs');
  const root = rootFixture();
  let resolve;
  const context = {
    authorized: true,
    scope: 'owner-a',
    now: Date.parse('2026-12-09T00:00:00Z'),
    maxAgeMs: 86400000,
    storage: {
      estimate() {
        return new Promise((done) => {
          resolve = done;
        });
      },
    },
  };
  const mount = ui.mountSystemMonitor(root, () => context);
  const pending = click(root, 'ブラウザ容量を計測する');
  context.scope = 'owner-b';
  resolve({ usage: 123, quota: 1000 });
  await pending;
  assert.ok(find(root, (node) => node.textContent === 'ブラウザ容量：未計測'));
  const leaked = find(root, (node) => node.textContent.includes('123 bytes'));
  assert.equal(leaked, undefined);
  mount.dispose();
});

test('EX04 optional save controls require approval and restore progress', async () => {
  const ui = await import('../../frontend/expansion/system/exp-gamma-ui.mjs');
  const root = rootFixture();
  let stored = { status: 'empty' };
  let reads = 0;
  let writes = 0;
  const context = {
    authorized: true,
    scope: 'owner-a',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
    checkpointRepository: {
      async read() {
        reads++;
        return stored;
      },
      async commit(proposal) {
        writes++;
        const { revision, record } = proposal;
        stored = { status: 'stored', revision, record };
        return stored;
      },
    },
  };
  const mount = ui.mountEngineeringLab(root, () => context);
  const resume = '保存記録から再開：非常用発電機の始動失敗';
  const unavailable = find(root, (node) => node.textContent === resume);
  assert.equal(unavailable, undefined);
  context.checkpointPersistenceAllowed = true;
  mount.refresh();
  assert.equal(reads, 0);
  click(root, '非常用発電機の始動失敗');
  click(root, '立入・操作を制限し、責任者に連絡して影響を確認する。');
  await click(root, '演習記録を保存する');
  assert.equal(writes, 1);
  const version = find(root, (node) => node.textContent === '確認済み保存版：1');
  assert.ok(version);
  mount.dispose();
  const next = ui.mountEngineeringLab(root, () => context);
  await click(root, resume);
  const stage = find(root, (node) => node.textContent === '判断 2/3：技術');
  assert.ok(stage);
  assert.equal(writes, 1);
  next.dispose();
});
