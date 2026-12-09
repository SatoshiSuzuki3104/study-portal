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
  assert.equal(
    find(root, (node) => node.textContent.includes('123 bytes')),
    undefined,
  );
  mount.dispose();
  assert.equal(root.children.length, 0);
});
